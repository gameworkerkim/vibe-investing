import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { setPolicy } from "../src/limits.ts";
import { MIN, T0, rig, tempDir, type Rig } from "./helpers.ts";

const spend = (r: Rig, bot: string, usd: number) => { r.client.states.get(bot)!.usage.spentUsd = usd; };
const limit = (r: Rig, bot: string) => r.client.states.get(bot)!.limits.effectiveUsd!;
const alerts = (r: Rig, re: RegExp) => r.sent.filter((m) => re.test(m.text)).length;

describe("usage alerts", () => {
  test("one alert per $10 step, highest step only, new day starts over", async () => {
    const r = rig();
    spend(r, "claude", 9.99);
    await r.app.tick(true);
    assert.equal(alerts(r, /사용액이/), 0);
    spend(r, "claude", 10);
    await r.app.tick(true);
    await r.app.tick(true);
    assert.equal(alerts(r, /claude 오늘 사용액이 \$10\.00/), 1);
    spend(r, "claude", 47);
    await r.app.tick(true);
    assert.equal(alerts(r, /\$40\.00를 넘었습니다/), 1);
    assert.equal(alerts(r, /사용액이/), 2);
    r.clock.t = T0 + 24 * 60 * MIN;
    spend(r, "claude", 12);
    await r.app.tick(true);
    assert.equal(alerts(r, /\$10\.00를 넘었습니다/), 2);
    await r.app.stop();
  });

  test("an alert survives a Slack outage and a crash while sending", async () => {
    const dir = tempDir();
    const r = rig(dir);
    r.reply.next = { kind: "unknown" };
    spend(r, "claude", 10);
    await r.app.tick(true);
    r.app.db.run(`UPDATE outbox SET state = 'sending'`);
    await r.app.stop();
    const b = rig(dir, {}, T0 + 60 * MIN, r.client);
    await b.app.tick();
    assert.equal(alerts(b, /claude 오늘 사용액이/), 1);
    await b.app.stop();
  });

  test("yesterday's spending of an unreachable bot is not counted today", async () => {
    const r = rig();
    spend(r, "grok", 40);
    await r.app.tick(true);
    r.client.states.delete("grok");
    r.clock.t = T0 + 24 * 60 * MIN;
    await r.app.tick(true);
    assert.match(await r.say("!budget"), /grok: 오늘 값을 아직 받지 못함[\s\S]*합계: \$0\.00/);
    await r.app.stop();
  });

  test("limit reached, outage and recovery are told once", async () => {
    const r = rig();
    r.client.states.get("grok")!.budgetRefusedAt = T0;
    for (let i = 0; i < 3; i += 1) await r.app.tick(true);
    assert.equal(alerts(r, /grok 봇이 오늘 한도에 걸려/), 1);
    const saved = r.client.states.get("grok")!;
    r.client.states.delete("grok");
    for (let i = 0; i < 5; i += 1) await r.app.tick(true);
    assert.equal(alerts(r, /연결할 수 없습니다/), 1);
    r.client.states.set("grok", saved);
    for (let i = 0; i < 3; i += 1) await r.app.tick(true);
    assert.equal(alerts(r, /복구/), 1);
    await r.app.stop();
  });
});

describe("unified limits", () => {
  test("per-bot limit, never above the bot's own ceiling", async () => {
    const r = rig();
    setPolicy(r.app.db, r.app.config, { bots: { claude: 30, grok: 500 } }, "test", T0);
    await r.app.tick(true);
    assert.equal(limit(r, "claude"), 30);
    assert.equal(limit(r, "grok"), 100);
    setPolicy(r.app.db, r.app.config, { bots: {} }, "test", T0);
    await r.app.tick(true);
    assert.equal(limit(r, "claude"), 100);
    await r.app.stop();
  });

  test("limits in force never add up to more than the total, after every single change", async () => {
    const r = rig();
    const orig = r.client.setLimit.bind(r.client);
    let total = Infinity;
    r.client.setLimit = async (a, usd) => {
      const out = await orig(a, usd);
      if (armed) assert.ok(limit(r, "claude") + limit(r, "grok") <= total + 0.02, `${limit(r, "claude")} + ${limit(r, "grok")} > ${total}`);
      return out;
    };
    let armed = false;
    setPolicy(r.app.db, r.app.config, { totalUsd: 50 }, "test", T0);
    await r.app.tick(true);
    total = 50;
    armed = true;
    assert.ok(Math.abs(limit(r, "claude") - 25) < 0.01);
    for (const [c, g] of [[5, 0], [20, 1], [30, 3], [30, 15], [31, 18.9]] as const) {
      spend(r, "claude", Math.min(c, limit(r, "claude")));
      spend(r, "grok", Math.min(g, limit(r, "grok")));
      await r.app.tick(true);
    }
    assert.equal(alerts(r, /80%/), 1);
    await r.app.stop();
  });

  test("an unreachable bot keeps its share reserved", async () => {
    const r = rig();
    setPolicy(r.app.db, r.app.config, { totalUsd: 60 }, "test", T0);
    await r.app.tick(true);
    r.client.states.delete("grok"); // still allowed to spend 30
    await r.app.tick(true);
    assert.ok(Math.abs(limit(r, "claude") - 30) < 0.01);
    await r.app.stop();
  });

  test("bad values are refused", () => {
    const r = rig();
    for (const bad of [{ bots: { nobody: 1 } }, { bots: { claude: -1 } }, { bots: { claude: "5" } }, { totalUsd: NaN }, { totalUsd: 1e9 }]) assert.throws(() => setPolicy(r.app.db, r.app.config, bad, "test", T0), /unknown_bot|invalid_limit/);
    return r.app.stop();
  });
});
