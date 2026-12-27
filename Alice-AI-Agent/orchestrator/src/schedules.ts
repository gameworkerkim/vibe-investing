// Scheduler. A run is identified by (schedule, scheduled minute), and the row that
// records it commits together with the work it creates, so a restart can neither
// repeat nor lose one.
import { randomBytes } from "node:crypto";
import type { LocalDb } from "../../bot/src/db.ts";
import type { OrchConfig } from "./config.ts";
import { alert, audit, enqueue } from "./outbox.ts";
import { createTask } from "./tasks.ts";
import { formatKst, nextCron, parseCron, parseKstDateTime } from "./time.ts";

export type Action = { type: "notify"; text: string } | { type: "ask"; bot: string; prompt: string } | { type: "usage" };
export type ScheduleRow = {
  id: string; name: string; kind: "cron" | "once"; spec: string; action_json: string; channel_id: string; misfire: "skip" | "run_once";
  state: "active" | "paused" | "canceled" | "finished"; next_run_at: number | null; last_run_at: number | null; created_by: string;
};
export const SCHEDULE_ID = /^S-[a-f0-9]{6}$/;
const MAX_ACTIVE = 200;

export function checkAction(config: OrchConfig, raw: unknown): Action {
  const a = raw as Record<string, unknown> | null;
  const text = (v: unknown) => (typeof v === "string" && v.trim().length > 0 && v.length <= config.maxItemChars ? v.trim() : null);
  if (a?.type === "usage") return { type: "usage" };
  if (a?.type === "notify" && text(a.text)) return { type: "notify", text: text(a.text)! };
  if (a?.type === "ask" && typeof a.bot === "string" && text(a.prompt)) {
    if (!config.bots.has(a.bot)) throw new Error("unknown_bot");
    return { type: "ask", bot: a.bot, prompt: text(a.prompt)! };
  }
  throw new Error("invalid_action");
}

/** Call inside a transaction. */
export function createSchedule(db: LocalDb, config: OrchConfig, input: { name: string; spec: string; action: unknown; misfire?: unknown; channelId: string; actor: string }, now: number): ScheduleRow {
  const action = checkAction(config, input.action);
  if (!config.slack.allowedChannels.has(input.channelId)) throw new Error("channel_not_allowed");
  const misfire = input.misfire === "run_once" ? "run_once" : "skip";
  const at = parseKstDateTime(input.spec);
  const kind = at === null ? "cron" : "once";
  const spec = input.spec.trim().replace(/\s+/g, " ");
  const next = at ?? nextCron(parseCron(spec), now);
  if (next === null) throw new Error("never_runs");
  if (next <= now) throw new Error("in_the_past");
  if ((db.get<{ n: number }>(`SELECT COUNT(*) AS n FROM schedules WHERE state IN ('active', 'paused')`)?.n ?? 0) >= MAX_ACTIVE) throw new Error("too_many_schedules");
  const id = `S-${randomBytes(3).toString("hex")}`;
  db.run(`INSERT INTO schedules (id, name, kind, spec, action_json, channel_id, misfire, state, next_run_at, created_by, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
    [id, input.name.trim().slice(0, 80) || id, kind, spec, JSON.stringify(action), input.channelId, misfire, next, input.actor, now, now]);
  audit(db, input.actor, "schedule_create", id, { spec, type: action.type, misfire }, now);
  return getSchedule(db, id)!;
}

export function getSchedule(db: LocalDb, id: string): ScheduleRow | null {
  return SCHEDULE_ID.test(id) ? db.get<ScheduleRow>(`SELECT * FROM schedules WHERE id = ?`, [id]) : null;
}

export function listSchedules(db: LocalDb): ScheduleRow[] {
  return db.all<ScheduleRow>(`SELECT * FROM schedules WHERE state IN ('active', 'paused') ORDER BY next_run_at LIMIT 200`);
}

export const SCHEDULE_ACTIONS: readonly string[] = ["pause", "resume", "cancel", "run"];

/** Call inside a transaction. Returns false when the action does not apply. */
export function scheduleAction(db: LocalDb, config: OrchConfig, usageText: () => string, id: string, action: string, actor: string, now: number): boolean {
  const s = getSchedule(db, id);
  if (!s) throw new Error("not_found");
  let ok = false;
  const live = s.state === "active" || s.state === "paused";
  if (action === "pause" && s.state === "active") ok = db.run(`UPDATE schedules SET state = 'paused', updated_at = ? WHERE id = ?`, [now, id]).changes === 1;
  else if (action === "resume" && s.state === "paused") {
    // Occurrences missed while paused were skipped on purpose.
    const next = s.kind === "cron" ? nextCron(parseCron(s.spec), now) : s.next_run_at;
    if (next === null || next <= now) throw new Error("in_the_past");
    ok = db.run(`UPDATE schedules SET state = 'active', next_run_at = ?, updated_at = ? WHERE id = ?`, [next, now, id]).changes === 1;
  } else if (action === "cancel" && live) ok = db.run(`UPDATE schedules SET state = 'canceled', next_run_at = NULL, updated_at = ? WHERE id = ?`, [now, id]).changes === 1;
  else if (action === "run" && s.state !== "canceled") {
    // Extra run now; the regular times do not move.
    fire(db, config, usageText, s, now, now);
    ok = true;
  }
  if (ok) audit(db, actor, `schedule_${action}`, id, null, now);
  return ok;
}

function fire(db: LocalDb, config: OrchConfig, usageText: () => string, s: ScheduleRow, scheduledAt: number, now: number): void {
  const claimed = db.run(`INSERT INTO schedule_runs (schedule_id, scheduled_at, outcome, created_at) VALUES (?, ?, 'fired', ?) ON CONFLICT DO NOTHING`, [s.id, scheduledAt, now]);
  if (claimed.changes !== 1) return;
  db.run(`UPDATE schedules SET last_run_at = ? WHERE id = ?`, [now, s.id]);
  const action = JSON.parse(s.action_json) as Action;
  if (action.type === "ask") {
    if (!config.bots.has(action.bot)) {
      db.run(`UPDATE schedule_runs SET outcome = 'failed' WHERE schedule_id = ? AND scheduled_at = ?`, [s.id, scheduledAt]);
      alert(db, config.alertChannelId, `sched-bot:${s.id}:${scheduledAt}`, "error", `예약 ${s.id} ${s.name}: ${action.bot} 봇이 설정에 없어 실행하지 못했습니다.`, now);
      return;
    }
    const taskId = createTask(db, config, { title: s.name, bot: action.bot, instruction: "", items: [action.prompt], channelId: s.channel_id, source: `schedule:${s.id}`, requestedBy: s.created_by }, now);
    db.run(`UPDATE schedule_runs SET task_id = ? WHERE schedule_id = ? AND scheduled_at = ?`, [taskId, s.id, scheduledAt]);
    return;
  }
  const text = `[Alice 예약] ${s.name}\n${action.type === "notify" ? action.text : usageText()}`;
  enqueue(db, { key: `sched:${s.id}:${scheduledAt}`, kind: "notice", channelId: s.channel_id, text }, now);
}

export function tickSchedules(db: LocalDb, config: OrchConfig, usageText: () => string, now: number): void {
  const due = db.all<ScheduleRow>(`SELECT * FROM schedules WHERE state = 'active' AND next_run_at <= ? ORDER BY next_run_at LIMIT 50`, [now]);
  for (const s of due) {
    try {
      db.transaction(() => {
        const first = s.next_run_at!;
        // After downtime only the latest missed occurrence matters.
        let latest = first;
        let missed = 0;
        const cron = s.kind === "cron" ? parseCron(s.spec) : null;
        let next = cron ? nextCron(cron, first) : null;
        while (cron && next !== null && next <= now && missed < 10_000) {
          latest = next;
          missed += 1;
          next = nextCron(cron, next);
        }
        if (cron && next !== null && next <= now) next = nextCron(cron, now);
        const late = now - latest > config.misfireGraceMs;
        const run = !late || s.misfire === "run_once";
        if (run) fire(db, config, usageText, s, latest, now);
        else db.run(`INSERT INTO schedule_runs (schedule_id, scheduled_at, outcome, created_at) VALUES (?, ?, 'skipped', ?) ON CONFLICT DO NOTHING`, [s.id, latest, now]);
        if (late || missed > 0) {
          const n = missed + 1;
          alert(db, config.alertChannelId, `misfire:${s.id}:${latest}`, "warn", `예약 ${s.id} ${s.name}: ${formatKst(first)}부터 ${n}회를 제때 실행하지 못했습니다. ${run ? "마지막 한 번만 실행합니다." : `건너뛰었습니다. 지금 실행: !schedule run ${s.id}`}`, now);
        }
        db.run(`UPDATE schedules SET next_run_at = ?, state = ?, updated_at = ? WHERE id = ?`, [next, next === null ? "finished" : "active", now, s.id]);
      });
    } catch {
      // Left active it would fail on every pass and hold up everything behind it.
      db.transaction(() => {
        db.run(`UPDATE schedules SET state = 'paused', updated_at = ? WHERE id = ?`, [now, s.id]);
        alert(db, config.alertChannelId, `sched-error:${s.id}:${s.next_run_at}`, "error", `예약 ${s.id} ${s.name}을(를) 실행하지 못해 일시정지했습니다. 취소하고 다시 만들어 주세요.`, now);
      });
    }
  }
}
