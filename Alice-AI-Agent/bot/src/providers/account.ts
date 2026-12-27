// Provider account checks for the key dashboard: key validity and, where the
// provider exposes it to an ordinary API key, balance/usage. Every check is a
// single GET with the key in the Authorization header, never logged, and is
// only reachable from the loopback admin page when ALLOW_LIVE_KEY_CHECK=true.
import type { LocalConfig, ProviderId } from "../config.ts";
import { readBoundedText } from "../http-util.ts";
import type { ErrorClass } from "../types.ts";

export type AccountCheck =
  | {
      ok: true;
      provider: ProviderId;
      // "validity" means the key worked but the provider exposes no balance to it.
      kind: "balance" | "validity";
      balanceUsd?: number | null;
      usageUsd?: number | null;
      limitUsd?: number | null;
      note?: string;
    }
  | { ok: false; provider: ProviderId; errorClass: ErrorClass; httpStatus?: number };

type Probe = {
  path: string;
  // Parses a 2xx payload into balance fields.
  parse(payload: unknown): Omit<Extract<AccountCheck, { ok: true }>, "ok" | "provider">;
};

const number = (value: unknown): number | null => (typeof value === "number" && Number.isFinite(value) ? value : null);

// What each provider exposes to a plain API key. Anthropic, OpenAI and
// OpenGateway publish cost data only through admin/organization APIs or their
// consoles, so a model listing is the strongest check possible with the bot key.
export const PROBES: Record<ProviderId, Probe> = {
  claude: {
    path: "/models?limit=1",
    parse: () => ({ kind: "validity", note: "Anthropic은 잔액을 일반 API 키에 노출하지 않습니다. 콘솔(Usage) 또는 Admin API 키가 필요합니다." }),
  },
  openai: {
    path: "/models",
    parse: () => ({ kind: "validity", note: "OpenAI 잔액·사용량은 조직 Admin 키의 /organization/costs 로만 조회됩니다." }),
  },
  grok: {
    path: "/api-key",
    parse: () => ({ kind: "validity", note: "xAI는 키 정보(권한·상태)만 반환합니다. 크레딧은 콘솔에서 확인합니다." }),
  },
  opengateway: {
    path: "/models",
    parse: () => ({ kind: "validity", note: "OpenGateway 잔액 API는 확인되지 않았습니다. 모델 목록 조회로 키 유효성만 확인합니다." }),
  },
  openrouter: {
    path: "/key",
    parse: (payload) => {
      const data = (payload as { data?: { usage?: unknown; limit?: unknown; limit_remaining?: unknown } } | null)?.data ?? {};
      const usage = number(data.usage);
      const limit = number(data.limit);
      const remaining = number(data.limit_remaining);
      return {
        kind: "balance",
        usageUsd: usage,
        limitUsd: limit,
        balanceUsd: remaining ?? (limit !== null && usage !== null ? limit - usage : null),
      };
    },
  },
};

function classify(status: number): ErrorClass {
  if (status === 401) return "auth";
  if (status === 403) return "permission";
  if (status === 402) return "balance";
  if (status === 429) return "rate_limit";
  if (status >= 500) return "transient";
  return "invalid";
}

export async function checkAccount(options: {
  config: LocalConfig;
  provider: ProviderId;
  apiKey: string;
  apiBase: string;
  fetchImpl?: typeof fetch;
}): Promise<AccountCheck> {
  const { provider } = options;
  if (!options.config.allowLiveKeyCheck) return { ok: false, provider, errorClass: "config" };
  if (!options.apiKey) return { ok: false, provider, errorClass: "auth" };
  const probe = PROBES[provider];
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), Math.min(options.config.providerTimeoutMs, 15000));
  try {
    const response = await (options.fetchImpl ?? fetch)(`${options.apiBase}${probe.path}`, {
      method: "GET",
      headers: { authorization: `Bearer ${options.apiKey}`, accept: "application/json", "anthropic-version": "2026-10-21" },
      redirect: "error",
      signal: controller.signal,
    });
    if (!response.ok) {
      await response.body?.cancel().catch(() => undefined);
      return { ok: false, provider, errorClass: classify(response.status), httpStatus: response.status };
    }
    let payload: unknown = null;
    try {
      const text = await readBoundedText(response, 1_000_000);
      if (text === null) return { ok: false, provider, errorClass: "invalid", httpStatus: response.status };
      payload = text ? JSON.parse(text) : null;
    } catch {
      return { ok: false, provider, errorClass: "invalid", httpStatus: response.status };
    }
    return { ok: true, provider, ...probe.parse(payload) };
  } catch {
    return { ok: false, provider, errorClass: "transient" };
  } finally {
    clearTimeout(timer);
  }
}
