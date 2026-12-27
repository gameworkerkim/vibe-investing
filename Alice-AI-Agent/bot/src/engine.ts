import { isInternalJob } from "./internal.ts";
import {
  actualCostUsd,
  checkRateLimit,
  markAttemptDispatched,
  markAttemptUnknown,
  recoverJobAttempts,
  refundReservedAttempt,
  reserveBudget,
  settleAttempt,
} from "./budget.ts";
import { liveCallsAllowed, type LocalConfig } from "./config.ts";
import type { LocalDb } from "./db.ts";
import { logEvent } from "./log.ts";
import {
  MSG_BUDGET,
  MSG_CONFIG,
  MSG_DISABLED,
  MSG_EMPTY,
  MSG_INCOMPLETE,
  MSG_LIVE_CLOSED,
  MSG_MODEL_FAIL,
  MSG_RATE_LIMIT,
  MSG_REFUSAL,
  MSG_SECRET_IN_CHAT,
  MSG_SETUP,
  MSG_TOO_LONG,
  msgProviderFailed,
  msgUsage,
} from "./messages.ts";
import { buildProviderRequest, callProvider, getAdapter, isModelCallError } from "./providers/index.ts";
import { clampRetryAfterSec } from "./providers/types.ts";
import { buildInstructions, type ActiveRole } from "./role.ts";
import { isStartCommand, parseCommand, runCommand } from "./commands.ts";
import { priceCommand, sharedPriceCache, type PriceCache } from "./prices.ts";
import { getSecret, type SecretStore } from "./secrets.ts";
import { postThreadReply } from "./slack-post.ts";
import { isSetupQuestion, looksLikeSecret } from "./setup.ts";
import {
  acquireThreadLock,
  ackQueueJob,
  claimJob,
  getJob,
  hasEarlierOpenJob,
  loadRecentTurns,
  recordDlq,
  releaseThreadLock,
  saveTurn,
  setJobStatus,
  shouldSendNotice,
} from "./store.ts";
import type { ModelResult, QueueJob } from "./types.ts";

export type RuntimeState = {
  db: LocalDb;
  config: LocalConfig;
  botEnabled: boolean;
  secrets: SecretStore;
  role: ActiveRole;
  // Test seam for `!price`; the shared process cache otherwise.
  priceCache?: PriceCache;
};

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

// Only a reply produced by the `!handoff` command may carry a live leading
// mention. Jobs authored by another bot never parse as commands (events.ts
// refuses them), so model output and bot-relayed text can never re-mention a
// bot: the relay chain is user -> bot A -> bot B and stops there.
export function isHandoffRelay(job: Pick<QueueJob, "question">): boolean {
  return parseCommand(job.question)?.name === "handoff";
}

function backoffMs(config: LocalConfig, attempt: number, retryAfterSec?: number): number {
  if (retryAfterSec && retryAfterSec > 0) return clampRetryAfterSec(retryAfterSec) * 1000;
  return config.retryBaseMs * 2 ** attempt;
}

function renderModelResult(result: ModelResult): string {
  if (result.kind === "text") return result.text;
  if (result.kind === "refusal") return MSG_REFUSAL;
  if (result.kind === "incomplete") {
    return result.text ? `${MSG_INCOMPLETE}\n${result.text}` : MSG_INCOMPLETE;
  }
  return MSG_EMPTY;
}

async function generateAnswer(
  state: RuntimeState,
  job: QueueJob,
  owner: { lockUntil: number },
): Promise<
  | { text: string; kind: ModelResult["kind"]; inputTokens: number; outputTokens: number }
  | { fail: string; retry: boolean; retryAfterSec?: number }
> {
  if (!state.config.providerMock && !liveCallsAllowed(state.config) && !state.config.allowLocalModelSubstitute) {
    return { fail: MSG_LIVE_CLOSED, retry: false };
  }

  const turns = loadRecentTurns(state.db, job, Date.now(), state.config.contextPairs);
  // Internal runs are paced by the orchestrator (one at a time) and bounded by
  // the daily limits, so the per-person minute limit does not apply to them.
  const allowed = isInternalJob(job) || checkRateLimit(state.db, state.config, job.userId, Date.now());
  if (!allowed) return { fail: MSG_RATE_LIMIT, retry: false };

  const adapter = getAdapter(state.config.provider);
  const instructions = buildInstructions(state.config, state.role);
  const request = buildProviderRequest(state.config, instructions, job.question, turns, turns.length === 0);
  const requestJson = adapter.buildBody(request);
  const blockCount = turns.length * 2 + 3;

  for (let attempt = 0; attempt <= 2; attempt += 1) {
    const reserved = reserveBudget(state.db, state.config, requestJson, blockCount, Date.now(), {
      teamId: job.teamId,
      eventId: job.eventId,
      ownerLockUntil: owner.lockUntil,
    });
    if (!reserved.ok) {
      if (reserved.reason === "config") return { fail: MSG_CONFIG, retry: false };
      if (reserved.reason === "lost") return { fail: MSG_MODEL_FAIL, retry: true };
      return { fail: MSG_BUDGET, retry: false };
    }

    const dispatched = markAttemptDispatched(state.db, reserved.attemptId, owner.lockUntil, Date.now());
    if (!dispatched) {
      refundReservedAttempt(state.db, reserved.attemptId, Date.now());
      return { fail: MSG_MODEL_FAIL, retry: true };
    }

    try {
      const result = await callProvider({
        config: state.config,
        apiKey: getSecret(state.secrets, adapter.secretId),
        request,
      });
      const actualTokens = result.inputTokens + result.outputTokens;
      const actualUsd = actualCostUsd(state.config, result.inputTokens, result.outputTokens);
      if (!result.usageKnown || actualUsd === null || !Number.isSafeInteger(actualTokens)) {
        markAttemptUnknown(state.db, reserved.attemptId, Date.now());
      } else {
        settleAttempt(state.db, reserved.attemptId, actualUsd, actualTokens, Date.now());
      }
      return {
        text: renderModelResult(result),
        kind: result.kind,
        inputTokens: result.inputTokens,
        outputTokens: result.outputTokens,
      };
    } catch (error) {
      const provenUndispatched = isModelCallError(error) && error.dispatched === false;
      if (provenUndispatched) {
        refundReservedAttempt(state.db, reserved.attemptId, Date.now());
      } else {
        markAttemptUnknown(state.db, reserved.attemptId, Date.now());
      }
      if (!isModelCallError(error)) {
        return { fail: MSG_MODEL_FAIL, retry: false };
      }
      if (!error.retryable || attempt === 2) {
        logEvent("model_error", { eventId: job.eventId, errorClass: error.errorClass });
        // Directly addressed bot: report the failure class, never switch providers.
        return { fail: msgProviderFailed(state.config.botName, error.errorClass), retry: false };
      }
      await sleep(backoffMs(state.config, attempt, error.retryAfterSec));
    }
  }

  return { fail: MSG_MODEL_FAIL, retry: false };
}

async function postAndClassify(
  state: RuntimeState,
  job: QueueJob,
  text: string,
  owner: { lockUntil: number },
): Promise<"sent" | "retry" | "unknown" | "failed" | "lost"> {
  const postingLockUntil = Date.now() + state.config.lockTtlMs;
  const marked = setJobStatus(
    state.db,
    job.teamId,
    job.eventId,
    "posting",
    Date.now(),
    { lockUntil: postingLockUntil },
    owner.lockUntil,
  );
  if (!marked) return "lost";
  owner.lockUntil = postingLockUntil;

  if (isInternalJob(job)) {
    // Read back through the internal API; never posted and never remembered.
    setJobStatus(state.db, job.teamId, job.eventId, "sent", Date.now(), { generatedText: text }, postingLockUntil);
    return "sent";
  }
  if (!state.config.slackPost) {
    saveTurn(state.db, job, text, Date.now(), state.config.contextTtlMs);
    setJobStatus(state.db, job.teamId, job.eventId, "sent", Date.now(), { generatedText: text }, postingLockUntil);
    return "sent";
  }

  const posted = await postThreadReply({
    config: state.config,
    botToken: getSecret(state.secrets, "SLACK_BOT_TOKEN"),
    channelId: job.channelId,
    rootTs: job.rootTs,
    text,
    allowLeadingMention: isHandoffRelay(job),
  });
  if (posted.kind === "sent") {
    saveTurn(state.db, job, text, Date.now(), state.config.contextTtlMs);
    setJobStatus(
      state.db,
      job.teamId,
      job.eventId,
      "sent",
      Date.now(),
      { generatedText: text, slackReplyTs: posted.ts },
      postingLockUntil,
    );
    return "sent";
  }
  if (posted.kind === "unknown") {
    setJobStatus(state.db, job.teamId, job.eventId, "unknown", Date.now(), { errorClass: "unknown" }, postingLockUntil);
    return "unknown";
  }
  if (posted.errorClass === "rate_limit" || posted.errorClass === "transient") {
    setJobStatus(
      state.db,
      job.teamId,
      job.eventId,
      "retryable",
      Date.now(),
      { errorClass: posted.errorClass, generatedText: text },
      postingLockUntil,
    );
    return "retry";
  }
  setJobStatus(state.db, job.teamId, job.eventId, "failed", Date.now(), { errorClass: posted.errorClass }, postingLockUntil);
  return "failed";
}

async function postNotice(
  state: RuntimeState,
  job: QueueJob,
  text: string,
  noticeKey: string,
  nowMs: number,
  owner: { lockUntil: number },
): Promise<"sent" | "retry" | "unknown" | "failed" | "lost"> {
  const allow = shouldSendNotice(state.db, noticeKey, nowMs, state.config.noticeCooldownMs);
  if (!allow) {
    const skipped = setJobStatus(
      state.db,
      job.teamId,
      job.eventId,
      "skipped",
      Date.now(),
      { errorClass: "budget", generatedText: text },
      owner.lockUntil,
    );
    return skipped ? "sent" : "lost";
  }
  return postAndClassify(state, job, text, owner);
}

export type ProcessOutcome = "ack" | "retry";

export async function processJob(
  state: RuntimeState,
  job: QueueJob,
): Promise<{ outcome: ProcessOutcome; delaySeconds?: number; countAttempt?: boolean }> {
  const started = Date.now();
  const usageMessage = msgUsage(state.config.botName);

  const adminStart = isStartCommand(job.question) && state.config.adminUserIds.has(job.userId);
  if (!state.botEnabled && !adminStart) {
    const claim = claimJob(state.db, job, started, state.config.lockTtlMs, state.config.dedupTtlMs);
    if (claim.state === "claimed") {
      setJobStatus(
        state.db,
        job.teamId,
        job.eventId,
        "skipped",
        Date.now(),
        { errorClass: "disabled", generatedText: MSG_DISABLED },
        claim.lockUntil,
      );
    }
    logEvent("skipped_disabled", { eventId: job.eventId, status: "skipped" });
    return { outcome: "ack" };
  }

  const claim = claimJob(state.db, job, started, state.config.lockTtlMs, state.config.dedupTtlMs);
  if (claim.state === "done") {
    logEvent("duplicate_done", { eventId: job.eventId, status: "done" });
    return { outcome: "ack" };
  }
  if (claim.state === "busy") {
    return { outcome: "retry", delaySeconds: 1, countAttempt: false };
  }

  const owner = { lockUntil: claim.lockUntil };

  if (hasEarlierOpenJob(state.db, job)) {
    setJobStatus(state.db, job.teamId, job.eventId, "retryable", Date.now(), {}, owner.lockUntil);
    return { outcome: "retry", delaySeconds: 1, countAttempt: false };
  }

  const locked = acquireThreadLock(state.db, job, Date.now(), state.config.lockTtlMs);
  if (!locked) {
    setJobStatus(state.db, job.teamId, job.eventId, "retryable", Date.now(), {}, owner.lockUntil);
    return { outcome: "retry", delaySeconds: 1, countAttempt: false };
  }

  try {
    const current = getJob(state.db, job.teamId, job.eventId);
    if (!current) return { outcome: "retry", delaySeconds: 1, countAttempt: true };
    recoverJobAttempts(state.db, job.teamId, job.eventId, Date.now());

    if ((current.status === "generated" || current.status === "retryable") && current.generated_text) {
      const posted = await postAndClassify(state, job, current.generated_text, owner);
      if (posted === "lost") return { outcome: "retry", delaySeconds: 1, countAttempt: true };
      if (posted === "retry") return { outcome: "retry", delaySeconds: 2, countAttempt: true };
      return { outcome: "ack" };
    }

    const internal = isInternalJob(job);
    let failClass: string | undefined;
    let reply = current.generated_text ?? "";
    let inputTokens = 0;
    let outputTokens = 0;

    if (!reply) {
      if (!job.question) {
        reply = usageMessage;
      } else if (looksLikeSecret(job.question)) {
        reply = MSG_SECRET_IN_CHAT;
        if (internal) failClass = "secret_in_prompt";
      } else if (!internal && parseCommand(job.question)) {
        const command = parseCommand(job.question)!;
        // Commands cost no model tokens but each one is a Slack post (and
        // !handoff spends on the target bot), so they share the per-user
        // minute limit. The admin safety switches must always get through.
        const adminSafety =
          (command.name === "stop" || command.name === "start") && state.config.adminUserIds.has(job.userId);
        if (!adminSafety && !checkRateLimit(state.db, state.config, job.userId, Date.now())) {
          reply = MSG_RATE_LIMIT;
        } else if (command.name === "price") {
          reply = await priceCommand(state.config, command.family, state.priceCache ?? sharedPriceCache(), Date.now());
        } else {
          reply = runCommand(state, job, command, Date.now());
        }
      } else if (!internal && isSetupQuestion(job.question)) {
        reply = MSG_SETUP;
      } else if (!internal && job.question.length > state.config.maxInputChars) {
        reply = MSG_TOO_LONG;
      } else {
        const generated = await generateAnswer(state, job, owner);
        if ("fail" in generated) {
          if (generated.retry) {
            setJobStatus(
              state.db,
              job.teamId,
              job.eventId,
              "retryable",
              Date.now(),
              { errorClass: "transient" },
              owner.lockUntil,
            );
            return {
              outcome: "retry",
              delaySeconds: generated.retryAfterSec && generated.retryAfterSec > 0 ? clampRetryAfterSec(generated.retryAfterSec) : 2,
              countAttempt: true,
            };
          }
          reply = generated.fail;
          if (internal) failClass = reply === MSG_BUDGET ? "budget" : reply === MSG_CONFIG || reply === MSG_LIVE_CLOSED ? "config" : "provider";
        } else {
          reply = generated.text;
          // The orchestrator must not file a refusal or a cut-off answer as a result.
          if (internal && generated.kind !== "text") failClass = generated.kind;
          inputTokens = generated.inputTokens;
          outputTokens = generated.outputTokens;
        }
      }

      const saved = setJobStatus(
        state.db,
        job.teamId,
        job.eventId,
        "generated",
        Date.now(),
        { generatedText: reply, inputTokens, outputTokens, ...(failClass ? { errorClass: failClass } : {}) },
        owner.lockUntil,
      );
      if (!saved) return { outcome: "retry", delaySeconds: 1, countAttempt: true };
    }

    const noticeKey = internal ? "" :
      reply === usageMessage ||
      reply === MSG_TOO_LONG ||
      reply === MSG_RATE_LIMIT ||
      reply === MSG_BUDGET ||
      reply === MSG_CONFIG ||
      reply === MSG_SETUP ||
      reply === MSG_SECRET_IN_CHAT ||
      reply === MSG_LIVE_CLOSED
        ? `${job.userId}:${job.rootTs}:${reply}`
        : "";
    const posted = noticeKey
      ? await postNotice(state, job, reply, noticeKey, Date.now(), owner)
      : await postAndClassify(state, job, reply, owner);

    logEvent("job_finished", {
      eventId: job.eventId,
      status: posted,
      latencyMs: Date.now() - started,
      inputTokens,
      outputTokens,
    });

    if (posted === "lost") return { outcome: "retry", delaySeconds: 1, countAttempt: true };
    if (posted === "retry") return { outcome: "retry", delaySeconds: 2, countAttempt: true };
    return { outcome: "ack" };
  } finally {
    releaseThreadLock(state.db, job, owner.lockUntil);
  }
}

export function handleDeadLetter(state: RuntimeState, job: QueueJob): void {
  const moved = state.db.transaction(() => {
    const current = getJob(state.db, job.teamId, job.eventId);
    if (
      current &&
      (current.status === "sent" ||
        current.status === "failed" ||
        current.status === "unknown" ||
        current.status === "skipped")
    ) {
      ackQueueJob(state.db, job.teamId, job.eventId);
      return false;
    }
    recordDlq(state.db, job.teamId, job.eventId, Date.now());
    setJobStatus(state.db, job.teamId, job.eventId, "failed", Date.now(), { errorClass: "transient" });
    ackQueueJob(state.db, job.teamId, job.eventId);
    return true;
  });
  if (moved) logEvent("dlq", { eventId: job.eventId, status: "dlq", queue: "dlq" });
}
