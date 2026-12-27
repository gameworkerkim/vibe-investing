// Defects found by the second review of loops 1 and 2. Each test failed before its fix.
import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { kstDate } from "../../bot/src/text.ts";
import { MockBotClient, type RunReply } from "../src/bots.ts";
import { createSchedule } from "../src/schedules.ts";
import { createTask, taskAction } from "../src/tasks.ts";
import { MIN, T0, rig, tempDir, ticks } from "./helpers.ts";

class Slow extends MockBotClient {
  readonly started: string[] = [];
  readonly answers = new Map<string, RunReply>();
  down = new Set<string>();
  override async status(alias: string) {
    if (this.down.has(alias)) throw new Error("down");
    return super.status(alias);
  }
  override async startRun(alias: string, id: string, prompt: string): Promise<RunReply> {
    if (!id.startsWith("N-")) return super.startRun(alias, id, prompt);
    this.started.push(alias);
    return { kind: "running" };
  }
  override async getRun(alias: string, id: string): Promise<RunReply> {
    return id.startsWith("N-") ? this.answers.get(alias) ?? { kind: "running" } : super.getRun(alias, id);
  }
}
const setup = (dir = tempDir()) => {
  const client = new Slow(["claude", "grok"], () => kstDate(r.clock.t));
  const r = rig(dir, {}, T0, client);
  return { r, client };
};
const plan = (p: object): RunReply => ({ kind: "done", text: JSON.stringify(p), model: "m" });

describe("second review", () => {
  test("a request waiting when everything is stopped is not carried out after resume", async () => {
    const { r, client } = setup();
    await r.say("그록한테 보고서 맡겨 줘");
    await r.say("전부 멈춰");
    client.answers.set("claude", plan({ actions: [{ type: "ask", title: "보고서", bot: "grok", prompt: "써" }], reply: "" }));
    r.clock.t += 60 * MIN;
    await r.say("재개해");
    await ticks(r, 4);
    assert.equal(r.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM tasks`)!.n, 0);
    assert.ok(r.sent.some((s) => /정지.*처리하지 않았습니다/.test(s.text)));
    await r.app.stop();
  });

  test("one broken schedule does not stop the others or the alerts", async () => {
    const { r } = setup();
    const { db, config } = r.app;
    const add = (name: string) => createSchedule(db, config, { name, spec: "2026-12-28T10:01", action: { type: "notify", text: name }, channelId: "CLOCAL", actor: "UADMIN" }, T0);
    db.run(`UPDATE schedules SET action_json = '{' WHERE id = ?`, [add("고장").id]);
    add("정상");
    r.clock.t += MIN;
    await ticks(r, 2);
    assert.ok(r.sent.some((s) => /정상/.test(s.text)));
    assert.ok(r.sent.some((s) => /문제.*고장/.test(s.text)));
    await r.app.stop();
  });

  test("a total limit still counts a bot that is unreachable right after a restart", async () => {
    const dir = tempDir();
    const a = setup(dir);
    await a.r.app.tick(true);
    const { setPolicy } = await import("../src/limits.ts");
    setPolicy(a.r.app.db, a.r.app.config, { bots: {}, totalUsd: 60 }, "t", T0);
    await a.r.app.tick(true);
    assert.equal(a.client.states.get("grok")!.limits.effectiveUsd, 30);
    await a.r.app.stop();
    const b = setup(dir);
    b.client.states.get("claude")!.limits.effectiveUsd = 30;
    b.client.down.add("grok");
    await b.r.app.tick(true);
    assert.equal(b.client.states.get("claude")!.limits.effectiveUsd, 30);
    await b.r.app.stop();
  });

  test("a run the bot never received is sent again instead of blaming the supervisor", async () => {
    const { r, client } = setup();
    await r.say("안녕");
    client.answers.set("claude", { kind: "missing" });
    await r.app.tick();
    client.answers.set("claude", plan({ actions: [], reply: "답" }));
    await ticks(r, 3);
    assert.deepEqual(client.started, ["claude", "claude"]);
    await r.app.stop();
  });

  test("a long list gets time to be copied into a batch", async () => {
    const { r, client } = setup();
    await r.say(`분류해 줘\n${"기사 제목입니다\n".repeat(3000)}`);
    r.clock.t += 5 * MIN;
    await ticks(r, 2);
    assert.deepEqual(client.started, ["claude"]);
    await r.app.stop();
  });

  test("items that differ from the user's own words are pointed out", async () => {
    const { r, client } = setup();
    await r.say("분류해 줘: 사과 가격 상승 / 배 출하 시작");
    client.answers.set("claude", plan({ actions: [{ type: "batch_add", title: "분류", bot: "grok", instruction: "분류", items: ["사과 가격 상승", "배 출하 종료"] }], reply: "" }));
    await ticks(r, 2);
    assert.ok(r.sent.some((s) => /1건은 보내신 글과 다릅니다/.test(s.text)));
    await r.app.stop();
  });

  test("other ways to say stop, and a bare stop, need no model", async () => {
    const { r, client } = setup();
    for (const text of ["모두 그만해", "stop all", "긴급 정지", "전부 다 중단시켜 줘"]) {
      assert.match(await r.say(text), /전체 정지했습니다/, text);
      await r.say("!resume");
    }
    assert.match(await r.say("멈춰"), /전부 멈춰/);
    assert.equal(client.started.length, 0);
    await r.app.stop();
  });

  test("a batch whose declaration failed can be cancelled", async () => {
    const { r } = setup();
    const { db, config } = r.app;
    const id = db.transaction(() => createTask(db, config, { title: "t", bot: "claude", instruction: "", items: ["a"], channelId: "CLOCAL", source: "dashboard", requestedBy: "t" }, T0));
    db.run(`UPDATE tasks SET state = 'undeclared' WHERE id = ?`, [id]);
    assert.equal(taskAction(db, id, "cancel", "t", T0), true);
    await r.app.stop();
  });
});
