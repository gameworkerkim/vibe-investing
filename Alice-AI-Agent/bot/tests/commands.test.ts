import assert from "node:assert/strict";
import { rmSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import path from "node:path";
import { describe, test } from "node:test";
import { handoffText, parseCommand, isStartCommand } from "../src/commands.ts";
import { renderSlackText } from "../src/slack-post.ts";
import { loadConfig } from "../src/config.ts";
import { isHandoffRelay, processJob, type RuntimeState } from "../src/engine.ts";
import { parseSlackEvent } from "../src/events.ts";
import { SlackIngress } from "../src/ingress/receiver.ts";
import { getMockModelDispatchCount } from "../src/providers/index.ts";
import { buildInstructions, getActiveRole, loadRoleFile } from "../src/role.ts";
import { loadSecrets } from "../src/secrets.ts";
import { startServer } from "../src/server.ts";
import { MSG_RATE_LIMIT } from "../src/messages.ts";
import { HANDOFF_RETENTION_MS, cleanupExpired, getJob, getSetting, recordReceivedJob } from "../src/store.ts";
import type { QueueJob } from "../src/types.ts";
import { jobCount, mention, openTestDb, tempDir, testConfig, writeFakeSecrets } from "./helpers.ts";

const ADMIN = "UADMIN";
const USER = "ULOCAL";

function setup(extra: Record<string, string> = {}) {
  const dir = tempDir("alice-cmd-");
  writeFakeSecrets(dir);
  const rolePath = path.join(dir, "role.md");
  writeFileSync(rolePath, "# 역할\n파일 역할 본문\n");
  const config = testConfig(dir, {
    BOT_ENABLED: "true",
    ALLOWED_USER_IDS: `${USER},${ADMIN}`,
    ADMIN_USER_IDS: ADMIN,
    ROLE_FILE: rolePath,
    MODEL: "mock-model",
    USER_PER_MINUTE_LIMIT: "1000",
    ...extra,
  });
  const db = openTestDb(dir);
  const state: RuntimeState = {
    db,
    config,
    botEnabled: true,
    secrets: loadSecrets(dir),
    role: getActiveRole(db, loadRoleFile(config.roleFile)),
  };
  let seq = 0;
  const say = async (text: string, userId = USER, rootTs?: string): Promise<string> => {
    seq += 1;
    const eventId = `EvCmd${seq}`;
    const ts = `1700000000.${String(seq).padStart(6, "0")}`;
    const job: QueueJob = { teamId: "TLOCAL", eventId, channelId: "CLOCAL", userId, rootTs: rootTs ?? ts, eventTs: ts, question: text };
    assert.equal(recordReceivedJob(db, job, Date.now(), config.dedupTtlMs), true);
    const result = await processJob(state, job);
    assert.equal(result.outcome, "ack");
    return getJob(db, "TLOCAL", eventId)?.generated_text ?? "";
  };
  return { dir, db, config, state, say, close: () => { db.close(); rmSync(dir, { recursive: true, force: true }); } };
}

describe("command parsing", () => {
  test("recognises commands, aliases and fullwidth bang", () => {
    assert.deepEqual(parseCommand("!status"), { name: "status" });
    assert.deepEqual(parseCommand("！상태"), { name: "status" });
    assert.deepEqual(parseCommand("  !Role "), { name: "role" });
    assert.deepEqual(parseCommand("!role set 새 역할\n둘째 줄"), { name: "role_set", text: "새 역할\n둘째 줄" });
    assert.deepEqual(parseCommand("!role set"), { name: "role_set", text: "" });
    assert.deepEqual(parseCommand("!handoff @Grok 뉴스 정리해줘"), { name: "handoff", target: "grok", text: "뉴스 정리해줘" });
    assert.deepEqual(parseCommand("!넘기기 router"), { name: "handoff", target: "router", text: "" });
    assert.deepEqual(parseCommand("!stop"), { name: "stop" });
    assert.deepEqual(parseCommand("!시작"), { name: "start" });
    assert.deepEqual(parseCommand("!"), { name: "help" });
    assert.deepEqual(parseCommand("!frobnicate now"), { name: "unknown", word: "frobnicate" });
    assert.equal(parseCommand("status 알려줘"), null);
    assert.equal(parseCommand("이건 !status 가 아님"), null);
    assert.equal(isStartCommand("!start"), true);
    assert.equal(isStartCommand("!stop"), false);
  });
});

describe("commands through the engine", () => {
  test("!status and !help answer without touching the model", async () => {
    const h = setup();
    try {
      const before = getMockModelDispatchCount();
      const status = await h.say("!status");
      assert.match(status, /Alice-Test 상태/);
      assert.match(status, /공급자: claude \/ 모델: mock-model/);
      assert.match(status, /역할: develop v0 \(file\)/);
      assert.match(status, /봇: 켜짐 \/ 모델 호출: 모의 응답/);
      assert.match(status, /대기 작업\(이 요청 제외\): 0/);
      const help = await h.say("!help");
      assert.match(help, /!handoff/);
      const unknown = await h.say("!whatever");
      assert.match(unknown, /알 수 없는 명령 "!whatever"/);
      assert.equal(getMockModelDispatchCount(), before, "commands never dispatch to the provider");
      // a normal question still reaches the mock model
      await h.say("일반 질문");
      assert.equal(getMockModelDispatchCount(), before + 1);
    } finally {
      h.close();
    }
  });

  test("!role shows the role; !role set is admin-only and versions it", async () => {
    const h = setup();
    try {
      assert.match(await h.say("!role"), /역할 v0 \(파일\)[\s\S]*파일 역할 본문/);
      assert.match(await h.say("!role set 사용자 역할", USER), /관리자만/);
      assert.equal(h.state.role.version, 0);
      assert.match(await h.say("!role set", ADMIN), /비어 있습니다/);
      const saved = await h.say("!role set 관리자가 정한 새 역할", ADMIN);
      assert.match(saved, /v1으로 저장/);
      assert.equal(h.state.role.version, 1);
      assert.match(buildInstructions(h.config, h.state.role), /관리자가 정한 새 역할/);
      assert.match(await h.say("!role"), /역할 v1 \(명령으로 설정\)/);
      // persisted: a fresh read of the db sees v1 over the file
      assert.equal(getActiveRole(h.db, "파일").version, 1);
      assert.match(await h.say(`!role set ${"x".repeat(8001)}`, ADMIN), /너무 깁니다/);
    } finally {
      h.close();
    }
  });

  test("commands share the per-user minute limit; admin !stop/!start always pass", async () => {
    const h = setup({ USER_PER_MINUTE_LIMIT: "2" });
    try {
      assert.match(await h.say("!status", USER), /Alice-Test/);
      assert.match(await h.say("!help", USER), /!status/);
      assert.equal(await h.say("!status", USER), MSG_RATE_LIMIT);
      assert.equal(await h.say("!price", USER), MSG_RATE_LIMIT);
      // a different user has their own window
      assert.match(await h.say("!status", ADMIN), /Alice-Test/);
      assert.match(await h.say("!help", ADMIN), /!status/);
      assert.equal(await h.say("!status", ADMIN), MSG_RATE_LIMIT);
      // the safety switches are exempt for admins even when their window is spent
      assert.match(await h.say("!stop", ADMIN), /중지했습니다/);
      assert.equal(h.state.botEnabled, false);
      assert.match(await h.say("!start", ADMIN), /재개했습니다/);
      assert.equal(h.state.botEnabled, true);
      // ...but not for a plain user
      assert.equal(await h.say("!stop", USER), MSG_RATE_LIMIT);
    } finally {
      h.close();
    }
  });

  test("with no admins configured every mutating command is refused", async () => {
    const h = setup({ ADMIN_USER_IDS: "" });
    try {
      assert.match(await h.say("!stop", USER), /관리자만/);
      assert.match(await h.say("!role set x", USER), /관리자만/);
      assert.equal(h.state.botEnabled, true);
    } finally {
      h.close();
    }
  });

  test("!handoff records the handoff and builds a mention when the target is configured", async () => {
    const h = setup({ HANDOFF_TARGETS: "grok=UGROKBOT" });
    try {
      const reply = await h.say("!handoff grok 최근 AI 반도체 뉴스 정리");
      assert.ok(reply.startsWith("<@UGROKBOT> [handoff Alice-Test → Alice-Grok, from <@ULOCAL>]"), reply);
      assert.match(reply, /최근 AI 반도체 뉴스 정리$/);
      assert.ok(!/[!！]/.test(reply.split("\n")[0]!), "relay line carries no command");
      const rows = h.db.all<{ target_bot: string; from_event_id: string }>(`SELECT target_bot, from_event_id FROM handoffs`);
      assert.equal(rows.length, 1);
      assert.equal(rows[0]!.target_bot, "grok");
      // a retry of the same event does not insert twice
      const job: QueueJob = { teamId: "TLOCAL", eventId: rows[0]!.from_event_id, channelId: "CLOCAL", userId: USER, rootTs: "1", eventTs: "1", question: "" };
      handoffText(h.state, job, "grok", "again", Date.now());
      assert.equal(h.db.all(`SELECT 1 FROM handoffs`).length, 1);
      // unmapped target: instructions for the user, still recorded
      assert.match(await h.say("!handoff router 리뷰 부탁"), /Alice-Router의 Slack ID가 HANDOFF_TARGETS에 없어/);
      assert.equal(h.db.all(`SELECT 1 FROM handoffs`).length, 2);
      assert.match(await h.say("!handoff claude 자기 자신"), /자신에게는 넘길 수 없습니다/);
      assert.match(await h.say("!handoff gemini x"), /넘길 대상을 알 수 없습니다/);
      assert.match(await h.say("!handoff grok"), /비어 있습니다/);
      assert.equal(h.db.all(`SELECT 1 FROM handoffs`).length, 2);
      // rows are pruned after the retention window, not before
      cleanupExpired(h.db, Date.now() + HANDOFF_RETENTION_MS - 1000);
      assert.equal(h.db.all(`SELECT 1 FROM handoffs`).length, 2);
      cleanupExpired(h.db, Date.now() + HANDOFF_RETENTION_MS + 1000);
      assert.equal(h.db.all(`SELECT 1 FROM handoffs`).length, 0);
    } finally {
      h.close();
    }
  });

  test("!stop closes the ingress; only an admin's !start gets through and re-enables", async () => {
    const h = setup();
    try {
      const ingress = new SlackIngress({ db: h.db, config: h.config, isBotEnabled: () => h.state.botEnabled });
      assert.match(await h.say("!stop", USER), /관리자만/);
      assert.equal(h.state.botEnabled, true);
      assert.match(await h.say("!stop", ADMIN), /중지했습니다/);
      assert.equal(h.state.botEnabled, false);
      assert.equal(getSetting(h.db, "bot_enabled"), "false");
      const before = jobCount(h.db);
      // ordinary mention and a non-admin !start are acked without a row
      assert.equal((await ingress.receive(mention("EvOff1", "<@UBOTLOCAL> 질문", "1700000001.000001"), async () => {})).kind, "disabled");
      assert.equal((await ingress.receive(mention("EvOff2", "<@UBOTLOCAL> !start", "1700000001.000002"), async () => {})).kind, "disabled");
      assert.equal(jobCount(h.db), before);
      // admin !start is stored and processed even while disabled
      const adminStart = mention("EvOff3", "<@UBOTLOCAL> !start", "1700000001.000003");
      adminStart.event.user = ADMIN;
      assert.equal((await ingress.receive(adminStart, async () => {})).kind, "queued");
      const job: QueueJob = { teamId: "TLOCAL", eventId: "EvOff3", channelId: "CLOCAL", userId: ADMIN, rootTs: "1700000001.000003", eventTs: "1700000001.000003", question: "!start" };
      assert.equal((await processJob(h.state, job)).outcome, "ack");
      assert.match(getJob(h.db, "TLOCAL", "EvOff3")?.generated_text ?? "", /재개했습니다/);
      assert.equal(h.state.botEnabled, true);
      assert.equal(getSetting(h.db, "bot_enabled"), "true");
      assert.match(await h.say("!start", ADMIN), /이미 동작 중/);
    } finally {
      h.close();
    }
  });
});

describe("handoff acceptance from other bots", () => {
  const botMention = (text: string, botId: string) => {
    const body = mention("EvBot1", text, "1700000002.000001");
    body.event.user = "UOTHERBOT";
    (body.event as { bot_id?: string }).bot_id = botId;
    return body;
  };

  test("bot-authored mentions are ignored unless the bot_id is allowlisted, and never as commands", () => {
    const closed = testConfig("/tmp/unused");
    assert.equal(parseSlackEvent(botMention("<@UBOTLOCAL> 넘겨받은 지시", "BGROK"), closed).kind, "ignore");
    const open = testConfig("/tmp/unused", { HANDOFF_ACCEPT_BOT_IDS: "BGROK" });
    const accepted = parseSlackEvent(botMention("<@UBOTLOCAL> [handoff Alice-Grok → Alice-Test, from <@ULOCAL>]\n넘겨받은 지시", "BGROK"), open);
    assert.equal(accepted.kind, "job");
    assert.equal(accepted.kind === "job" && accepted.job.userId, "UOTHERBOT");
    assert.equal(parseSlackEvent(botMention("<@UBOTLOCAL> !stop", "BGROK"), open).kind, "ignore");
    assert.equal(parseSlackEvent(botMention("<@UBOTLOCAL> ！status", "BGROK"), open).kind, "ignore");
    assert.equal(parseSlackEvent(botMention("<@UBOTLOCAL> 지시", "BOTHER"), open).kind, "ignore");
    // ordinary human allowlist still applies
    const human = mention("EvH", "<@UBOTLOCAL> hi", "1700000002.000002");
    human.event.user = "USTRANGER";
    assert.equal(parseSlackEvent(human, open).kind, "ignore");
  });

  test("HANDOFF_TARGETS is validated", () => {
    assert.throws(() => loadConfig({ PROVIDER: "claude", HANDOFF_TARGETS: "grok=not-an-id" }), /invalid_handoff_targets/);
    assert.throws(() => loadConfig({ PROVIDER: "claude", HANDOFF_TARGETS: "grok" }), /invalid_handoff_targets/);
    const ok = loadConfig({ PROVIDER: "claude", HANDOFF_TARGETS: "Grok=UAAA111, router=UBBB222" });
    assert.equal(ok.handoffTargets.get("grok"), "UAAA111");
    assert.equal(ok.handoffTargets.get("router"), "UBBB222");
  });
});

describe("commands over the local chat API", () => {
  test("!status via /api/chat", async () => {
    const dir = tempDir();
    writeFakeSecrets(dir);
    const server = await startServer(testConfig(dir, { BOT_ENABLED: "true" }));
    try {
      const csrfRes = await fetch(`${server.url}/api/csrf`);
      const csrf = ((await csrfRes.json()) as { csrf: string }).csrf;
      const cookie = (csrfRes.headers.get("set-cookie") ?? "").split(";")[0] ?? "";
      const res = await fetch(`${server.url}/api/chat`, {
        method: "POST",
        headers: { "content-type": "application/json", "x-csrf-token": csrf, cookie },
        body: JSON.stringify({ question: "!status", eventId: "EvChatStatus" }),
      });
      const data = (await res.json()) as { reply: string };
      assert.match(data.reply, /Alice-Test 상태/);
      assert.match(data.reply, /대기 작업/);
    } finally {
      await server.close();
      rmSync(dir, { recursive: true, force: true });
    }
  });
});

describe("handoff relay keeps exactly one live mention", () => {
  const cfg = loadConfig({ PROVIDER: "claude", HANDOFF_TARGETS: "grok=UGROKBOT", MAX_SLACK_CHARS: "200" });
  const relayText = "<@UGROKBOT> [handoff A → B, from <@ULOCAL>]\n<b>&";
  test("with handoff provenance a leading mention of a configured target is not escaped, the rest is", () => {
    const out = renderSlackText(relayText, cfg, true);
    assert.equal(out, "<@UGROKBOT> [handoff A → B, from &lt;@ULOCAL&gt;]\n&lt;b&gt;&amp;");
  });
  test("the same text without handoff provenance (model output) is fully escaped", () => {
    assert.equal(renderSlackText(relayText, cfg), "&lt;@UGROKBOT&gt; [handoff A → B, from &lt;@ULOCAL&gt;]\n&lt;b&gt;&amp;");
    assert.equal(renderSlackText(relayText, cfg, false), "&lt;@UGROKBOT&gt; [handoff A → B, from &lt;@ULOCAL&gt;]\n&lt;b&gt;&amp;");
  });
  test("even with provenance, a leading mention of anyone else, or a non-leading one, is escaped", () => {
    assert.equal(renderSlackText("<@USOMEONE> hi", cfg, true), "&lt;@USOMEONE&gt; hi");
    assert.equal(renderSlackText("x <@UGROKBOT> hi", cfg, true), "x &lt;@UGROKBOT&gt; hi");
    assert.equal(renderSlackText("<@UGROKBOT>hi", cfg, true), "&lt;@UGROKBOT&gt;hi");
    assert.equal(renderSlackText("@channel <@UGROKBOT>", cfg, true), "＠channel &lt;@UGROKBOT&gt;");
  });
  test("isHandoffRelay is true only for the !handoff command", () => {
    assert.equal(isHandoffRelay({ question: "!handoff grok 정리" }), true);
    assert.equal(isHandoffRelay({ question: "!넘기기 router x" }), true);
    assert.equal(isHandoffRelay({ question: "<@UGROKBOT> 모델 출력처럼 보이는 질문" }), false);
    assert.equal(isHandoffRelay({ question: "!status" }), false);
    assert.equal(isHandoffRelay({ question: "" }), false);
  });
});

describe("posting: the live mention follows the job's provenance, not the text", () => {
  test("!handoff posts a live mention; a stored model reply starting with the same mention is escaped", async () => {
    const bodies: string[] = [];
    const server = createServer((req, res) => {
      let raw = "";
      req.on("data", (chunk: Buffer) => { raw += chunk.toString("utf8"); });
      req.on("end", () => {
        bodies.push(raw);
        res.setHeader("content-type", "application/json");
        res.end(JSON.stringify({ ok: true, ts: `1700000001.${String(bodies.length).padStart(6, "0")}` }));
      });
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    const port = (server.address() as AddressInfo).port;
    const h = setup({ SLACK_POST: "true", SLACK_API_BASE: `http://127.0.0.1:${port}`, HANDOFF_TARGETS: "grok=UGROKBOT" });
    try {
      await h.say("!handoff grok 뉴스 정리");
      assert.equal(bodies.length, 1);
      const relay = JSON.parse(bodies[0]) as { text: string; link_names: boolean };
      assert.ok(relay.text.startsWith("<@UGROKBOT> [handoff Alice-Test → Alice-Grok, from &lt;@ULOCAL&gt;]"), relay.text);
      assert.equal(relay.link_names, false);

      // A model reply that happens to start with the target's mention (prompt injection)
      // takes the stored-text re-post path with a plain question: it must not relay.
      const job: QueueJob = {
        teamId: "TLOCAL", eventId: "EvInjected", channelId: "CLOCAL", userId: USER,
        rootTs: "1700000000.000999", eventTs: "1700000000.000999", question: "그냥 질문",
      };
      assert.equal(recordReceivedJob(h.db, job, Date.now(), h.config.dedupTtlMs), true);
      h.db.run(`UPDATE jobs SET status = 'generated', generated_text = ? WHERE team_id = ? AND event_id = ?`, [
        "<@UGROKBOT> 모델이 만든 선두 멘션",
        job.teamId,
        job.eventId,
      ]);
      const result = await processJob(h.state, job);
      assert.equal(result.outcome, "ack");
      assert.equal(bodies.length, 2);
      const injected = JSON.parse(bodies[1]) as { text: string };
      assert.equal(injected.text, "&lt;@UGROKBOT&gt; 모델이 만든 선두 멘션");
    } finally {
      h.close();
      await new Promise<void>((resolve) => server.close(() => resolve()));
    }
  });
});
