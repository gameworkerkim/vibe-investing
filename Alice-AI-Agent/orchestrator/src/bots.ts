// Client for the bots' internal API (bot/src/internal.ts).
import { readFileSync } from "node:fs";
import path from "node:path";
import { deadline, readBoundedText } from "../../bot/src/http-util.ts";
import type { OrchConfig } from "./config.ts";

export type BotStatus = {
  bot: string;
  provider: string;
  model: string;
  enabled: boolean;
  mock: boolean;
  live: boolean;
  queueDepth: number;
  dateKst: string;
  usage: { calls: number; tokens: number; spentUsd: number; reservedUsd: number; unknownAttempts: number };
  limits: { ceilingUsd: number | null; effectiveUsd: number | null; calls: number; tokens: number | null };
  budgetRefusedAt: number | null;
};
export type RunReply =
  | { kind: "running" }
  | { kind: "done"; text: string; model: string }
  | { kind: "failed"; errorClass: string }
  | { kind: "missing" }
  | { kind: "stopped" }
  | { kind: "rejected"; error: string }
  | { kind: "unreachable" };

export interface BotClient {
  status(alias: string): Promise<BotStatus>;
  setLimit(alias: string, usd: number): Promise<BotStatus>;
  startRun(alias: string, id: string, prompt: string): Promise<RunReply>;
  getRun(alias: string, id: string): Promise<RunReply>;
}

const TIMEOUT_MS = 10_000;
// A 128K-500K token answer can be a few megabytes of JSON.
const MAX_BYTES = 16 * 1024 * 1024;

function finite(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function checkStatus(raw: unknown): BotStatus {
  const s = raw as BotStatus | null;
  const okLimit = (v: unknown) => v === null || finite(v);
  if (!s || typeof s.model !== "string" || typeof s.provider !== "string" || typeof s.enabled !== "boolean" || !/^\d{4}-\d{2}-\d{2}$/.test(s.dateKst ?? "")) throw new Error("bad_status");
  if (!finite(s.usage?.spentUsd) || !finite(s.usage.calls) || !finite(s.usage.tokens) || !okLimit(s.limits?.ceilingUsd) || !okLimit(s.limits.effectiveUsd)) throw new Error("bad_status");
  return s;
}

function runReply(status: number, body: Record<string, unknown>): RunReply {
  if (status === 404) return { kind: "missing" };
  if (status === 503) return { kind: "stopped" };
  if (status >= 500) return { kind: "unreachable" };
  if (status >= 400) return { kind: "rejected", error: typeof body.error === "string" ? body.error.slice(0, 60) : `http_${status}` };
  if (body.state === "done" && typeof body.text === "string") return { kind: "done", text: body.text, model: String(body.model ?? "").slice(0, 120) };
  if (body.state === "failed") return { kind: "failed", errorClass: String(body.errorClass ?? "unknown").slice(0, 40) };
  return { kind: "running" };
}

export class HttpBotClient implements BotClient {
  private readonly config: OrchConfig;
  constructor(config: OrchConfig) {
    this.config = config;
  }

  private async call(alias: string, method: string, route: string, body?: unknown): Promise<{ status: number; body: Record<string, unknown> }> {
    const base = this.config.bots.get(alias);
    if (!base) throw new Error("unknown_bot");
    // Read every time: the bot may have been recreated with a new token.
    const token = readFileSync(path.join(this.config.botTokenDir, alias, "service.token"), "utf8").trim();
    if (!/^[a-f0-9]{64}$/.test(token)) throw new Error("bad_token_file");
    const timer = deadline(TIMEOUT_MS);
    try {
      const res = await fetch(`${base}/internal/v1/${route}`, {
        method,
        headers: { "x-alice-service-token": token, "content-type": "application/json" },
        ...(body === undefined ? {} : { body: JSON.stringify(body) }),
        redirect: "error",
        signal: timer.signal,
      });
      const text = await readBoundedText(res, MAX_BYTES);
      if (text === null) throw new Error("too_large");
      return { status: res.status, body: JSON.parse(text) as Record<string, unknown> };
    } finally {
      timer.clear();
    }
  }

  async status(alias: string): Promise<BotStatus> {
    const r = await this.call(alias, "GET", "status");
    if (r.status !== 200) throw new Error(`http_${r.status}`);
    return checkStatus(r.body);
  }
  async setLimit(alias: string, usd: number): Promise<BotStatus> {
    const r = await this.call(alias, "POST", "limits", { dailyBudgetUsd: usd });
    if (r.status !== 200) throw new Error(`http_${r.status}`);
    return checkStatus(r.body);
  }
  async startRun(alias: string, id: string, prompt: string): Promise<RunReply> {
    try {
      const r = await this.call(alias, "POST", "runs", { id, prompt });
      return r.status === 401 ? { kind: "unreachable" } : runReply(r.status, r.body);
    } catch {
      return { kind: "unreachable" };
    }
  }
  async getRun(alias: string, id: string): Promise<RunReply> {
    try {
      const r = await this.call(alias, "GET", `runs/${id}`);
      return r.status === 401 ? { kind: "unreachable" } : runReply(r.status, r.body);
    } catch {
      return { kind: "unreachable" };
    }
  }
}

/** ORCH_MOCK=true: no network, no cost. Answers echo the prompt. */
export class MockBotClient implements BotClient {
  readonly states = new Map<string, BotStatus>();
  readonly runs = new Map<string, RunReply>();
  constructor(aliases: Iterable<string>, dateKst: () => string) {
    for (const alias of aliases) {
      this.states.set(alias, {
        bot: `Mock-${alias}`, provider: alias, model: `mock-${alias}`, enabled: true, mock: true, live: false, queueDepth: 0,
        get dateKst() { return dateKst(); },
        usage: { calls: 0, tokens: 0, spentUsd: 0, reservedUsd: 0, unknownAttempts: 0 },
        limits: { ceilingUsd: 100, effectiveUsd: 100, calls: 500, tokens: 20_000_000 },
        budgetRefusedAt: null,
      });
    }
  }
  async status(alias: string): Promise<BotStatus> {
    const s = this.states.get(alias);
    if (!s) throw new Error("unreachable");
    return structuredClone({ ...s, dateKst: s.dateKst });
  }
  async setLimit(alias: string, usd: number): Promise<BotStatus> {
    const s = this.states.get(alias);
    if (!s) throw new Error("unreachable");
    s.limits.effectiveUsd = Math.min(usd, s.limits.ceilingUsd ?? usd);
    return this.status(alias);
  }
  async startRun(alias: string, id: string, prompt: string): Promise<RunReply> {
    if (!this.runs.has(id)) this.runs.set(id, { kind: "done", text: prompt.startsWith("ALICE_INTENT_V1") ? JSON.stringify({ actions: [], reply: "[모의] 자연어 요청을 받았습니다. 실제 해석은 실연결 모드에서 합니다." }) : `[모의] ${prompt.slice(0, 200)}`, model: `mock-${alias}` });
    return { kind: "running" };
  }
  async getRun(_alias: string, id: string): Promise<RunReply> {
    return this.runs.get(id) ?? { kind: "missing" };
  }
}
