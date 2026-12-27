// Internal API for the Alice orchestrator. It lets the orchestrator read usage,
// lower the daily budget and run one prompt through this bot's own queue and
// budget. It deliberately cannot raise the budget, read or write keys, change
// the role, post to Slack or start a stopped bot.
//
// Auth: a per-bot token this bot writes to INTERNAL_DIR/service.token (0600), a
// small volume the orchestrator mounts read-only. Requests come over the private
// container network, so the loopback Host rule does not apply here; the token is
// the only credential. Tunnelled requests are refused before this code runs.
import { randomBytes, timingSafeEqual } from "node:crypto";
import { chmodSync, existsSync, mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
import type { IncomingMessage } from "node:http";
import path from "node:path";
import { usageSnapshot } from "./budget.ts";
import { liveCallsAllowed } from "./config.ts";
import { effectiveDailyBudgetUsd, lastBudgetRefusal, setBudgetOverride } from "./limits.ts";
import { logEvent } from "./log.ts";
import type { LocalRuntime } from "./runtime.ts";
import { getJob, queueDepth, recordReceivedJob } from "./store.ts";
import { kstDate, utf8Bytes } from "./text.ts";
import type { QueueJob } from "./types.ts";

// Not a possible Slack id: Slack events can never enter this channel.
export const INTERNAL_CHANNEL = "internal";
export const INTERNAL_USER = "orchestrator";
const RUN_ID = /^[A-Za-z0-9_-]{8,80}$/;

export function isInternalJob(job: Pick<QueueJob, "channelId">): boolean {
  return job.channelId === INTERNAL_CHANNEL;
}

export function ensureServiceToken(dir: string): string {
  mkdirSync(dir, { recursive: true });
  const file = path.join(dir, "service.token");
  if (existsSync(file)) {
    const existing = readFileSync(file, "utf8").trim();
    if (/^[a-f0-9]{64}$/.test(existing)) {
      chmodSync(file, 0o600);
      return existing;
    }
  }
  const token = randomBytes(32).toString("hex");
  const tmp = `${file}.tmp`;
  writeFileSync(tmp, `${token}\n`, { mode: 0o600 });
  chmodSync(tmp, 0o600);
  renameSync(tmp, file);
  logEvent("internal_token", { status: "created" });
  return token;
}

export function serviceAuthorized(req: IncomingMessage, token: string): boolean {
  const presented = req.headers["x-alice-service-token"];
  if (typeof presented !== "string") return false;
  const a = Buffer.from(presented);
  const b = Buffer.from(token);
  return a.length === b.length && timingSafeEqual(a, b);
}

export type InternalReply = { status: number; body: Record<string, unknown> };
const reply = (status: number, body: Record<string, unknown>): InternalReply => ({ status, body: { ok: status < 400, ...body } });

function statusBody(runtime: LocalRuntime, nowMs: number): Record<string, unknown> {
  const { db, config } = runtime;
  const date = kstDate(nowMs);
  const usage = usageSnapshot(db, date);
  const unknown = db.get<{ usd: number | null }>(`SELECT SUM(reserved_usd) AS usd FROM budget_attempts WHERE date_kst = ? AND status = 'unknown'`, [date])?.usd ?? 0;
  return {
    bot: config.botName,
    provider: config.provider,
    model: config.model,
    enabled: runtime.botEnabled,
    mock: config.providerMock,
    live: liveCallsAllowed(config),
    queueDepth: queueDepth(db),
    dateKst: date,
    // spentUsd: settled cost plus calls whose outcome is unknown (counted at
    // their reservation, because they may have been billed).
    usage: { calls: usage.calls, tokens: usage.tokens, spentUsd: usage.actualUsd + unknown, reservedUsd: usage.reservedUsd, unknownAttempts: usage.unknownAttempts },
    limits: { ceilingUsd: config.dailyBudgetUsd, effectiveUsd: effectiveDailyBudgetUsd(db, config), calls: config.dailyCallLimit, tokens: config.dailyTokenLimit },
    budgetRefusedAt: lastBudgetRefusal(db),
  };
}

function runBody(runtime: LocalRuntime, id: string): InternalReply {
  const row = getJob(runtime.db, runtime.config.teamId, `EvInt-${id}`);
  if (!row || row.channel_id !== INTERNAL_CHANNEL) return reply(404, { error: "not_found" });
  const finished = row.status === "sent" || row.status === "failed" || row.status === "unknown" || row.status === "skipped";
  if (!finished) return reply(200, { id, state: "running" });
  if (row.status === "sent" && !row.error_class) {
    // Texts are blanked after 24 hours.
    if (row.generated_text === null) return reply(410, { error: "expired" });
    return reply(200, { id, state: "done", text: row.generated_text, model: runtime.config.model });
  }
  return reply(200, { id, state: "failed", errorClass: row.error_class ?? row.status });
}

export async function handleInternal(runtime: LocalRuntime, method: string | undefined, pathname: string, readJson: (limit: number) => Promise<unknown>): Promise<InternalReply> {
  const { config, db } = runtime;
  const now = Date.now();
  if (method === "GET" && pathname === "/internal/v1/status") return reply(200, statusBody(runtime, now));

  if (method === "POST" && pathname === "/internal/v1/limits") {
    const usd = ((await readJson(1024)) as { dailyBudgetUsd?: unknown } | null)?.dailyBudgetUsd;
    if (usd !== null && (typeof usd !== "number" || !Number.isFinite(usd) || usd < 0)) return reply(400, { error: "invalid_limit" });
    if (usd !== null && config.dailyBudgetUsd !== null && usd > config.dailyBudgetUsd) return reply(400, { error: "above_ceiling", ceilingUsd: config.dailyBudgetUsd });
    setBudgetOverride(db, usd);
    logEvent("budget_override", { status: usd === null ? "cleared" : String(usd) });
    return reply(200, statusBody(runtime, now));
  }

  if (method === "POST" && pathname === "/internal/v1/runs") {
    // Worst case for JSON: every character escaped as \uXXXX.
    const body = (await readJson(config.internalMaxInputChars * 6 + 4096)) as { id?: unknown; prompt?: unknown } | null;
    const id = body?.id;
    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (typeof id !== "string" || !RUN_ID.test(id) || !prompt) return reply(400, { error: "invalid_run" });
    if (prompt.length > config.internalMaxInputChars) return reply(400, { error: "too_long", maxChars: config.internalMaxInputChars });
    const eventId = `EvInt-${id}`;
    const existing = getJob(db, config.teamId, eventId);
    if (existing) {
      if (existing.question && existing.question !== prompt) return reply(409, { error: "id_conflict" });
      return runBody(runtime, id);
    }
    if (!runtime.botEnabled) return reply(503, { error: "bot_stopped" });
    const job: QueueJob = { teamId: config.teamId, eventId, channelId: INTERNAL_CHANNEL, userId: INTERNAL_USER, rootTs: eventId, eventTs: `${now / 1000}`, question: prompt };
    recordReceivedJob(db, job, now, config.dedupTtlMs);
    logEvent("internal_run", { eventId, status: `queued:${utf8Bytes(prompt)}` });
    void runtime.drain().catch(() => undefined);
    return reply(202, { id, state: "running" });
  }

  const match = /^\/internal\/v1\/runs\/([A-Za-z0-9_-]{8,80})$/.exec(pathname);
  if (method === "GET" && match) return runBody(runtime, match[1]!);
  return reply(404, { error: "not_found" });
}
