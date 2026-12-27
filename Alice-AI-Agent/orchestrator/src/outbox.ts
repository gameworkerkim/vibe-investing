// Every Slack message leaves through this table: written in the same transaction
// as the change it reports, then delivered. When Slack may or may not have posted
// a message (timeout, crash), alerts, declarations and results are sent again: a
// duplicate is harmless, a lost budget alert is not. Replies and scheduled notices
// are not repeated.
import type { LocalDb, SqlValue } from "../../bot/src/db.ts";
import { logEvent, redact } from "../../bot/src/log.ts";
import type { SlackPostResult } from "../../bot/src/slack-post.ts";

export type Sender = (message: { channelId: string; threadTs: string | null; text: string }) => Promise<SlackPostResult>;
export type OutboxRow = { id: number; dedupe_key: string; kind: string; channel_id: string; thread_ts: string | null; text: string; state: string; attempts: number; sent_ts: string | null };

// 2s, 4s, … capped at 10 minutes: rides out roughly an hour without network.
const MAX_ATTEMPTS = 15;
const MAX_WAIT_MS = 600_000;
const REPEATABLE = new Set(["alert", "declaration", "result"]);

export function enqueue(db: LocalDb, m: { key: string; kind: string; channelId: string; threadTs?: string | null; text: string }, now: number): number | null {
  const r = db.run(`INSERT INTO outbox (dedupe_key, kind, channel_id, thread_ts, text, next_at, created_at) VALUES (?, ?, ?, ?, ?, ?, ?) ON CONFLICT(dedupe_key) DO NOTHING`, [m.key, m.kind, m.channelId, m.threadTs ?? null, redact(m.text), now, now]);
  return r.changes === 1 ? Number(r.lastInsertRowid) : null;
}

/** Records an alert once per key and queues it for the alert channel. */
export function alert(db: LocalDb, channelId: string, key: string, severity: "info" | "warn" | "error", text: string, now: number): boolean {
  const r = db.run(`INSERT INTO alerts (key, severity, text, created_at) VALUES (?, ?, ?, ?) ON CONFLICT(key) DO NOTHING`, [key, severity, redact(text), now]);
  if (r.changes !== 1) return false;
  const label = { info: "알림", warn: "주의", error: "문제" }[severity];
  enqueue(db, { key: `alert:${key}`, kind: "alert", channelId, text: `[Alice ${label}] ${text}` }, now);
  return true;
}

export function audit(db: LocalDb, actor: string, action: string, target: string, detail: unknown, now: number): void {
  db.run(`INSERT INTO audit_log (actor, action, target, detail, created_at) VALUES (?, ?, ?, ?, ?)`, [actor, action, target, redact(JSON.stringify(detail ?? null)).slice(0, 2000), now]);
}

/** After a crash we cannot know whether a message in flight was posted. */
export function recoverOutbox(db: LocalDb): number {
  return db.run(`UPDATE outbox SET state = CASE WHEN kind IN ('alert', 'declaration', 'result') THEN 'queued' ELSE 'unknown' END WHERE state = 'sending'`).changes;
}

export async function deliver(db: LocalDb, send: Sender, clock: () => number): Promise<void> {
  const rows = db.all<OutboxRow>(`SELECT * FROM outbox WHERE state = 'queued' AND next_at <= ? ORDER BY id LIMIT 10`, [clock()]);
  for (const row of rows) {
    db.run(`UPDATE outbox SET state = 'sending', attempts = attempts + 1 WHERE id = ?`, [row.id]);
    let result: SlackPostResult;
    try {
      result = await send({ channelId: row.channel_id, threadTs: row.thread_ts, text: row.text });
    } catch {
      result = { kind: "unknown" };
    }
    const set = (sql: string, params: SqlValue[]) => db.run(`UPDATE outbox SET ${sql} WHERE id = ?`, [...params, row.id]);
    if (result.kind === "sent") set(`state = 'sent', sent_ts = ?`, [result.ts]);
    else {
      const unknown = result.kind === "unknown";
      const errorClass = result.kind === "rejected" ? result.errorClass : "unknown";
      const again = unknown ? REPEATABLE.has(row.kind) : errorClass === "rate_limit" || errorClass === "transient";
      const retry = again && row.attempts + 1 < MAX_ATTEMPTS;
      const wait = Math.max((result.kind === "rejected" ? result.retryAfterSec ?? 0 : 0) * 1000, Math.min(MAX_WAIT_MS, 2000 * 2 ** row.attempts));
      if (retry) set(`state = 'queued', next_at = ?`, [clock() + wait]);
      else set(`state = ?`, [unknown ? "unknown" : "failed"]);
      logEvent("outbox_not_sent", { status: `${row.kind}:${retry ? "retry" : "gave_up"}`, errorClass });
      // Slack is unreachable or throttling: the rest would only wait in line.
      if (unknown || errorClass === "rate_limit") return;
    }
  }
}
