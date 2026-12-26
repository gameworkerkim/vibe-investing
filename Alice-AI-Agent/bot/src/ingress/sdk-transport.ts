// Socket Mode through an injected @slack/socket-mode-like client. The SDK is
// not imported here; the server passes a constructed client so tests can use
// an EventEmitter and the SDK stays an optional, pinned dependency.
import { createAdmission } from "./admission.ts";
import type { SlackIngress } from "./receiver.ts";

export type SdkEvent = { body?: unknown; ack?: () => Promise<void> };
export type SdkClientLike = {
  on: (name: string, handler: (event: SdkEvent) => void) => unknown;
  off: (name: string, handler: (event: SdkEvent) => void) => unknown;
  start: () => Promise<unknown>;
  disconnect: () => Promise<void>;
};

export function attachIngress(
  client: Pick<SdkClientLike, "on" | "off">,
  ingress: SlackIngress,
  report: (kind: string) => void = () => {},
  limit = 32,
  ackTimeoutMs = 2000,
): () => Promise<void> {
  const admission = createAdmission(ingress, { limit, ackTimeoutMs, report });
  const handler = (event: SdkEvent) => {
    const ack = typeof event?.ack === "function" ? event.ack : async () => {};
    admission.admit(event?.body, ack);
  };
  client.on("app_mention", handler);
  return async () => {
    admission.stop();
    let removed = true;
    try {
      client.off("app_mention", handler);
    } catch {
      removed = false;
    }
    await admission.drain();
    if (!removed) throw new Error("detach_failure");
  };
}

export async function openIngress(
  client: SdkClientLike,
  ingress: SlackIngress,
  report: (kind: string) => void = () => {},
  limit = 32,
  ackTimeoutMs = 2000,
): Promise<() => Promise<void>> {
  const note = (kind: string) => {
    try {
      report(kind);
    } catch {
      /* ignore */
    }
  };
  const detach = attachIngress(client, ingress, note, limit, ackTimeoutMs);
  const cleanup = async () => {
    let failed = false;
    try {
      await detach();
    } catch {
      failed = true;
    }
    try {
      await client.disconnect();
    } catch {
      failed = true;
    }
    if (failed) {
      note("disconnect_failure");
      throw new Error("disconnect_failure");
    }
  };
  try {
    await client.start();
  } catch {
    try {
      await cleanup();
    } catch {
      /* already failing */
    }
    note("connect_failure");
    throw new Error("connect_failure");
  }
  let closing: Promise<void> | undefined;
  return () => (closing ??= cleanup());
}
