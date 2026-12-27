import assert from "node:assert/strict";
import { describe, test } from "node:test";
import { nextCron, parseCron, parseKstDateTime } from "../src/time.ts";
import { MIN, T0, rig, tempDir } from "./helpers.ts";

const at = (s: string) => parseKstDateTime(s)!;
const next = (spec: string, from: string) => nextCron(parseCron(spec), at(from));

describe("time", () => {
  test("cron in Korean time", () => {
    assert.equal(next("0 9 * * *", "2026-12-28T10:00"), at("2026-12-29T09:00"));
    assert.equal(next("0 9 * * *", "2026-12-28T09:00"), at("2026-12-29T09:00")); // strictly after
    assert.equal(next("*/15 * * * *", "2026-12-28T10:01"), at("2026-12-28T10:15"));
    assert.equal(next("0 9 * * 0", "2026-12-28T10:00"), at("2027-01-03T09:00")); // Sunday
    assert.equal(next("0 9 * * 7", "2026-12-28T10:00"), at("2027-01-03T09:00"));
    assert.equal(next("30 8 * * 1-5", "2027-01-01T09:00"), at("2027-01-04T08:30"));
    assert.equal(next("0 0 29 2 *", "2026-12-28T10:00"), at("2028-02-29T00:00"));
    assert.equal(next("0 9 1 * 1", "2026-12-28T10:00"), at("2027-01-01T09:00")); // dom OR dow
    assert.equal(next("0 0 30 2 *", "2026-12-28T10:00"), null);
  });
  test("bad input is refused", () => {
    for (const bad of ["", "* * * *", "60 * * * *", "* 24 * * *", "5-1 * * * *", "*/0 * * * *", "a * * * *", "* * 0 * *", "* * * 13 *", "* * * * 8"]) assert.throws(() => parseCron(bad), /invalid_cron/, bad);
    for (const bad of ["2026-02-30T09:00", "2026-12-28T24:00", "2026-13-01T00:00", "tomorrow"]) assert.equal(parseKstDateTime(bad), null, bad);
  });
});

describe("scheduler", () => {
  test("a daily notice fires once per occurrence, also across a restart", async () => {
    const dir = tempDir();
    const a = rig(dir);
    assert.match(await a.say("!schedule add 0 11 * * * notify 뉴스 확인"), /예약했습니다.*2026-12-28 11:00 KST/);
    a.clock.t = T0 + 60 * MIN;
    await a.app.tick();
    await a.app.tick();
    assert.equal(a.sent.filter((m) => m.text.includes("뉴스 확인") && m.text.startsWith("[Alice 예약]")).length, 1);
    // Crash after the run was recorded but before next_run_at moved: rewind it.
    a.app.db.run(`UPDATE schedules SET next_run_at = ?`, [T0 + 60 * MIN]);
    await a.app.stop();
    const b = rig(dir, {}, T0 + 61 * MIN);
    await b.app.tick();
    assert.equal(b.sent.length, 0);
    assert.equal(b.app.db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM schedule_runs`)!.n, 1);
    await b.app.stop();
  });

  test("missed occurrences: skip and tell, or run exactly one", async () => {
    const r = rig();
    await r.say("!schedule add 0 * * * * notify 매시간");
    r.app.db.run(`INSERT INTO schedules SELECT 'S-aaaaaa', '한번', kind, spec, action_json, channel_id, 'run_once', state, next_run_at, last_run_at, created_by, created_at, updated_at FROM schedules LIMIT 1`);
    r.sent.length = 0;
    r.clock.t = T0 + 5 * 60 * MIN + 30 * MIN; // 5 occurrences missed, the last one 30 min ago
    await r.app.tick();
    const notices = r.sent.filter((m) => m.text.startsWith("[Alice 예약]"));
    assert.equal(notices.length, 1);
    assert.match(notices[0]!.text, /한번/);
    assert.equal(r.sent.filter((m) => /5회를 제때/.test(m.text)).length, 2);
    r.clock.t += 30 * MIN;
    await r.app.tick();
    assert.equal(r.sent.filter((m) => m.text.startsWith("[Alice 예약]")).length, 3); // both back on time
    await r.app.stop();
  });

  test("one-time, pause, resume, cancel, run now", async () => {
    const r = rig();
    const id = /S-[a-f0-9]{6}/.exec(await r.say("!schedule add 2026-12-28T10:30 notify 회의"))![0];
    assert.match(await r.say(`!schedule run ${id}`), /지금 실행/);
    assert.match(await r.say(`!stop ${id}`), /일시정지/);
    r.clock.t = T0 + 31 * MIN;
    await r.app.tick();
    assert.equal(r.sent.filter((m) => m.text.startsWith("[Alice 예약]")).length, 1); // only the manual run
    assert.match(await r.say(`!schedule resume ${id}`), /이미 지난 시각/);
    assert.match(await r.say(`!schedule cancel ${id}`), /취소/);
    assert.match(await r.say("!schedule list"), /예약 없음/);
    assert.match(await r.say("!schedule add 2026-12-01T10:30 notify 과거"), /이미 지난/);
    await r.app.stop();
  });

  test("usage report and asking a bot", async () => {
    const r = rig();
    await r.say("!schedule add 1 10 * * * usage");
    await r.say("!schedule add 1 10 * * * ask claude 오늘 할 일 정리");
    assert.match(await r.say("!schedule add 1 10 * * * ask nobody 질문"), /그런 봇이 없습니다/);
    r.clock.t = T0 + MIN;
    for (let i = 0; i < 4; i += 1) await r.app.tick();
    assert.ok(r.sent.some((m) => /오늘 사용량/.test(m.text) && /claude/.test(m.text)));
    assert.ok(r.sent.some((m) => /착수 선언/.test(m.text)));
    assert.ok(r.sent.some((m) => /완료/.test(m.text) && /\[모의\] 오늘 할 일 정리/.test(m.text)));
    await r.app.stop();
  });
});
