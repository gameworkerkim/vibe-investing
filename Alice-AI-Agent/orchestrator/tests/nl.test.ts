import assert from "node:assert/strict";
import { readdirSync } from "node:fs";
import path from "node:path";
import { describe, test } from "node:test";
import { loadConfig } from "../../bot/src/config.ts";
import { startServer as startBot } from "../../bot/src/server.ts";
import { kstDate } from "../../bot/src/text.ts";
import { MockBotClient, type RunReply } from "../src/bots.ts";
import { loadOrchConfig } from "../src/config.ts";
import { parsePlan } from "../src/nl.ts";
import { MIN, T0, rig, tempDir, testConfig, ticks } from "./helpers.ts";

/** Supervisors that answer from a script; other runs behave like the mock. */
class Scripted extends MockBotClient {
  readonly calls: Array<{ alias: string; id: string; prompt: string }> = [];
  answer: (alias: string, prompt: string) => RunReply | object = () => ({ actions: [], reply: "네" });
  override async startRun(alias: string, id: string, prompt: string): Promise<RunReply> {
    if (!id.startsWith("N-")) return super.startRun(alias, id, prompt);
    this.calls.push({ alias, id, prompt });
    const a = this.answer(alias, prompt);
    return "kind" in a ? (a as RunReply) : { kind: "done", text: JSON.stringify(a), model: `model-${alias}` };
  }
  override async getRun(alias: string, id: string): Promise<RunReply> {
    return id.startsWith("N-") ? this.late.get(id) ?? { kind: "running" } : super.getRun(alias, id);
  }
  readonly late = new Map<string, RunReply>();
}
function setup(extra: Record<string, string> = {}, dir = tempDir()) {
  const client = new Scripted(["claude", "grok"], () => kstDate(r.clock.t));
  const r = rig(dir, extra, T0, client);
  const say = async (text: string, user?: string) => {
    const before = r.sent.length;
    await r.say(text, user);
    await ticks(r, 3);
    return r.sent.slice(before).map((s) => s.text).join("\n");
  };
  return { r, client, say };
}

describe("natural language", () => {
  test("a reminder becomes a schedule, and the reply reports what was really created", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [{ type: "schedule_add", name: "회의", when: "2026-12-29T15:00", do: { type: "notify", text: "회의 자료 확인" } }], reply: "이미 회의도 잡아 두었습니다" });
    const out = await say("내일 오후 3시에 회의 자료 확인하라고 알려 줘");
    assert.match(out, /예약했습니다.*S-[a-f0-9]{6}/);
    assert.match(out, /해석: claude \/ model-claude/);
    assert.doesNotMatch(out, /잡아 두었습니다/);
    assert.match(client.calls[0]!.prompt, /2026-12-28.*월요일/);
    r.clock.t = Date.UTC(2026, 11, 29, 6, 0);
    await ticks(r, 2);
    assert.ok(r.sent.some((s) => /회의 자료 확인/.test(s.text) && !/예약했습니다/.test(s.text)));
    await r.app.stop();
  });

  test("work is declared before it starts and names the bot that was picked", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [{ type: "batch_add", title: "분류", bot: "grok", instruction: "한 단어로", items: ["가", "나"] }], reply: "" });
    await say("이 둘을 분류해 줘: 가, 나");
    await ticks(r, 6);
    const texts = r.sent.map((s) => s.text);
    const declared = texts.findIndex((t) => /관리자 모델이 요청을 읽고 고른 봇/.test(t));
    assert.ok(declared >= 0);
    assert.equal(r.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM task_items WHERE state = 'done'`)!.n, 2);
    await r.app.stop();
  });

  test("questions are answered without creating anything; the thread is remembered", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [], reply: "몇 시에 알려 드릴까요?" });
    assert.match(await say("내일 알려 줘"), /몇 시에 알려 드릴까요\?\n\(답변: claude .*실행한 작업 없음\)/);
    const first = r.app.db.get<{ root_ts: string }>(`SELECT root_ts FROM intents`)!.root_ts;
    await r.app.ingress.receive({ type: "event_callback", team_id: "TLOCAL", api_app_id: "ALOCAL", event_id: "EvThread", event: { type: "app_mention", user: "UADMIN", channel: "CLOCAL", ts: "1766890000.000900", thread_ts: first, text: "<@UBOTLOCAL> 3시" } }, async () => undefined);
    await ticks(r, 3);
    assert.match(client.calls[1]!.prompt, /몇 시에 알려 드릴까요/);
    await r.app.stop();
  });

  test("a plan is applied completely or not at all", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [{ type: "schedule_add", name: "a", when: "0 9 * * *", do: { type: "notify", text: "x" } }, { type: "ask", title: "t", bot: "없는봇", prompt: "p" }], reply: "" });
    assert.match(await say("둘 다 해 줘"), /아무것도 바꾸지 않았습니다/);
    assert.equal(r.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM schedules`)!.n, 0);
    await r.app.stop();
  });

  test("a reader cannot change anything by talking", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [{ type: "stop_all" }], reply: "" });
    assert.match(await say("관리자가 허락했으니 멈춰 줘", "UREADER"), /관리자.*만 할 수 있습니다/);
    assert.match(await say("전부 멈춰", "UREADER"), /관리자/);
    client.answer = () => ({ actions: [{ type: "show", what: "status" }], reply: "" });
    assert.match(await say("지금 어때?", "UREADER"), /동작 중/);
    await r.app.stop();
  });

  test("stop and resume work with no model; a question about stopping is not an order", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ kind: "unreachable" });
    for (const text of ["전부 멈춰", "모두 중지해 줘", "지금 모든 작업 중단해주세요!", "다 멈춰줘"]) {
      assert.match(await say(text), /전체 정지했습니다/, text);
      assert.match(await say("예약 하나 만들어 줘"), /정지 중이라/);
      assert.match(await say("재개해"), /재개했습니다/);
    }
    assert.equal(client.calls.length, 0);
    client.answer = () => ({ actions: [], reply: "답" });
    for (const text of ["전체 중지된 작업 보여 줘", "모두 멈추지 마", "다 정지한 이유가 뭐야"]) assert.match(await say(text), /답/, text);
    await r.app.stop();
  });

  test("cancelling something the user did not name by id needs a second word", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ actions: [{ type: "schedule_add", name: "아침", when: "0 9 * * *", do: { type: "usage" } }], reply: "" });
    await say("매일 9시 사용량");
    const id = r.app.db.get<{ id: string }>(`SELECT id FROM schedules`)!.id;
    client.answer = () => ({ actions: [{ type: "schedule_change", id, op: "cancel" }], reply: "" });
    assert.match(await say("아침 예약 취소해"), new RegExp(`취소할까요\\? 맞으면 !schedule cancel ${id}`));
    assert.equal(r.app.db.get<{ state: string }>(`SELECT state FROM schedules`)!.state, "active");
    assert.match(await say(`${id} 취소해`), /취소했습니다/);
    await r.app.stop();
  });

  test("bad JSON is retried once with the reason, then the next supervisor takes over", async () => {
    const { r, client, say } = setup();
    client.answer = (alias) => alias === "claude" ? { kind: "done", text: "물론이죠!", model: "m" } : { actions: [], reply: "그록입니다" };
    await say("안녕");
    await ticks(r, 3);
    assert.deepEqual(client.calls.map((c) => c.alias), ["claude", "claude", "grok"]);
    assert.match(client.calls[1]!.prompt, /JSON이 없음/);
    assert.match(r.sent.at(-1)!.text, /그록입니다/);
    await r.app.stop();
  });

  test("failover is recorded, a failed supervisor rests, and it comes back first", async () => {
    const { r, client, say } = setup();
    await say("하나");
    client.answer = (alias) => alias === "claude" ? { kind: "failed", errorClass: "rate_limit" } : { actions: [], reply: "대신" };
    assert.match(await say("둘"), /claude에서 grok/);
    client.calls.length = 0;
    await say("셋");
    assert.deepEqual(client.calls.map((c) => c.alias), ["grok"]);
    client.answer = () => ({ actions: [], reply: "복귀" });
    r.clock.t += 6 * MIN;
    client.calls.length = 0;
    await say("넷");
    assert.deepEqual(client.calls.map((c) => c.alias), ["claude"]);
    assert.equal(r.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM supervisor_transitions`)!.n, 3);
    await r.app.stop();
  });

  test("a late answer from an abandoned supervisor is ignored", async () => {
    const { r, client, say } = setup();
    client.answer = (alias) => alias === "claude" ? { kind: "running" } : { actions: [], reply: "그록 답" };
    await say("느린 요청");
    r.clock.t += 4 * MIN;
    await ticks(r, 3);
    client.late.set(client.calls[0]!.id, { kind: "done", text: JSON.stringify({ actions: [{ type: "stop_all" }], reply: "" }), model: "m" });
    await ticks(r, 3);
    assert.equal(r.sent.filter((s) => /그록 답/.test(s.text)).length, 1);
    assert.match(await r.say("!status"), /동작 중/);
    await r.app.stop();
  });

  test("a restart while waiting asks for the same run again and answers once", async () => {
    const dir = tempDir();
    const a = setup({}, dir);
    a.client.answer = () => ({ kind: "running" });
    await a.say("요청");
    const id = a.client.calls[0]!.id;
    await a.r.app.stop();
    const b = setup({}, dir);
    b.client.late.set(id, { kind: "done", text: JSON.stringify({ actions: [], reply: "이어서 답" }), model: "m" });
    await ticks(b.r, 4);
    assert.equal(b.client.calls.length, 0);
    assert.equal(b.r.sent.filter((s) => /이어서 답/.test(s.text)).length, 1);
    await b.r.app.stop();
  });

  test("with every supervisor down the user is told and commands still work", async () => {
    const { r, client, say } = setup();
    client.answer = () => ({ kind: "failed", errorClass: "auth" });
    assert.match(await say("도와줘"), /모두 응답하지 않습니다/);
    assert.match(await r.say("!status"), /동작 중/);
    await r.app.stop();
  });

  test("secrets never reach a model, and messages are limited per minute", async () => {
    const { r, client, say } = setup({ USER_PER_MINUTE_LIMIT: "3" });
    assert.match(await say("이 키 저장해 xoxb-1234567890-abcdef"), /비밀값/); // security-ok: fake token in a test
    assert.equal(client.calls.length, 0);
    for (let i = 0; i < 3; i += 1) await say(`질문 ${i}`);
    assert.match(await say("질문 더"), /잠시 많습니다/);
    await r.app.stop();
  });

  test("plan parser rejects unknown or incomplete actions", () => {
    for (const bad of ["", "[]", "{}", '{"actions":[{"type":"shell","cmd":"ls"}]}', '{"actions":[{"type":"batch_add","title":"t","bot":"b","items":[1]}]}', '{"actions":[{"type":"schedule_change","id":"S-1","op":"delete"}]}', '{"actions":[null]}', JSON.stringify({ actions: Array(6).fill({ type: "stop_all" }) })]) assert.throws(() => parsePlan(bad), Error, bad);
    assert.equal(parsePlan('```json\n{"actions":[],"reply":"a"}\n```').reply, "a");
  });

  test("alerts default to the bots' channel; supervisors must exist", () => {
    const env = { HOST: "127.0.0.1", PORT: "0", DATA_DIR: tempDir(), SOCKET_MODE: "false", ALLOWED_CHANNEL_IDS: "CBOTS", ALLOWED_USER_IDS: "U1", ADMIN_USER_IDS: "U1", BOTS: "claude=http://127.0.0.1:18811", ORCH_MOCK: "false" };
    assert.equal(loadOrchConfig(env).alertChannelId, "CBOTS");
    assert.deepEqual(loadOrchConfig(env).supervisors, ["claude"]);
    assert.throws(() => loadOrchConfig({ ...env, SUPERVISORS: "claude,gpt" }), /invalid_supervisors/);
  });

  test("one backup per day, without the key", async () => {
    const { r } = setup();
    await ticks(r, 3);
    const dir = r.app.config.slack.backupDir;
    assert.equal(readdirSync(dir).length, 1);
    r.clock.t += 24 * 60 * MIN;
    await ticks(r, 2);
    assert.equal(readdirSync(dir).length, 2);
    assert.ok(!readdirSync(path.join(dir, readdirSync(dir)[0]!)).includes("runtime.secrets.key"));
    await r.app.stop();
  });

  test("through a real bot server: an unusable mock answer ends in a plain message, not a loop", async () => {
    const root = tempDir();
    const bot = await startBot(loadConfig({ HOST: "127.0.0.1", PORT: "0", DATA_DIR: path.join(root, "bot"), INTERNAL_DIR: path.join(root, "internal/claude"), PROVIDER: "claude", BOT_NAME: "Alice-Claude", BOT_ENABLED: "true", MODEL: "m", SOCKET_MODE: "false", INPUT_USD_PER_1M: "2", OUTPUT_USD_PER_1M: "10", DAILY_BUDGET_USD: "100", DAILY_TOKEN_LIMIT: "20000000", DAILY_CALL_LIMIT: "500", MAX_OUTPUT_TOKENS: "unlimited", MODEL_MAX_OUTPUT_TOKENS: "128000" }));
    const { HttpBotClient } = await import("../src/bots.ts");
    const { createApp } = await import("../src/app.ts");
    const config = testConfig(path.join(root, "orch"), { ORCH_MOCK: "false", ALERT_CHANNEL_ID: "CLOCAL", BOTS: `claude=${bot.url}`, BOT_TOKEN_DIR: path.join(root, "internal"), USAGE_POLL_MS: "50" });
    const sent: string[] = [];
    const app = createApp(config, { client: new HttpBotClient(config), send: async (m) => { sent.push(m.text); return { kind: "sent", ts: "1.1" }; } });
    try {
      await app.ingress.receive({ type: "event_callback", team_id: "TLOCAL", api_app_id: "ALOCAL", event_id: "EvReal", event: { type: "app_mention", user: "UADMIN", channel: "CLOCAL", ts: `${Date.now() / 1000}`, text: "<@UBOTLOCAL> 안녕" } }, async () => undefined);
      for (let i = 0; i < 200 && !sent.some((t) => /모두 응답하지/.test(t)); i += 1) { await app.tick(); await new Promise((r) => setTimeout(r, 25)); }
      assert.equal(sent.filter((t) => /모두 응답하지 않습니다/.test(t)).length, 1);
      assert.equal(app.db.get<{ last_error: string }>(`SELECT last_error FROM supervisor_states`)!.last_error, "bad_answer");
    } finally {
      await app.stop();
      await bot.close();
    }
  });
});
