import assert from "node:assert/strict";
import { describe, test } from "node:test";
import type { RunReply } from "../src/bots.ts";
import { MIN, T0, rig, tempDir, ticks, type Rig } from "./helpers.ts";

const add = async (r: Rig, bot = "claude", items = "하나\n둘\n셋") => /B-\d{8}-[a-f0-9]{6}/.exec(await r.say(`!batch add ${bot} 분류\n공통 지시\n---\n${items}`))![0];
const state = (r: Rig, id: string) => r.app.db.get<{ state: string; note: string }>(`SELECT state, note FROM tasks WHERE id = ?`, [id])!;
const items = (r: Rig, id: string) => r.app.db.all<{ state: string; result: string | null; run_id: string | null }>(`SELECT state, result, run_id FROM task_items WHERE task_id = ? ORDER BY seq`, [id]);

describe("batches", () => {
  test("declares first, then runs every item once and reports", async () => {
    const r = rig();
    const started: string[] = [];
    const orig = r.client.startRun.bind(r.client);
    r.client.startRun = async (a, id, p) => {
      assert.ok(r.sent.some((m) => m.text.startsWith("[Alice] 착수 선언 B-")), "nothing may start before the declaration is posted");
      started.push(p);
      return orig(a, id, p);
    };
    const id = await add(r);
    await ticks(r, 10);
    assert.deepEqual(started, ["하나", "둘", "셋"].map((x) => `공통 지시\n\n[항목]\n${x}`));
    assert.equal(state(r, id).state, "done");
    const declaration = r.sent.find((m) => m.text.startsWith("[Alice] 착수 선언 B-"))!;
    assert.match(declaration.text, /담당: claude \/ mock-claude/);
    assert.equal(r.sent.filter((m) => m.text.includes("완료. 성공 3 / 실패 0 / 전체 3")).length, 1);
    await r.app.stop();
  });

  test("a declaration with an unknown outcome is repeated, and nothing starts meanwhile", async () => {
    const r = rig();
    r.reply.next = { kind: "unknown" };
    const id = await add(r);
    r.clock.t += 5000;
    await ticks(r, 2);
    assert.equal(state(r, id).state, "declaring");
    assert.equal(r.client.runs.size, 0);
    r.reply.next = null;
    r.clock.t += 60_000;
    await ticks(r, 10);
    assert.equal(state(r, id).state, "done");
    await r.app.stop();
  });

  test("nothing is declared while everything is stopped", async () => {
    const r = rig();
    await r.say("!stop all");
    const id = await add(r);
    await ticks(r, 4);
    assert.ok(!r.sent.some((m) => m.text.startsWith("[Alice] 착수 선언")));
    await r.say("!resume");
    await ticks(r, 10);
    assert.equal(state(r, id).state, "done");
    await r.app.stop();
  });

  for (const outcome of [{ kind: "rejected", errorClass: "permission" }] as const) {
    test(`no start when the declaration is ${outcome.kind}`, async () => {
      const r = rig();
      const id = await add(r);
      // Undo what the first pass did, then make Slack fail.
      r.app.db.exec(`DELETE FROM assignments; UPDATE tasks SET state = 'declaring', note = ''; UPDATE task_items SET state = 'queued', run_id = NULL; DELETE FROM outbox`);
      r.client.runs.clear();
      r.reply.next = outcome;
      await ticks(r, 4);
      assert.equal(state(r, id).state, "undeclared");
      assert.equal(r.client.runs.size, 0);
      r.reply.next = null;
      await r.say(`!batch retry ${id}`);
      await ticks(r, 10);
      assert.equal(state(r, id).state, "done");
      await r.app.stop();
    });
  }

  test("a model change is declared again before the next item", async () => {
    const r = rig();
    const id = await add(r);
    r.client.states.get("claude")!.model = "mock-new";
    await r.app.tick(true);
    await ticks(r, 10);
    assert.ok(r.sent.some((m) => /담당 변경/.test(m.text) && /mock-new/.test(m.text) && /이전 mock-claude/.test(m.text)));
    assert.equal(state(r, id).state, "done");
    await r.app.stop();
  });

  test("restart resumes: finished items stay, the item in flight is not sent twice", async () => {
    const dir = tempDir();
    const a = rig(dir);
    const id = await add(a);
    await ticks(a, 2);
    const before = items(a, id);
    assert.ok(before.some((i) => i.state === "dispatched"));
    const calls: string[] = [];
    await a.app.stop();
    const orig = a.client.startRun.bind(a.client);
    a.client.startRun = async (al, rid, p) => { calls.push(rid); return orig(al, rid, p); };
    const b = rig(dir, {}, T0 + MIN, a.client);
    await ticks(b, 10);
    assert.equal(state(b, id).state, "done");
    assert.equal(new Set(calls).size, calls.length);
    assert.ok(!calls.includes(before.find((i) => i.state === "dispatched")!.run_id!));
    await b.app.stop();
  });

  test("budget refusal waits until tomorrow, or until the limits change", async () => {
    const r = rig();
    const answers = new Map<string, RunReply>();
    r.client.getRun = async (_a, id) => answers.get(id) ?? { kind: "failed", errorClass: "budget" };
    const id = await add(r, "claude", "하나");
    await ticks(r, 3);
    assert.deepEqual({ ...state(r, id) }, { state: "waiting", note: "오늘 한도에 걸려 대기" });
    r.clock.t = T0 + 13 * 60 * MIN; // 23:00 KST
    await ticks(r, 3);
    assert.equal(state(r, id).state, "waiting");
    r.client.getRun = async () => ({ kind: "done", text: "됨", model: "m" });
    r.clock.t = T0 + 14 * 60 * MIN + 2 * MIN;
    await ticks(r, 5);
    assert.equal(state(r, id).state, "done");
    await r.app.stop();
  });

  test("failures are reported, not moved to another bot; retry runs only the failed ones", async () => {
    const r = rig();
    const good: RunReply = { kind: "done", text: "됨", model: "m" };
    r.client.getRun = async (_a, id) => (/-2-1$/.test(id) ? { kind: "failed", errorClass: "provider" } : good);
    let grok = 0;
    const orig = r.client.startRun.bind(r.client);
    r.client.startRun = async (a, i, p) => { if (a === "grok") grok += 1; return orig(a, i, p); };
    const id = await add(r);
    await ticks(r, 10);
    assert.equal(state(r, id).state, "partial");
    assert.ok(r.sent.some((m) => m.text.startsWith("[Alice 문제]") && m.text.includes(id)));
    assert.equal(grok, 0);
    const n = r.client.runs.size;
    await r.say(`!batch retry ${id}`);
    await ticks(r, 6);
    assert.equal(state(r, id).state, "done");
    assert.equal(r.client.runs.size, n + 1);
    await r.app.stop();
  });

  test("pause, cancel and stop all keep new items from leaving", async () => {
    const r = rig();
    const id = await add(r);
    await r.say(`!batch pause ${id}`);
    const n = r.client.runs.size;
    await ticks(r, 4);
    assert.equal(r.client.runs.size, n);
    await r.say(`!batch resume ${id}`);
    await r.say("!stop all");
    const m = r.client.runs.size;
    await ticks(r, 4);
    assert.equal(r.client.runs.size, m);
    assert.match(await r.say("!status"), /전체 정지 중/);
    await r.say(`!stop ${id}`);
    await r.say("!resume");
    await ticks(r, 4);
    assert.equal(state(r, id).state, "canceled");
    assert.equal(r.client.runs.size, m);
    assert.ok(items(r, id).every((i) => i.state !== "queued" && i.state !== "dispatched"));
    await r.app.stop();
  });

  test("a bot that is down or stopped only delays the batch", async () => {
    const r = rig();
    r.client.states.get("claude")!.enabled = false;
    await r.app.tick(true);
    const id = await add(r, "claude", "하나");
    await ticks(r, 4);
    assert.equal(r.client.runs.size, 0);
    r.client.states.get("claude")!.enabled = true;
    await r.app.tick(true);
    await ticks(r, 4);
    assert.equal(state(r, id).state, "done");
    await r.app.stop();
  });
});

describe("Slack commands", () => {
  test("readers cannot change anything; a redelivered event acts once", async () => {
    const r = rig();
    for (const c of ["!schedule add 0 9 * * * notify x", "!batch add claude t\n---\nx", "!stop all", "!resume", "!batch cancel B-20261228-aaaaaa"]) assert.match(await r.say(c, "UREADER"), /관리자/, c);
    assert.match(await r.say("!status", "UREADER"), /동작 중/);
    const payload = { type: "event_callback", team_id: "TLOCAL", api_app_id: "ALOCAL", event_id: "EvSame", event: { type: "app_mention", user: "UADMIN", channel: "CLOCAL", ts: "1.000001", text: "<@UBOTLOCAL> !schedule add 0 9 * * * notify 한번만" } };
    for (let i = 0; i < 3; i += 1) { await r.app.ingress.receive(payload, async () => undefined); await r.app.tick(); }
    assert.equal(r.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM schedules`)!.n, 1);
    await r.app.stop();
  });
  test("bare !stop, limits from Slack, secrets and plain text", async () => {
    const r = rig();
    assert.match(await r.say("!stop"), /무엇을 멈출지/);
    assert.match(await r.say("!budget set claude 500"), /대시보드/);
    assert.match(await r.say("!schedule add 0 9 * * * notify xoxb-1234567890-abcdef"), /비밀값/); // security-ok: fake token in a test
    assert.match(await r.say("내일 뉴스 요약해 줘"), /아직 처리하지 못합니다/);
    await r.app.stop();
  });
});
