import { paidConfigReady, type LocalConfig } from "./config.ts";
import type { LocalDb } from "./db.ts";
import { effectiveDailyBudgetUsd, noteBudgetRefusal } from "./limits.ts";
import { kstDate, utf8Bytes } from "./text.ts";

export const FRAMING_TOKENS_PER_BLOCK = 8;
export const REQUEST_FRAMING_TOKENS = 16;

export type AttemptStatus = "reserved" | "dispatched" | "unknown" | "settled" | "refunded";

export type BudgetAttempt = {
  attempt_id: string;
  team_id: string;
  event_id: string;
  date_kst: string;
  reserved_usd: number;
  reserved_tokens: number;
  actual_usd: number | null;
  actual_tokens: number | null;
  status: AttemptStatus;
  owner_lock_until: number;
  created_at: number;
  updated_at: number;
};

export type BudgetDecision =
  | {
      ok: true;
      attemptId: string;
      dateKst: string;
      reservedUsd: number;
      reservedTokens: number;
    }
  | { ok: false; reason: "rate" | "budget" | "config" | "lost" };

export type ReconcileDecision =
  | { kind: "no_charge" }
  | { kind: "settled"; actualUsd: number; actualTokens: number }
  | { kind: "unknown" };

export function checkRateLimit(
  db: LocalDb,
  config: LocalConfig,
  userId: string,
  nowMs: number,
): boolean {
  const windowStart = Math.floor(nowMs / 60000);
  const rate = db.run(
    `INSERT INTO rate_minute (user_id, window_start, count) VALUES (?, ?, 1)
     ON CONFLICT(user_id, window_start) DO UPDATE SET count = count + 1
     WHERE rate_minute.count < ?`,
    [userId, windowStart, config.userPerMinuteLimit],
  );
  return rate.changes === 1;
}

export function conservativeInputTokenBound(requestJson: string, blockCount: number): number | null {
  if (!Number.isSafeInteger(blockCount) || blockCount < 1) return null;
  const bytes = utf8Bytes(requestJson);
  const bound = bytes + blockCount * FRAMING_TOKENS_PER_BLOCK + REQUEST_FRAMING_TOKENS;
  if (!Number.isSafeInteger(bytes) || !Number.isSafeInteger(bound) || bound < 1) return null;
  return bound;
}

export function reservationFromPayload(
  config: LocalConfig,
  requestJson: string,
  blockCount: number,
): { reservedTokens: number; reservedUsd: number; inputTokens: number } | null {
  const inputTokens = conservativeInputTokenBound(requestJson, blockCount);
  if (inputTokens === null) return null;
  if (!Number.isSafeInteger(config.maxOutputTokens) || config.maxOutputTokens <= 0) return null;
  const reservedTokens = inputTokens + config.maxOutputTokens;
  if (!Number.isSafeInteger(reservedTokens)) return null;
  const inputPrice = config.inputUsdPer1M ?? 0;
  const outputPrice = config.outputUsdPer1M ?? 0;
  const reservedUsd =
    (inputTokens / 1_000_000) * inputPrice + (config.maxOutputTokens / 1_000_000) * outputPrice;
  if (!Number.isFinite(reservedUsd) || reservedUsd < 0) return null;
  return { reservedTokens, reservedUsd, inputTokens };
}

function reservationSize(
  config: LocalConfig,
  requestJson: string,
  blockCount: number,
): { reservedTokens: number; reservedUsd: number; dailyTokenLimit: number; dailyBudgetUsd: number } | null {
  const reserved = reservationFromPayload(config, requestJson, blockCount);
  if (!reserved) return null;
  const dailyTokenLimit = config.dailyTokenLimit ?? 0;
  const dailyBudgetUsd = config.dailyBudgetUsd ?? 0;
  if (
    !Number.isSafeInteger(dailyTokenLimit) ||
    dailyTokenLimit <= 0 ||
    !Number.isFinite(dailyBudgetUsd) ||
    dailyBudgetUsd <= 0
  ) {
    return null;
  }
  return {
    reservedTokens: reserved.reservedTokens,
    reservedUsd: reserved.reservedUsd,
    dailyTokenLimit,
    dailyBudgetUsd,
  };
}

export function reserveBudget(
  db: LocalDb,
  config: LocalConfig,
  requestJson: string,
  blockCount: number,
  nowMs: number,
  job: { teamId: string; eventId: string; ownerLockUntil: number },
): BudgetDecision {
  if (!paidConfigReady(config)) return { ok: false, reason: "config" };

  const dateKst = kstDate(nowMs);
  const size = reservationSize(config, requestJson, blockCount);
  if (!size) return { ok: false, reason: "config" };
  // The dashboard may lower today's budget below the configured one, never above.
  size.dailyBudgetUsd = effectiveDailyBudgetUsd(db, config) ?? 0;
  if (size.reservedTokens > size.dailyTokenLimit || size.reservedUsd > size.dailyBudgetUsd) {
    noteBudgetRefusal(db, nowMs);
    return { ok: false, reason: "budget" };
  }
  const attemptId = crypto.randomUUID();

  try {
    return db.transaction(() => {
    db.run(
      `INSERT INTO usage_daily (date_kst, calls, tokens, reserved_usd, actual_usd)
       VALUES (?, 0, 0, 0, 0)
       ON CONFLICT(date_kst) DO NOTHING`,
      [dateKst],
    );

    const reserved = db.run(
      `UPDATE usage_daily
       SET calls = calls + 1,
           tokens = tokens + ?,
           reserved_usd = reserved_usd + ?
       WHERE date_kst = ?
         AND calls < ?
         AND tokens + ? <= ?
         AND reserved_usd + actual_usd + ? <= ?`,
      [
        size.reservedTokens,
        size.reservedUsd,
        dateKst,
        config.dailyCallLimit,
        size.reservedTokens,
        size.dailyTokenLimit,
        size.reservedUsd,
        size.dailyBudgetUsd,
      ],
    );
    if (reserved.changes !== 1) throw new Error("reservation_budget");

    const inserted = db.run(
      `INSERT INTO budget_attempts (
         attempt_id, team_id, event_id, date_kst, reserved_usd, reserved_tokens,
         actual_usd, actual_tokens, status, owner_lock_until, created_at, updated_at
       ) VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 'reserved', ?, ?, ?)`,
      [
        attemptId,
        job.teamId,
        job.eventId,
        dateKst,
        size.reservedUsd,
        size.reservedTokens,
        job.ownerLockUntil,
        nowMs,
        nowMs,
      ],
    );
    if (inserted.changes !== 1) throw new Error("reservation_budget");

    const owned = db.run(
      `UPDATE jobs
       SET usage_date_kst = ?, reserved_usd = ?, reserved_tokens = ?, updated_at = ?
       WHERE team_id = ? AND event_id = ? AND lock_until = ?`,
      [
        dateKst,
        size.reservedUsd,
        size.reservedTokens,
        nowMs,
        job.teamId,
        job.eventId,
        job.ownerLockUntil,
      ],
    );
    if (owned.changes !== 1) {
      throw new Error("reservation_lost");
    }

    return {
      ok: true,
      attemptId,
      dateKst,
      reservedUsd: size.reservedUsd,
      reservedTokens: size.reservedTokens,
    };
    });
  } catch (error) {
    if (error instanceof Error && error.message === "reservation_lost") {
      return { ok: false, reason: "lost" };
    }
    if (error instanceof Error && error.message === "reservation_budget") {
      noteBudgetRefusal(db, nowMs);
      return { ok: false, reason: "budget" };
    }
    throw error;
  }
}

export function getAttempt(db: LocalDb, attemptId: string): BudgetAttempt | null {
  return db.get<BudgetAttempt>(`SELECT * FROM budget_attempts WHERE attempt_id = ?`, [attemptId]);
}

export function listJobAttempts(db: LocalDb, teamId: string, eventId: string): BudgetAttempt[] {
  return db.all<BudgetAttempt>(
    `SELECT * FROM budget_attempts
     WHERE team_id = ? AND event_id = ?
     ORDER BY created_at ASC`,
    [teamId, eventId],
  );
}

export function markAttemptDispatched(
  db: LocalDb,
  attemptId: string,
  ownerLockUntil: number,
  nowMs: number,
): boolean {
  const result = db.run(
    `UPDATE budget_attempts
     SET status = 'dispatched', updated_at = ?
     WHERE attempt_id = ? AND status = 'reserved' AND owner_lock_until = ?
       AND EXISTS (
         SELECT 1 FROM jobs
         WHERE team_id = budget_attempts.team_id
           AND event_id = budget_attempts.event_id
           AND lock_until = ?
       )`,
    [nowMs, attemptId, ownerLockUntil, ownerLockUntil],
  );
  return result.changes === 1;
}

function applyUsageDelta(
  db: LocalDb,
  dateKst: string,
  reservedUsd: number,
  reservedTokens: number,
  actualUsd: number,
  actualTokens: number,
): void {
  db.run(
    `UPDATE usage_daily
     SET reserved_usd = MAX(0, reserved_usd - ?),
         actual_usd = actual_usd + ?,
         tokens = MAX(0, tokens - ? + ?)
     WHERE date_kst = ?`,
    [reservedUsd, actualUsd, reservedTokens, actualTokens, dateKst],
  );
}

export function settleAttempt(
  db: LocalDb,
  attemptId: string,
  actualUsd: number,
  actualTokens: number,
  nowMs: number,
): boolean {
  const attempt = getAttempt(db, attemptId);
  if (!attempt) return false;
  if (attempt.status === "settled") return true;
  if (attempt.status !== "dispatched" && attempt.status !== "unknown") return false;
  if (!Number.isFinite(actualUsd) || actualUsd < 0 || !Number.isSafeInteger(actualTokens) || actualTokens < 0) {
    return false;
  }

  return db.transaction(() => {
    const marked = db.run(
      `UPDATE budget_attempts
       SET status = 'settled', actual_usd = ?, actual_tokens = ?, updated_at = ?
       WHERE attempt_id = ? AND status IN ('dispatched', 'unknown')`,
      [actualUsd, actualTokens, nowMs, attemptId],
    );
    if (marked.changes !== 1) {
      return getAttempt(db, attemptId)?.status === "settled";
    }
    applyUsageDelta(db, attempt.date_kst, attempt.reserved_usd, attempt.reserved_tokens, actualUsd, actualTokens);
    db.run(`UPDATE jobs SET reserved_usd = 0, reserved_tokens = 0 WHERE team_id = ? AND event_id = ?`, [
      attempt.team_id,
      attempt.event_id,
    ]);
    return true;
  });
}

export function markAttemptUnknown(db: LocalDb, attemptId: string, nowMs: number): boolean {
  const result = db.run(
    `UPDATE budget_attempts
     SET status = 'unknown', updated_at = ?
     WHERE attempt_id = ? AND status = 'dispatched'`,
    [nowMs, attemptId],
  );
  if (result.changes === 1) return true;
  const current = getAttempt(db, attemptId);
  return current?.status === "unknown" || current?.status === "settled";
}

export function refundReservedAttempt(db: LocalDb, attemptId: string, nowMs: number): boolean {
  const attempt = getAttempt(db, attemptId);
  if (!attempt) return false;
  if (attempt.status === "refunded") return true;
  if (attempt.status !== "reserved") return false;

  return db.transaction(() => {
    const marked = db.run(
      `UPDATE budget_attempts
       SET status = 'refunded', updated_at = ?
       WHERE attempt_id = ? AND status = 'reserved'`,
      [nowMs, attemptId],
    );
    if (marked.changes !== 1) return false;
    applyUsageDelta(db, attempt.date_kst, attempt.reserved_usd, attempt.reserved_tokens, 0, 0);
    db.run(`UPDATE jobs SET reserved_usd = 0, reserved_tokens = 0 WHERE team_id = ? AND event_id = ?`, [
      attempt.team_id,
      attempt.event_id,
    ]);
    return true;
  });
}

export function recoverJobAttempts(db: LocalDb, teamId: string, eventId: string, nowMs: number): void {
  const attempts = listJobAttempts(db, teamId, eventId);
  for (const attempt of attempts) {
    if (attempt.status === "reserved") {
      refundReservedAttempt(db, attempt.attempt_id, nowMs);
    } else if (attempt.status === "dispatched") {
      markAttemptUnknown(db, attempt.attempt_id, nowMs);
    }
  }
}

export function reconcileBudgetAttempt(
  db: LocalDb,
  attemptId: string,
  decision: ReconcileDecision,
  nowMs: number,
): boolean {
  const attempt = getAttempt(db, attemptId);
  if (!attempt) return false;

  if (decision.kind === "unknown") {
    if (attempt.status === "unknown") return true;
    return markAttemptUnknown(db, attemptId, nowMs);
  }

  if (decision.kind === "settled") {
    return settleAttempt(db, attemptId, decision.actualUsd, decision.actualTokens, nowMs);
  }

  if (attempt.status === "refunded") return true;
  if (attempt.status === "reserved") return refundReservedAttempt(db, attemptId, nowMs);
  if (attempt.status !== "unknown" && attempt.status !== "dispatched") return false;

  return db.transaction(() => {
    const marked = db.run(
      `UPDATE budget_attempts
       SET status = 'refunded', updated_at = ?
       WHERE attempt_id = ? AND status IN ('unknown', 'dispatched')`,
      [nowMs, attemptId],
    );
    if (marked.changes !== 1) return false;
    applyUsageDelta(db, attempt.date_kst, attempt.reserved_usd, attempt.reserved_tokens, 0, 0);
    return true;
  });
}

export function actualCostUsd(
  config: LocalConfig,
  inputTokens: number,
  outputTokens: number,
): number | null {
  if (!Number.isSafeInteger(inputTokens) || !Number.isSafeInteger(outputTokens)) return null;
  if (inputTokens < 0 || outputTokens < 0) return null;
  const usd =
    (inputTokens / 1_000_000) * (config.inputUsdPer1M ?? 0) +
    (outputTokens / 1_000_000) * (config.outputUsdPer1M ?? 0);
  return Number.isFinite(usd) && usd >= 0 ? usd : null;
}

export function usageSnapshot(db: LocalDb, dateKst: string): {
  calls: number;
  tokens: number;
  reservedUsd: number;
  actualUsd: number;
  unknownAttempts: number;
} {
  const usage = db.get<{ calls: number; tokens: number; reserved_usd: number; actual_usd: number }>(
    `SELECT calls, tokens, reserved_usd, actual_usd FROM usage_daily WHERE date_kst = ?`,
    [dateKst],
  );
  const unknown = db.get<{ count: number }>(
    `SELECT COUNT(*) AS count FROM budget_attempts WHERE date_kst = ? AND status = 'unknown'`,
    [dateKst],
  );
  return {
    calls: usage?.calls ?? 0,
    tokens: usage?.tokens ?? 0,
    reservedUsd: usage?.reserved_usd ?? 0,
    actualUsd: usage?.actual_usd ?? 0,
    unknownAttempts: unknown?.count ?? 0,
  };
}
