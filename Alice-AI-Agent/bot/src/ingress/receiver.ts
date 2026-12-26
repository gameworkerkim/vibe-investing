// Commit-before-ack ingress shared by every transport (Socket Mode via raw
// WebSocket, Socket Mode via @slack/socket-mode, Events API over HTTP).
//
// Contract: `ack` is called only after the job row is durably committed, or
// immediately when the payload is not a job for this bot. A storage failure
// propagates to the caller and no ack is sent, so Slack redelivers.
import type { LocalConfig } from "../config.ts";
import type { LocalDb } from "../db.ts";
import { parseSlackEvent } from "../events.ts";
import { logEvent } from "../log.ts";
import { recordReceivedJob } from "../store.ts";
import { isStartCommand } from "../commands.ts";

export type ReceiveKind = "queued" | "duplicate" | "ignored" | "invalid" | "disabled" | "challenge";
export type ReceiveResult = { kind: ReceiveKind; eventId?: string; challenge?: string; reason?: string };

export type IngressDeps = {
  db: LocalDb;
  config: LocalConfig;
  isBotEnabled: () => boolean;
  now?: () => number;
};

export class SlackIngress {
  private readonly deps: IngressDeps;
  readonly counts = { queued: 0, duplicate: 0, ignored: 0, invalid: 0, disabled: 0, storeFailures: 0 };

  constructor(deps: IngressDeps) {
    this.deps = deps;
  }

  async receive(payload: unknown, ack: () => Promise<void>): Promise<ReceiveResult> {
    if (typeof ack !== "function") throw new Error("missing_ack");
    const parsed = parseSlackEvent(payload, this.deps.config);

    if (parsed.kind === "challenge") {
      await ack();
      return { kind: "challenge", challenge: parsed.challenge };
    }
    if (parsed.kind === "invalid") {
      this.counts.invalid += 1;
      await ack();
      return { kind: "invalid" };
    }
    if (parsed.kind === "ignore") {
      this.counts.ignored += 1;
      // Reason only (which allowlist/check failed); no ids or text from the payload.
      logEvent("receive_ignored", { status: parsed.reason });
      await ack();
      return { kind: "ignored", reason: parsed.reason };
    }

    const job = parsed.job;
    const adminStart = isStartCommand(job.question) && this.deps.config.adminUserIds.has(job.userId);
    if (!this.deps.isBotEnabled() && !adminStart) {
      this.counts.disabled += 1;
      logEvent("receive_disabled", { eventId: job.eventId, status: "disabled" });
      await ack();
      return { kind: "disabled", eventId: job.eventId };
    }

    let inserted: boolean;
    try {
      inserted = recordReceivedJob(this.deps.db, job, (this.deps.now ?? Date.now)(), this.deps.config.dedupTtlMs);
    } catch (error) {
      this.counts.storeFailures += 1;
      logEvent("receive_store_failed", { eventId: job.eventId, errorClass: "transient" });
      throw error;
    }
    if (inserted) this.counts.queued += 1;
    else this.counts.duplicate += 1;
    // Committed. Only now acknowledge.
    await ack();
    return { kind: inserted ? "queued" : "duplicate", eventId: job.eventId };
  }
}
