// Bounded in-flight admission and ack timeout, shared by both Socket Mode
// transports. Derived from p0-prep/socket-adapter.ts.
import type { SlackIngress } from "./receiver.ts";

export type AdmissionOptions = { limit: number; ackTimeoutMs: number; report?: (kind: string) => void };

export type Admission = {
  // Returns false (and reports "overload") when the in-flight bound is full.
  admit(payload: unknown, ack: () => Promise<void>): boolean;
  drain(): Promise<void>;
  stop(): void;
  inflight(): number;
};

export function createAdmission(ingress: SlackIngress, options: AdmissionOptions): Admission {
  const { limit, ackTimeoutMs } = options;
  if (!Number.isInteger(limit) || limit < 1 || limit > 256) throw new Error("invalid_limit");
  if (!Number.isInteger(ackTimeoutMs) || ackTimeoutMs < 10 || ackTimeoutMs > 10000) throw new Error("invalid_timeout");
  const report = (kind: string) => {
    try {
      options.report?.(kind);
    } catch {
      /* reporter failures never affect ingress */
    }
  };
  let stopped = false;
  const pending = new Set<Promise<void>>();

  const timedAck = (ack: () => Promise<void>) => async () => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      await Promise.race([
        Promise.resolve().then(() => ack()),
        new Promise<void>((_, reject) => {
          timer = setTimeout(() => reject(new Error("ack_timeout")), ackTimeoutMs);
        }),
      ]);
    } finally {
      if (timer) clearTimeout(timer);
    }
  };

  return {
    admit(payload, ack) {
      if (stopped || pending.size >= limit) {
        report("overload");
        return false;
      }
      const run = Promise.resolve()
        .then(() => ingress.receive(payload, timedAck(ack)))
        .then(
          () => undefined,
          () => report("ingress_failure"),
        );
      pending.add(run);
      void run.then(() => pending.delete(run));
      return true;
    },
    async drain() {
      await Promise.all([...pending]);
    },
    stop() {
      stopped = true;
    },
    inflight() {
      return pending.size;
    },
  };
}
