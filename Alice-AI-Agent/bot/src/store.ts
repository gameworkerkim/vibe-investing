import type { LocalDb } from "./db.ts";
import type { JobStatus, QueueJob, Turn } from "./types.ts";

export type JobRow = {
  team_id: string;
  event_id: string;
  channel_id: string;
  user_id: string;
  root_ts: string;
  event_ts: string;
  question: string;
  status: JobStatus;
  lock_until: number;
  generated_text: string | null;
  slack_reply_ts: string | null;
  error_class: string | null;
  reserved_usd: number | null;
  reserved_tokens: number | null;
  usage_date_kst: string | null;
};

export function getSetting(db: LocalDb, key: string): string | null {
  return db.get<{ value: string }>(`SELECT value FROM settings WHERE key = ?`, [key])?.value ?? null;
}

export function setSetting(db: LocalDb, key: string, value: string): void {
  db.run(
    `INSERT INTO settings (key, value) VALUES (?, ?)
     ON CONFLICT(key) DO UPDATE SET value = excluded.value`,
    [key, value],
  );
}

export function recordReceivedJob(
  db: LocalDb,
  job: QueueJob,
  nowMs: number,
  dedupTtlMs: number,
): boolean {
  return db.transaction(() => {
    const insert = db.run(
      `INSERT INTO jobs (
          team_id, event_id, channel_id, user_id, root_ts, event_ts, question,
          status, lock_until, created_at, updated_at, expires_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, 'queued', 0, ?, ?, ?)
        ON CONFLICT(team_id, event_id) DO NOTHING`,
      [
        job.teamId,
        job.eventId,
        job.channelId,
        job.userId,
        job.rootTs,
        job.eventTs,
        job.question,
        nowMs,
        nowMs,
        nowMs + dedupTtlMs,
      ],
    );
    const existing = getJob(db, job.teamId, job.eventId);
    if (
      existing &&
      (existing.status === "sent" ||
        existing.status === "failed" ||
        existing.status === "unknown" ||
        existing.status === "skipped")
    ) {
      return false;
    }
    db.run(
      `INSERT INTO queue_jobs (team_id, event_id, available_at, attempts, leased_until)
       VALUES (?, ?, ?, 0, 0)
       ON CONFLICT(team_id, event_id) DO NOTHING`,
      [job.teamId, job.eventId, nowMs],
    );
    return insert.changes === 1;
  });
}

export function claimJob(
  db: LocalDb,
  job: QueueJob,
  nowMs: number,
  lockTtlMs: number,
  dedupTtlMs: number,
): { state: "claimed" | "busy" | "done"; lockUntil: number } {
  return db.transaction(() => claimJobUnlocked(db, job, nowMs, lockTtlMs, dedupTtlMs));
}

function claimJobUnlocked(
  db: LocalDb,
  job: QueueJob,
  nowMs: number,
  lockTtlMs: number,
  dedupTtlMs: number,
): { state: "claimed" | "busy" | "done"; lockUntil: number } {
  const insert = db.run(
    `INSERT INTO jobs (
        team_id, event_id, channel_id, user_id, root_ts, event_ts, question,
        status, lock_until, created_at, updated_at, expires_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, 'processing', ?, ?, ?, ?)
      ON CONFLICT(team_id, event_id) DO NOTHING`,
    [
      job.teamId,
      job.eventId,
      job.channelId,
      job.userId,
      job.rootTs,
      job.eventTs,
      job.question,
      nowMs + lockTtlMs,
      nowMs,
      nowMs,
      nowMs + dedupTtlMs,
    ],
  );

  const claimedLockUntil = nowMs + lockTtlMs;
  if (insert.changes === 1) return { state: "claimed", lockUntil: claimedLockUntil };

  const existing = getJob(db, job.teamId, job.eventId);
  if (!existing) return { state: "busy", lockUntil: 0 };
  if (
    existing.status === "sent" ||
    existing.status === "failed" ||
    existing.status === "unknown" ||
    existing.status === "skipped"
  ) {
    return { state: "done", lockUntil: 0 };
  }
  if (existing.status === "posting") {
    if (existing.lock_until >= nowMs) return { state: "busy", lockUntil: 0 };
    markUnknown(db, job.teamId, job.eventId, nowMs);
    return { state: "done", lockUntil: 0 };
  }

  if (existing.status === "queued") {
    const takeQueued = db.run(
      `UPDATE jobs
       SET status = 'processing',
           lock_until = ?,
           updated_at = ?
       WHERE team_id = ? AND event_id = ? AND status = 'queued'`,
      [claimedLockUntil, nowMs, job.teamId, job.eventId],
    );
    return takeQueued.changes === 1
      ? { state: "claimed", lockUntil: claimedLockUntil }
      : { state: "busy", lockUntil: 0 };
  }

  const reclaim = db.run(
    `UPDATE jobs
     SET status = CASE WHEN generated_text IS NULL THEN 'processing' ELSE status END,
         lock_until = ?,
         updated_at = ?
     WHERE team_id = ? AND event_id = ?
       AND (
         status = 'retryable'
         OR ((status = 'processing' OR status = 'generated') AND lock_until < ?)
       )`,
    [claimedLockUntil, nowMs, job.teamId, job.eventId, nowMs],
  );

  return reclaim.changes === 1
    ? { state: "claimed", lockUntil: claimedLockUntil }
    : { state: "busy", lockUntil: 0 };
}

export function getJob(db: LocalDb, teamId: string, eventId: string): JobRow | null {
  return db.get<JobRow>(`SELECT * FROM jobs WHERE team_id = ? AND event_id = ?`, [teamId, eventId]);
}

export function hasEarlierOpenJob(db: LocalDb, job: QueueJob): boolean {
  const row = db.get<{ event_id: string }>(
    `SELECT event_id FROM jobs
     WHERE team_id = ? AND channel_id = ? AND root_ts = ?
       AND event_ts < ?
       AND status NOT IN ('sent', 'failed', 'unknown', 'skipped')
     LIMIT 1`,
    [job.teamId, job.channelId, job.rootTs, job.eventTs],
  );
  return Boolean(row);
}

export function acquireThreadLock(
  db: LocalDb,
  job: QueueJob,
  nowMs: number,
  lockTtlMs: number,
): boolean {
  const result = db.run(
    `INSERT INTO thread_locks (team_id, channel_id, root_ts, event_id, lock_until)
     VALUES (?, ?, ?, ?, ?)
     ON CONFLICT(team_id, channel_id, root_ts) DO UPDATE SET
       event_id = excluded.event_id,
       lock_until = excluded.lock_until
     WHERE thread_locks.lock_until < ? OR thread_locks.event_id = excluded.event_id`,
    [job.teamId, job.channelId, job.rootTs, job.eventId, nowMs + lockTtlMs, nowMs],
  );
  return result.changes === 1;
}

export function releaseThreadLock(db: LocalDb, job: QueueJob, ownerLockUntil?: number): void {
  if (ownerLockUntil === undefined) {
    db.run(
      `DELETE FROM thread_locks
       WHERE team_id = ? AND channel_id = ? AND root_ts = ? AND event_id = ?`,
      [job.teamId, job.channelId, job.rootTs, job.eventId],
    );
    return;
  }

  db.run(
    `DELETE FROM thread_locks
     WHERE team_id = ? AND channel_id = ? AND root_ts = ? AND event_id = ?
       AND EXISTS (
         SELECT 1 FROM jobs
         WHERE team_id = ? AND event_id = ? AND lock_until = ?
       )`,
    [job.teamId, job.channelId, job.rootTs, job.eventId, job.teamId, job.eventId, ownerLockUntil],
  );
}

export function setJobStatus(
  db: LocalDb,
  teamId: string,
  eventId: string,
  status: JobStatus,
  nowMs: number,
  extra: {
    generatedText?: string;
    slackReplyTs?: string;
    errorClass?: string;
    inputTokens?: number;
    outputTokens?: number;
    lockUntil?: number;
  } = {},
  ownerLockUntil?: number,
): boolean {
  const result = db.run(
    `UPDATE jobs SET
       status = ?,
       updated_at = ?,
       generated_text = COALESCE(?, generated_text),
       slack_reply_ts = COALESCE(?, slack_reply_ts),
       error_class = COALESCE(?, error_class),
       input_tokens = COALESCE(?, input_tokens),
       output_tokens = COALESCE(?, output_tokens),
       lock_until = COALESCE(?, lock_until)
     WHERE team_id = ? AND event_id = ?
       AND (? IS NULL OR lock_until = ?)`,
    [
      status,
      nowMs,
      extra.generatedText ?? null,
      extra.slackReplyTs ?? null,
      extra.errorClass ?? null,
      extra.inputTokens ?? null,
      extra.outputTokens ?? null,
      extra.lockUntil ?? null,
      teamId,
      eventId,
      ownerLockUntil ?? null,
      ownerLockUntil ?? null,
    ],
  );
  return result.changes === 1;
}

export function markUnknown(db: LocalDb, teamId: string, eventId: string, nowMs: number): void {
  setJobStatus(db, teamId, eventId, "unknown", nowMs, { errorClass: "unknown" });
}

export function saveTurn(
  db: LocalDb,
  job: QueueJob,
  assistantText: string,
  nowMs: number,
  ttlMs: number,
): void {
  db.run(
    `INSERT INTO turns (
       team_id, channel_id, root_ts, user_id, event_id, user_text, assistant_text, created_at, expires_at
     ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      job.teamId,
      job.channelId,
      job.rootTs,
      job.userId,
      job.eventId,
      job.question,
      assistantText,
      nowMs,
      nowMs + ttlMs,
    ],
  );
}

export function loadRecentTurns(db: LocalDb, job: QueueJob, nowMs: number, limit: number): Turn[] {
  const rows = db.all<{ user_text: string; assistant_text: string }>(
    `SELECT user_text, assistant_text FROM turns
     WHERE team_id = ? AND channel_id = ? AND root_ts = ? AND user_id = ?
       AND expires_at > ? AND created_at > ?
     ORDER BY created_at DESC
     LIMIT ?`,
    [job.teamId, job.channelId, job.rootTs, job.userId, nowMs, nowMs - 24 * 60 * 60 * 1000, limit],
  );
  return rows
    .slice()
    .reverse()
    .map((row) => ({ userText: row.user_text, assistantText: row.assistant_text }));
}

export function loadUserConversation(
  db: LocalDb,
  teamId: string,
  channelId: string,
  userId: string,
  nowMs: number,
): Array<{ eventId: string; userText: string; assistantText: string; createdAt: number }> {
  return db
    .all<{
      event_id: string;
      user_text: string;
      assistant_text: string;
      created_at: number;
    }>(
      `SELECT event_id, user_text, assistant_text, created_at FROM turns
       WHERE team_id = ? AND channel_id = ? AND user_id = ? AND expires_at > ?
       ORDER BY created_at ASC`,
      [teamId, channelId, userId, nowMs],
    )
    .map((row) => ({
      eventId: row.event_id,
      userText: row.user_text,
      assistantText: row.assistant_text,
      createdAt: row.created_at,
    }));
}

export function shouldSendNotice(
  db: LocalDb,
  noticeKey: string,
  nowMs: number,
  cooldownMs: number,
): boolean {
  const existing = db.get<{ last_sent_at: number }>(
    `SELECT last_sent_at FROM notices WHERE notice_key = ?`,
    [noticeKey],
  );
  if (existing && nowMs - existing.last_sent_at < cooldownMs) return false;
  db.run(
    `INSERT INTO notices (notice_key, last_sent_at) VALUES (?, ?)
     ON CONFLICT(notice_key) DO UPDATE SET last_sent_at = excluded.last_sent_at`,
    [noticeKey, nowMs],
  );
  return true;
}

export function recordDlq(db: LocalDb, teamId: string, eventId: string, nowMs: number): void {
  db.run(
    `INSERT INTO dlq_events (team_id, event_id, received_at, expires_at)
     VALUES (?, ?, ?, ?)
     ON CONFLICT(team_id, event_id) DO NOTHING`,
    [teamId, eventId, nowMs, nowMs + 24 * 60 * 60 * 1000],
  );
}

export type LeasedQueueJob = QueueJob & { attempts: number };

export function enqueueRetry(
  db: LocalDb,
  teamId: string,
  eventId: string,
  availableAt: number,
  countAttempt = true,
): void {
  db.run(
    `INSERT INTO queue_jobs (team_id, event_id, available_at, attempts, leased_until)
     VALUES (?, ?, ?, ?, 0)
     ON CONFLICT(team_id, event_id) DO UPDATE SET
       available_at = excluded.available_at,
       leased_until = 0,
       attempts = CASE WHEN ? = 1 THEN queue_jobs.attempts + 1 ELSE queue_jobs.attempts END`,
    [teamId, eventId, availableAt, countAttempt ? 1 : 0, countAttempt ? 1 : 0],
  );
}

export function queueAttempts(db: LocalDb, teamId: string, eventId: string): number {
  return (
    db.get<{ attempts: number }>(
      `SELECT attempts FROM queue_jobs WHERE team_id = ? AND event_id = ?`,
      [teamId, eventId],
    )?.attempts ?? 0
  );
}

export function leaseDueQueueJobs(
  db: LocalDb,
  nowMs: number,
  limit: number,
  leaseMs: number,
): LeasedQueueJob[] {
  return db.transaction(() => {
    const rows = db.all<{
      team_id: string;
      event_id: string;
      channel_id: string;
      user_id: string;
      root_ts: string;
      event_ts: string;
      question: string;
      attempts: number;
    }>(
      `SELECT j.team_id, j.event_id, j.channel_id, j.user_id, j.root_ts, j.event_ts, j.question, q.attempts
       FROM queue_jobs q
       JOIN jobs j ON j.team_id = q.team_id AND j.event_id = q.event_id
       WHERE q.available_at <= ?
         AND q.leased_until < ?
         AND j.status IN ('queued', 'retryable', 'processing', 'generated', 'posting')
       ORDER BY j.event_ts ASC, q.id ASC
       LIMIT ?`,
      [nowMs, nowMs, limit],
    );
    const leased: LeasedQueueJob[] = [];
    for (const row of rows) {
      const updated = db.run(
        `UPDATE queue_jobs
         SET leased_until = ?
         WHERE team_id = ? AND event_id = ? AND leased_until < ?`,
        [nowMs + leaseMs, row.team_id, row.event_id, nowMs],
      );
      if (updated.changes !== 1) continue;
      leased.push({
        teamId: row.team_id,
        eventId: row.event_id,
        channelId: row.channel_id,
        userId: row.user_id,
        rootTs: row.root_ts,
        eventTs: row.event_ts,
        question: row.question,
        attempts: row.attempts,
      });
    }
    return leased;
  });
}

export function ackQueueJob(db: LocalDb, teamId: string, eventId: string): void {
  db.run(`DELETE FROM queue_jobs WHERE team_id = ? AND event_id = ?`, [teamId, eventId]);
}

// Safe only while this process holds the exclusive runtime lock on the candidate database.
// A second live process must fail closed before calling this.
export function recoverQueue(db: LocalDb, nowMs: number): number {
  return db.transaction(() => {
    db.run(`UPDATE queue_jobs SET leased_until = 0 WHERE leased_until > 0`);
    db.run(
      `UPDATE jobs
       SET lock_until = 0, updated_at = ?
       WHERE status IN ('processing', 'generated', 'retryable', 'posting')`,
      [nowMs],
    );
    const open = db.all<{ team_id: string; event_id: string; status: string }>(
      `SELECT team_id, event_id, status FROM jobs
       WHERE status NOT IN ('sent', 'failed', 'unknown', 'skipped')`,
    );
    for (const row of open) {
      db.run(
        `INSERT INTO queue_jobs (team_id, event_id, available_at, attempts, leased_until)
         VALUES (?, ?, ?, 0, 0)
         ON CONFLICT(team_id, event_id) DO UPDATE SET
           available_at = excluded.available_at,
           leased_until = 0`,
        [row.team_id, row.event_id, nowMs],
      );
    }
    return open.length;
  });
}

export function queueDepth(db: LocalDb): number {
  return db.get<{ count: number }>(`SELECT COUNT(*) AS count FROM queue_jobs`)?.count ?? 0;
}

export function jobCounts(db: LocalDb): Record<string, number> {
  const rows = db.all<{ status: string; count: number }>(
    `SELECT status, COUNT(*) AS count FROM jobs GROUP BY status`,
  );
  const counts: Record<string, number> = {};
  for (const row of rows) counts[row.status] = row.count;
  return counts;
}

export function cleanupExpired(db: LocalDb, nowMs: number): void {
  db.transaction(() => {
    db.run(`DELETE FROM turns WHERE expires_at <= ?`, [nowMs]);
    db.run(`DELETE FROM dev_jobs WHERE status NOT IN ('queued', 'running') AND created_at <= ?`, [nowMs - 30 * 24 * 60 * 60 * 1000]);
    db.run(`UPDATE jobs SET question = '', generated_text = NULL WHERE created_at <= ?`, [
      nowMs - 24 * 60 * 60 * 1000,
    ]);
    db.run(`DELETE FROM jobs WHERE expires_at <= ?`, [nowMs]);
    db.run(
      `DELETE FROM queue_jobs
       WHERE NOT EXISTS (
         SELECT 1 FROM jobs
         WHERE jobs.team_id = queue_jobs.team_id AND jobs.event_id = queue_jobs.event_id
       )
       OR EXISTS (
         SELECT 1 FROM jobs
         WHERE jobs.team_id = queue_jobs.team_id
           AND jobs.event_id = queue_jobs.event_id
           AND jobs.status IN ('sent', 'failed', 'unknown', 'skipped')
       )`,
    );
    db.run(`DELETE FROM thread_locks WHERE lock_until <= ?`, [nowMs]);
    db.run(`DELETE FROM rate_minute WHERE window_start < ?`, [Math.floor(nowMs / 60000) - 120]);
    db.run(`DELETE FROM notices WHERE last_sent_at < ?`, [nowMs - 24 * 60 * 60 * 1000]);
    db.run(`DELETE FROM dlq_events WHERE expires_at <= ?`, [nowMs]);
    db.run(`DELETE FROM handoffs WHERE created_at <= ?`, [nowMs - HANDOFF_RETENTION_MS]);
  });
}

// A handoff row only exists to make retries of the same event idempotent and
// to show recent relays; a week is plenty.
export const HANDOFF_RETENTION_MS = 7 * 24 * 60 * 60 * 1000;
