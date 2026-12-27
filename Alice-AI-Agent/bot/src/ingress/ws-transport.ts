// Socket Mode over a raw WebSocket (no SDK). Rewritten from the K-Verified
// candidate's slack-socket.ts so that every events_api envelope is handed to
// SlackIngress and acknowledged only after the job row is committed.
import type { LocalConfig } from "../config.ts";
import { SLACK_API_MAX_BYTES, SLACK_API_TIMEOUT_MS, deadline, readBoundedText } from "../http-util.ts";
import { logEvent } from "../log.ts";
import { getSecret, type SecretStore } from "../secrets.ts";
import { createAdmission } from "./admission.ts";
import type { SlackIngress } from "./receiver.ts";

export type SocketStatus = {
  requested: boolean;
  connected: boolean;
  reason: string;
  reconnects: number;
  received: number;
  acked: number;
  failures: number;
  hellos: number;
};

export type SocketLike = {
  send(data: string): void;
  close(): void;
  addEventListener(type: "open" | "message" | "close" | "error", listener: (event: { data?: unknown }) => void): void;
};

export type SocketDeps = {
  fetchImpl?: typeof fetch;
  createSocket?: (url: string) => SocketLike;
  sleep?: (ms: number) => Promise<void>;
};

type SocketFrame = {
  envelope_id?: string;
  type?: string;
  payload?: unknown;
  reason?: string;
};

export type SocketRuntime = {
  config: LocalConfig;
  secrets: SecretStore;
  ingress: SlackIngress;
};

export type SocketHandle = {
  status: () => SocketStatus;
  stop: () => Promise<void>;
};

function isLoopbackUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}

function frameText(data: unknown): string {
  if (typeof data === "string") return data;
  if (data instanceof ArrayBuffer) return Buffer.from(data).toString("utf8");
  if (ArrayBuffer.isView(data)) {
    return Buffer.from(data.buffer, data.byteOffset, data.byteLength).toString("utf8");
  }
  return "";
}

export function socketAdapterStatus(config: LocalConfig): SocketStatus {
  const base = { connected: false, reconnects: 0, received: 0, acked: 0, failures: 0, hellos: 0 };
  if (!config.socketMode) return { ...base, requested: false, reason: "disabled" };
  if (config.socketModeUrl) {
    return isLoopbackUrl(config.socketModeUrl)
      ? { ...base, requested: true, reason: "local_ready" }
      : { ...base, requested: true, reason: "socket_url_rejected" };
  }
  if (isLoopbackUrl(config.slackApiBase)) return { ...base, requested: true, reason: "local_ready" };
  if (!config.allowLiveSocket) return { ...base, requested: true, reason: "live_socket_blocked" };
  return { ...base, requested: true, reason: "not_started" };
}

function defaultSleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function backoffMs(config: LocalConfig, attempt: number): number {
  const raw = config.socketReconnectBaseMs * 2 ** Math.max(0, attempt - 1);
  return Math.min(config.socketReconnectMaxMs, raw);
}

async function resolveSocketUrl(runtime: SocketRuntime, deps: SocketDeps): Promise<string | null> {
  const { config } = runtime;
  if (config.socketModeUrl) {
    return isLoopbackUrl(config.socketModeUrl) ? config.socketModeUrl : null;
  }
  const localApi = isLoopbackUrl(config.slackApiBase);
  if (!localApi && !config.allowLiveSocket) return null;
  const token = getSecret(runtime.secrets, "SLACK_APP_TOKEN");
  if (!token) return null;
  const fetchImpl = deps.fetchImpl ?? fetch;
  const timer = deadline(SLACK_API_TIMEOUT_MS);
  let payload: { ok?: boolean; url?: string };
  try {
    const response = await fetchImpl(`${config.slackApiBase}/apps.connections.open`, {
      method: "POST",
      headers: { authorization: `Bearer ${token}` },
      redirect: "error",
      signal: timer.signal,
    });
    const text = await readBoundedText(response, SLACK_API_MAX_BYTES);
    if (text === null) return null;
    payload = JSON.parse(text) as { ok?: boolean; url?: string };
  } finally {
    timer.clear();
  }
  if (!payload.ok || typeof payload.url !== "string" || payload.url.length === 0) return null;
  if (!localApi && !payload.url.startsWith("wss://")) return null;
  if (localApi && !isLoopbackUrl(payload.url.replace(/^ws/, "http"))) return null;
  return payload.url;
}

export function startSocketAdapter(runtime: SocketRuntime, deps: SocketDeps = {}): SocketHandle {
  const initial = socketAdapterStatus(runtime.config);
  const state = {
    stopped: false,
    connected: false,
    reason: initial.reason,
    reconnects: 0,
    received: 0,
    acked: 0,
    failures: 0,
    hellos: 0,
    socket: null as SocketLike | null,
    loop: null as Promise<void> | null,
    wake: null as (() => void) | null,
  };

  const status = (): SocketStatus => ({
    requested: runtime.config.socketMode,
    connected: state.connected,
    reason: state.reason,
    reconnects: state.reconnects,
    received: state.received,
    acked: state.acked,
    failures: state.failures,
    hellos: state.hellos,
  });

  if (!runtime.config.socketMode || initial.reason === "live_socket_blocked" || initial.reason === "socket_url_rejected") {
    logEvent("socket_adapter", { status: initial.reason });
    return { status, stop: async () => undefined };
  }

  const createSocket = deps.createSocket ?? ((url: string) => new WebSocket(url) as unknown as SocketLike);
  const sleep = deps.sleep ?? defaultSleep;
  const admission = createAdmission(runtime.ingress, {
    limit: runtime.config.socketInflightLimit,
    ackTimeoutMs: runtime.config.socketAckTimeoutMs,
    report: (kind) => {
      state.failures += 1;
      logEvent("socket_ingress", { status: kind });
    },
  });

  const waitBackoff = async (ms: number): Promise<void> => {
    await Promise.race([
      sleep(ms),
      new Promise<void>((resolve) => {
        state.wake = resolve;
      }),
    ]);
    state.wake = null;
  };

  const connectOnce = async (): Promise<void> => {
    let url: string | null = null;
    try {
      url = await resolveSocketUrl(runtime, deps);
    } catch {
      state.reason = "socket_url_unavailable";
      logEvent("socket_adapter", { status: state.reason });
      return;
    }
    if (!url) {
      state.reason = getSecret(runtime.secrets, "SLACK_APP_TOKEN") ? "socket_url_unavailable" : "missing_app_token";
      logEvent("socket_adapter", { status: state.reason });
      return;
    }

    await new Promise<void>((resolve) => {
      const socket = createSocket(url);
      state.socket = socket;
      let settled = false;
      const finish = () => {
        if (settled) return;
        settled = true;
        state.connected = false;
        resolve();
      };

      socket.addEventListener("open", () => {
        state.connected = true;
        state.reason = "connected";
        logEvent("socket_adapter", { status: "connected" });
      });

      socket.addEventListener("message", (event) => {
        const raw = frameText(event.data);
        let frame: SocketFrame;
        try {
          frame = JSON.parse(raw) as SocketFrame;
        } catch {
          return;
        }
        if (frame.type === "hello") {
          state.hellos += 1;
          logEvent("socket_adapter", { status: "hello" });
          return;
        }
        if (frame.type === "disconnect") {
          logEvent("socket_adapter", { status: `disconnect:${frame.reason ?? "unknown"}` });
          socket.close();
          return;
        }
        if (typeof frame.envelope_id !== "string" || frame.envelope_id.length === 0) return;
        const envelopeId = frame.envelope_id;
        const ack = async () => {
          socket.send(JSON.stringify({ envelope_id: envelopeId }));
          state.acked += 1;
        };
        if (frame.type !== "events_api") {
          // Slash commands and interactive payloads are not handled: ack and drop.
          void ack().catch(() => undefined);
          return;
        }
        state.received += 1;
        admission.admit(frame.payload, ack);
      });

      socket.addEventListener("close", finish);
      socket.addEventListener("error", () => {
        state.reason = "socket_error";
        socket.close();
      });
    });
  };

  state.loop = (async () => {
    let attempt = 0;
    while (!state.stopped) {
      await connectOnce();
      if (state.stopped) break;
      attempt += 1;
      state.reconnects += 1;
      state.reason = "reconnecting";
      logEvent("socket_adapter", { status: "reconnecting" });
      await waitBackoff(backoffMs(runtime.config, attempt));
    }
  })();

  return {
    status,
    async stop() {
      state.stopped = true;
      state.connected = false;
      state.reason = "stopped";
      state.wake?.();
      admission.stop();
      state.socket?.close();
      if (state.loop) await state.loop;
      await admission.drain();
    },
  };
}
