// Batches. One task = one bot + a shared instruction + 1..N items, run one item
// at a time per bot. Nothing is sent to a bot until the start declaration naming
// that bot and model has been posted to Slack.
import { randomBytes } from "node:crypto";
import type { LocalDb } from "../../bot/src/db.ts";
import { logEvent } from "../../bot/src/log.ts";
import { kstDate } from "../../bot/src/text.ts";
import type { BotClient, BotStatus, RunReply } from "./bots.ts";
import type { OrchConfig } from "./config.ts";
import { alert, audit, enqueue } from "./outbox.ts";
import { nextKstMidnight } from "./time.ts";

export type TaskRow = {
  id: string; title: string; bot: string; instruction: string; state: string; note: string; wait_until: number;
  channel_id: string; thread_ts: string | null; source: string; requested_by: string; created_at: number; finished_at: number | null;
};
type ItemRow = { task_id: string; seq: number; input: string; state: string; attempt: number; run_id: string | null };

export const TASK_ID = /^B-\d{8}-[a-f0-9]{6}$/;
const OPEN = `('declaring', 'running', 'paused', 'waiting')`;

export type NewTask = { title: string; bot: string; instruction: string; items: string[]; channelId: string; threadTs?: string | null; source: string; requestedBy: string };

/** Call inside a transaction. */
export function createTask(db: LocalDb, config: OrchConfig, t: NewTask, now: number): string {
  if (!config.bots.has(t.bot)) throw new Error("unknown_bot");
  const items = t.items.map((i) => i.trim()).filter(Boolean);
  if (items.length < 1) throw new Error("no_items");
  if (items.length > config.maxItems) throw new Error("too_many_items");
  if (items.some((i) => i.length + t.instruction.length > config.maxItemChars)) throw new Error("item_too_long");
  const id = `B-${kstDate(now).replace(/-/g, "")}-${randomBytes(3).toString("hex")}`;
  db.run(`INSERT INTO tasks (id, title, bot, instruction, state, channel_id, thread_ts, source, requested_by, created_at) VALUES (?, ?, ?, ?, 'declaring', ?, ?, ?, ?, ?)`,
    [id, t.title.trim().slice(0, 120) || "제목 없음", t.bot, t.instruction.trim(), t.channelId, t.threadTs ?? null, t.source, t.requestedBy, now]);
  items.forEach((input, i) => db.run(`INSERT INTO task_items (task_id, seq, input, updated_at) VALUES (?, ?, ?, ?)`, [id, i + 1, input, now]));
  audit(db, t.requestedBy, "task_create", id, { bot: t.bot, items: items.length, source: t.source }, now);
  return id;
}

export function getTask(db: LocalDb, id: string): TaskRow | null {
  return TASK_ID.test(id) ? db.get<TaskRow>(`SELECT * FROM tasks WHERE id = ?`, [id]) : null;
}

export function counts(db: LocalDb, id: string): { total: number; done: number; failed: number; open: number } {
  const rows = db.all<{ state: string; n: number }>(`SELECT state, COUNT(*) AS n FROM task_items WHERE task_id = ? GROUP BY state`, [id]);
  const n = (s: string) => rows.find((r) => r.state === s)?.n ?? 0;
  return { total: rows.reduce((sum, r) => sum + r.n, 0), done: n("done"), failed: n("failed"), open: n("queued") + n("dispatched") };
}

export type TaskAction = "pause" | "resume" | "cancel" | "retry";
export const TASK_ACTIONS: readonly string[] = ["pause", "resume", "cancel", "retry"];

/** Call inside a transaction. Returns false when the action does not apply. */
export function taskAction(db: LocalDb, id: string, action: TaskAction, actor: string, now: number): boolean {
  const task = getTask(db, id);
  if (!task) throw new Error("not_found");
  const open = ["declaring", "running", "paused", "waiting"].includes(task.state);
  let ok = false;
  if (action === "pause" && open && task.state !== "paused") {
    db.run(`UPDATE tasks SET state = 'paused', note = '' WHERE id = ?`, [id]);
    ok = true;
  } else if (action === "resume" && (task.state === "paused" || task.state === "waiting")) {
    // Back through the declaration check; an unchanged, posted one is reused.
    db.run(`UPDATE tasks SET state = 'declaring', note = '', wait_until = 0 WHERE id = ?`, [id]);
    ok = true;
  } else if (action === "cancel" && (open || task.state === "undeclared")) {
    // An item already sent to a bot cannot be recalled; its result is still collected.
    db.run(`UPDATE task_items SET state = 'canceled', updated_at = ? WHERE task_id = ? AND state = 'queued'`, [now, id]);
    db.run(`UPDATE tasks SET state = 'canceled', note = '', finished_at = ? WHERE id = ?`, [now, id]);
    ok = true;
  } else if (action === "retry") {
    if (task.state === "undeclared") {
      // The last declaration did not verifiably reach Slack: post a new one.
      db.run(`UPDATE tasks SET state = 'declaring', note = 'redeclare' WHERE id = ?`, [id]);
      ok = true;
    } else if (["failed", "partial"].includes(task.state)) {
      db.run(`UPDATE task_items SET state = 'queued', attempt = attempt + 1, run_id = NULL, error_class = NULL, updated_at = ? WHERE task_id = ? AND state = 'failed'`, [now, id]);
      db.run(`UPDATE tasks SET state = 'declaring', note = '', finished_at = NULL WHERE id = ?`, [id]);
      ok = true;
    }
  }
  if (ok) audit(db, actor, `task_${action}`, id, null, now);
  return ok;
}

export function releaseBudgetWaits(db: LocalDb): void {
  db.run(`UPDATE tasks SET wait_until = 0 WHERE state = 'waiting'`);
}

type Assignment = { version: number; declared_model: string; outbox_id: number; slack_ts: string | null };

function latestAssignment(db: LocalDb, id: string): Assignment | null {
  return db.get<Assignment>(`SELECT version, declared_model, outbox_id, slack_ts FROM assignments WHERE task_id = ? ORDER BY version DESC LIMIT 1`, [id]);
}

function declare(db: LocalDb, task: TaskRow, s: BotStatus, previous: Assignment | null, now: number): void {
  const c = counts(db, task.id);
  const version = (previous?.version ?? 0) + 1;
  const changed = previous !== null && previous.declared_model !== s.model;
  const left = s.limits.effectiveUsd === null ? "미확인" : `$${Math.max(0, s.limits.effectiveUsd - s.usage.spentUsd).toFixed(2)}, ${Math.max(0, s.limits.calls - s.usage.calls)}회`;
  const text = [
    `[Alice] ${changed ? "담당 변경" : "착수 선언"} ${task.id} ${task.title}`,
    `담당: ${task.bot} / ${s.model}${s.mock ? " (모의 응답)" : ""}${changed ? ` (이전 ${previous!.declared_model})` : ""}`,
    `이유: ${task.source === "nl" ? "관리자 모델이 요청을 읽고 고른 봇" : task.source.startsWith("schedule:") ? "예약에서 지정한 봇" : "요청에서 지정한 봇"}`,
    `작업: 남은 ${c.open}건 / 전체 ${c.total}건. 한 건씩 순서대로 처리`,
    `대체: 없음. 실패한 항목은 다른 모델로 바꾸지 않고 보고`,
    `검수: 자동 검수 없음. 결과는 초안으로 취급`,
    `오늘 남은 한도: ${left}`,
    `지금 시작합니다. 중지: !stop ${task.id}`,
  ].join("\n");
  const outboxId = enqueue(db, { key: `declare:${task.id}:${version}`, kind: "declaration", channelId: task.channel_id, threadTs: task.thread_ts, text }, now)!;
  db.run(`INSERT INTO assignments (task_id, version, declared_provider, declared_model, reason, outbox_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)`, [task.id, version, s.provider, s.model, task.source, outboxId, now]);
}

export class TaskRunner {
  private readonly db: LocalDb;
  private readonly config: OrchConfig;
  private readonly client: BotClient;
  private readonly statusOf: (alias: string) => BotStatus | null;
  constructor(db: LocalDb, config: OrchConfig, client: BotClient, statusOf: (alias: string) => BotStatus | null) {
    this.db = db;
    this.config = config;
    this.client = client;
    this.statusOf = statusOf;
  }

  /** Moves tasks through the declaration gate. */
  gate(now: number): void {
    const { db } = this;
    db.run(`UPDATE tasks SET state = 'declaring', note = '' WHERE state = 'waiting' AND wait_until <= ?`, [now]);
    for (const task of db.all<TaskRow>(`SELECT * FROM tasks WHERE state IN ('declaring', 'running')`)) {
      const s = this.statusOf(task.bot);
      if (!s) continue;
      db.transaction(() => {
        const a = latestAssignment(db, task.id);
        if (!a || a.declared_model !== s.model || task.note === "redeclare") {
          declare(db, task, s, a, now);
          db.run(`UPDATE tasks SET state = 'declaring', note = '' WHERE id = ?`, [task.id]);
          return;
        }
        if (task.state === "running") return;
        if (a.slack_ts) {
          db.run(`UPDATE tasks SET state = 'running' WHERE id = ?`, [task.id]);
          return;
        }
        const out = db.get<{ state: string; sent_ts: string | null }>(`SELECT state, sent_ts FROM outbox WHERE id = ?`, [a.outbox_id]);
        if (out?.state === "sent" && out.sent_ts) {
          db.run(`UPDATE assignments SET slack_ts = ? WHERE task_id = ? AND version = ?`, [out.sent_ts, task.id, a.version]);
          db.run(`UPDATE tasks SET state = 'running', thread_ts = COALESCE(thread_ts, ?) WHERE id = ?`, [out.sent_ts, task.id]);
        } else if (out?.state === "failed" || out?.state === "unknown") {
          db.run(`UPDATE tasks SET state = 'undeclared', note = ? WHERE id = ?`, [out.state === "unknown" ? "착수 선언이 게시됐는지 확인할 수 없음" : "착수 선언 게시 실패", task.id]);
          alert(db, this.config.alertChannelId, `undeclared:${task.id}:${a.version}`, "error", `${task.id} 착수 선언을 게시하지 못해 시작하지 않았습니다. 다시 하려면 !batch retry ${task.id}`, now);
        }
      });
    }
  }

  /** One step per bot: collect the item in flight, or send the next one. */
  async step(paused: boolean, clock: () => number): Promise<void> {
    await Promise.all([...this.config.bots.keys()].map((alias) => this.stepBot(alias, paused, clock)));
  }

  private prompt(item: ItemRow): string {
    const instruction = this.db.get<{ instruction: string }>(`SELECT instruction FROM tasks WHERE id = ?`, [item.task_id])!.instruction;
    return instruction ? `${instruction}\n\n[항목]\n${item.input}` : item.input;
  }

  private async stepBot(alias: string, paused: boolean, clock: () => number): Promise<void> {
    const { db } = this;
    const flying = db.get<ItemRow>(`SELECT i.* FROM task_items i JOIN tasks t ON t.id = i.task_id WHERE t.bot = ? AND i.state = 'dispatched' LIMIT 1`, [alias]);
    if (flying) {
      let reply = await this.client.getRun(alias, flying.run_id!);
      // The bot never got it (or lost its volume). Same id, so it cannot run twice.
      // A paused or canceled task must not start it now.
      if (reply.kind === "missing") {
        const state = db.get<{ state: string }>(`SELECT state FROM tasks WHERE id = ?`, [flying.task_id])!.state;
        if (paused || state !== "running") {
          db.run(`UPDATE task_items SET state = ?, run_id = NULL, updated_at = ? WHERE task_id = ? AND seq = ?`, [state === "canceled" ? "canceled" : "queued", clock(), flying.task_id, flying.seq]);
          return;
        }
        reply = await this.client.startRun(alias, flying.run_id!, this.prompt(flying));
      }
      this.settle(flying, reply, clock());
      return;
    }
    const s = this.statusOf(alias);
    if (paused || !s || !s.enabled) return;
    const next = db.transaction(() => {
      const item = db.get<ItemRow>(
        `SELECT i.* FROM task_items i JOIN tasks t ON t.id = i.task_id
         WHERE t.bot = ? AND t.state = 'running' AND i.state = 'queued'
           AND EXISTS (SELECT 1 FROM assignments a WHERE a.task_id = t.id AND a.slack_ts IS NOT NULL AND a.declared_model = ?
                       AND a.version = (SELECT MAX(version) FROM assignments WHERE task_id = t.id))
         ORDER BY t.created_at, t.id, i.seq LIMIT 1`, [alias, s.model]);
      if (!item) return null;
      const runId = `${item.task_id}-${item.seq}-${item.attempt}`;
      // Committed before the request leaves: a crash here is resolved by getRun.
      db.run(`UPDATE task_items SET state = 'dispatched', run_id = ?, updated_at = ? WHERE task_id = ? AND seq = ?`, [runId, clock(), item.task_id, item.seq]);
      return { ...item, run_id: runId };
    });
    if (!next) return;
    this.settle(next, await this.client.startRun(alias, next.run_id!, this.prompt(next)), clock());
  }

  private settle(item: ItemRow, reply: RunReply, now: number): void {
    if (reply.kind === "running" || reply.kind === "unreachable" || reply.kind === "missing") return;
    const { db } = this;
    db.transaction(() => {
      const task = db.get<TaskRow>(`SELECT * FROM tasks WHERE id = ?`, [item.task_id])!;
      const set = (state: string, extra: { result?: string; error?: string; model?: string } = {}) =>
        db.run(`UPDATE task_items SET state = ?, result = ?, error_class = ?, model = ?, updated_at = ? WHERE task_id = ? AND seq = ?`, [state, extra.result ?? null, extra.error ?? null, extra.model ?? null, now, item.task_id, item.seq]);
      const requeue = (note: string, until: number) => {
        // A new attempt needs a new run id: the old one is answered for good.
        const canceled = task.state === "canceled";
        db.run(`UPDATE task_items SET state = ?, attempt = attempt + 1, run_id = NULL, updated_at = ? WHERE task_id = ? AND seq = ?`, [canceled ? "canceled" : "queued", now, item.task_id, item.seq]);
        db.run(`UPDATE tasks SET state = 'waiting', note = ?, wait_until = ? WHERE id = ? AND state = 'running'`, [note, until, item.task_id]);
      };
      if (reply.kind === "done") set("done", { result: reply.text, model: reply.model });
      else if (reply.kind === "stopped" || (reply.kind === "failed" && reply.errorClass === "disabled")) requeue("봇이 멈춰 있어 대기", now + 60_000);
      else if (reply.kind === "failed" && reply.errorClass === "budget") requeue("오늘 한도에 걸려 대기", nextKstMidnight(now) + 60_000);
      else set("failed", { error: reply.kind === "failed" ? reply.errorClass : reply.error });
      this.finish(item.task_id, now);
    });
  }

  private finish(id: string, now: number): void {
    const { db } = this;
    const task = db.get<TaskRow>(`SELECT * FROM tasks WHERE id = ?`, [id])!;
    const c = counts(db, id);
    if (!["running", "paused", "waiting", "declaring"].includes(task.state) || c.open > 0) return;
    const state = c.failed === 0 ? "done" : c.done === 0 ? "failed" : "partial";
    db.run(`UPDATE tasks SET state = ?, note = '', finished_at = ? WHERE id = ?`, [state, now, id]);
    const models = db.all<{ model: string }>(`SELECT DISTINCT model FROM task_items WHERE task_id = ? AND model IS NOT NULL`, [id]).map((r) => r.model).join(", ") || "없음";
    const head = `${id} ${task.title}: ${{ done: "완료", failed: "실패", partial: "일부 실패" }[state]}. 성공 ${c.done} / 실패 ${c.failed} / 전체 ${c.total}`;
    const single = c.total === 1 ? db.get<{ result: string | null; error_class: string | null }>(`SELECT result, error_class FROM task_items WHERE task_id = ?`, [id]) : null;
    const attempts = db.get<{ n: number }>(`SELECT SUM(attempt) AS n FROM task_items WHERE task_id = ?`, [id])!.n;
    const body = single?.result ?? (c.failed ? `실패 항목 다시 실행: !batch retry ${id}` : "항목별 결과는 대시보드(127.0.0.1:8816)에서 볼 수 있습니다.");
    // Keyed by attempts so a retried batch reports again.
    enqueue(db, { key: `result:${id}:${attempts}`, kind: "result", channelId: task.channel_id, threadTs: task.thread_ts, text: `[Alice] ${head}\n봇이 보고한 모델: ${models}\n${body}` }, now);
    if (state !== "done") alert(db, this.config.alertChannelId, `task:${id}:${attempts}`, "error", head, now);
    logEvent("task_finished", { status: `${id}:${state}` });
  }
}

export function listTasks(db: LocalDb, limit = 30): Array<TaskRow & ReturnType<typeof counts>> {
  return db.all<TaskRow>(`SELECT * FROM tasks ORDER BY (state IN ${OPEN}) DESC, created_at DESC LIMIT ?`, [limit]).map((t) => ({ ...t, ...counts(db, t.id) }));
}
