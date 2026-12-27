// `!price` — on-demand price lookup over the two public, keyless model
// catalogs (OpenRouter, OpenGateway) for the model families the user cares
// about, with a deal alert when a model is discounted against its list price
// or a premium family drops under the alert thresholds. Nothing here calls a
// paid endpoint, sends a key, or runs on a timer: only the Slack command
// triggers a fetch, and results are cached per source for PRICE_CACHE_MIN.
import type { LocalConfig } from "./config.ts";
import { readBoundedText } from "./http-util.ts";
import { logEvent } from "./log.ts";

export type PriceSource = "openrouter" | "opengateway";
export type Family = "claude" | "gpt" | "deepseek" | "qwen" | "kimi";
export const FAMILIES: Family[] = ["claude", "gpt", "deepseek", "qwen", "kimi"];

export type PricedModel = {
  source: PriceSource;
  id: string;
  family: Family;
  inputPer1M: number;
  outputPer1M: number;
  listInputPer1M: number | null;
  listOutputPer1M: number | null;
  discountPercent: number | null;
  until: string | null; // ISO, when the current price ends (OpenGateway)
};

export type Catalog = { source: PriceSource; fetchedAt: number; models: PricedModel[] };

const SOURCE_URL: Record<PriceSource, string> = {
  openrouter: "https://openrouter.ai/api/v1/models",
  opengateway: "https://apis.opengateway.ai/v1/models",
};
const SOURCE_LABEL: Record<PriceSource, string> = { openrouter: "OR", opengateway: "OG" };
const MAX_BYTES = 4 * 1024 * 1024;
const TIMEOUT_MS = 8000;
// Per-token USD string -> USD per 1M tokens, or null for free/absent/garbage.
function per1M(value: unknown): number | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return null;
  return n * 1_000_000;
}

const FAMILY_RX: Array<[Family, RegExp]> = [
  ["claude", /(^|\/)claude[-.]/i],
  ["gpt", /(^|\/)(gpt-|o[1-9](-|$)|chatgpt)/i],
  ["deepseek", /(^|\/)deepseek/i],
  ["qwen", /(^|\/)(qwen|qwq)/i],
  ["kimi", /(^|\/)kimi/i],
];
// Non-chat or variant ids we never recommend for a chat bot.
// gpt-oss is OpenAI's open-weight line, not ChatGPT; the user asked for ChatGPT prices.
const SKIP_ID = /(embed|whisper|tts|audio|image|dall-e|sora|vision-only|rerank|moderation|realtime|transcribe|gpt-oss|:batch$|:tee$|:free$|:extended$|:nitro$|:thinking$|-batch$)/i;

export function familyOf(id: string): Family | null {
  for (const [family, rx] of FAMILY_RX) if (rx.test(id)) return family;
  return null;
}

type Raw = Record<string, unknown>;

export function parseCatalog(source: PriceSource, payload: unknown, fetchedAt: number): Catalog {
  const data = (payload as { data?: unknown } | null)?.data;
  const models: PricedModel[] = [];
  if (Array.isArray(data)) {
    for (const raw of data as Raw[]) {
      // "~vendor/model-latest" are OpenRouter rolling aliases; show the concrete id instead.
      if (typeof raw?.id !== "string" || raw.id.length > 128 || raw.id.startsWith("~") || SKIP_ID.test(raw.id)) continue;
      const family = familyOf(raw.id);
      if (!family) continue;
      if (source === "opengateway" && raw.status !== undefined && raw.status !== "active") continue;
      const outputs = (raw.modalities as { output?: unknown } | undefined)?.output;
      if (Array.isArray(outputs) && !outputs.includes("text")) continue;
      const arch = (raw.architecture as { modality?: unknown } | undefined)?.modality;
      if (typeof arch === "string" && !/->text$/.test(arch)) continue;
      const pricing = (raw.pricing ?? {}) as Raw;
      const input = per1M(pricing.prompt);
      const output = per1M(pricing.completion);
      if (input === null || output === null || (input === 0 && output === 0)) continue;
      const list = (pricing.list ?? null) as Raw | null;
      const listInput = list ? per1M(list.prompt) : null;
      const listOutput = list ? per1M(list.completion) : null;
      const pct = pricing.discount_percent !== undefined ? Number(pricing.discount_percent) : NaN;
      let discount: number | null = Number.isFinite(pct) && pct > 0 ? pct : null;
      if (discount === null && listInput !== null && listInput > input) discount = Math.round((1 - input / listInput) * 100);
      models.push({
        source,
        id: raw.id,
        family,
        inputPer1M: input,
        outputPer1M: output,
        listInputPer1M: listInput,
        listOutputPer1M: listOutput,
        discountPercent: discount,
        until: typeof pricing.until === "string" && /^\d{4}-\d{2}-\d{2}T/.test(pricing.until) ? pricing.until : null,
      });
    }
  }
  return { source, fetchedAt, models };
}

export class PriceCache {
  private cache = new Map<PriceSource, Catalog>();
  private readonly fetchImpl: typeof fetch;
  private readonly now: () => number;
  constructor(fetchImpl: typeof fetch = fetch, now: () => number = () => Date.now()) {
    this.fetchImpl = fetchImpl;
    this.now = now;
  }

  async get(source: PriceSource, ttlMs: number): Promise<Catalog | null> {
    const cached = this.cache.get(source);
    if (cached && this.now() - cached.fetchedAt < ttlMs) return cached;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
    try {
      const response = await this.fetchImpl(SOURCE_URL[source], {
        method: "GET",
        headers: { accept: "application/json" },
        redirect: "error",
        signal: controller.signal,
      });
      if (response.status !== 200) {
        await response.body?.cancel().catch(() => undefined);
        logEvent("price_fetch_failed", { status: `${source}:${response.status}` });
        return cached ?? null;
      }
      const text = await readBoundedText(response, MAX_BYTES);
      if (text === null) {
        logEvent("price_fetch_failed", { status: `${source}:too_large` });
        return cached ?? null;
      }
      const catalog = parseCatalog(source, JSON.parse(text), this.now());
      this.cache.set(source, catalog);
      logEvent("price_fetch", { status: `${source}:${catalog.models.length}` });
      return catalog;
    } catch {
      logEvent("price_fetch_failed", { status: `${source}:error` });
      return cached ?? null;
    } finally {
      clearTimeout(timer);
    }
  }
}

// One shared cache per process; tests construct their own.
let shared: PriceCache | null = null;
export function sharedPriceCache(): PriceCache {
  if (!shared) shared = new PriceCache();
  return shared;
}

const fmt = (usd: number): string => (usd >= 10 ? usd.toFixed(1) : usd >= 1 ? usd.toFixed(2) : usd >= 0.01 ? usd.toFixed(3) : usd.toFixed(4));
const pair = (m: { inputPer1M: number; outputPer1M: number }): string => `${fmt(m.inputPer1M)}/${fmt(m.outputPer1M)}`;
const kst = (iso: string): string => {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  const k = new Date(d.getTime() + 9 * 3600 * 1000);
  return `${String(k.getUTCMonth() + 1).padStart(2, "0")}-${String(k.getUTCDate()).padStart(2, "0")} ${String(k.getUTCHours()).padStart(2, "0")}:${String(k.getUTCMinutes()).padStart(2, "0")} KST`;
};
const byPrice = (a: PricedModel, b: PricedModel): number => a.inputPer1M + a.outputPer1M / 4 - (b.inputPer1M + b.outputPer1M / 4) || a.id.localeCompare(b.id);

// A "deal": discounted ≥ PRICE_ALERT_MIN_DISCOUNT against list, or a premium
// family (claude/gpt) at or under both alert thresholds.
export function isDeal(m: PricedModel, config: LocalConfig): boolean {
  if (m.discountPercent !== null && m.discountPercent >= config.priceAlertMinDiscount) return true;
  if ((m.family === "claude" || m.family === "gpt") && m.inputPer1M <= config.priceAlertInputUsdPer1M && m.outputPer1M <= config.priceAlertOutputUsdPer1M) return true;
  return false;
}

function dealLine(m: PricedModel): string {
  const bits = [`${SOURCE_LABEL[m.source]} ${m.id} ${pair(m)}`];
  if (m.listInputPer1M !== null && m.listOutputPer1M !== null && (m.listInputPer1M > m.inputPer1M || m.listOutputPer1M > m.outputPer1M)) {
    bits.push(`정가 ${fmt(m.listInputPer1M)}/${fmt(m.listOutputPer1M)}`);
  }
  if (m.discountPercent !== null) bits.push(`-${m.discountPercent}%`);
  if (m.until) bits.push(`${kst(m.until)}까지`);
  return `• ${bits.join(" · ")}`;
}

export function parseFamilyArg(arg: string | undefined): Family | "all" | null {
  const word = (arg ?? "").trim().toLowerCase();
  if (word === "" || word === "all" || word === "전체") return "all";
  const alias: Record<string, Family> = { claude: "claude", anthropic: "claude", gpt: "gpt", openai: "gpt", chatgpt: "gpt", deepseek: "deepseek", qwen: "qwen", kimi: "kimi", moonshot: "kimi" };
  return alias[word] ?? null;
}

export function priceReport(catalogs: Array<Catalog | null>, config: LocalConfig, filter: Family | "all", nowMs: number): string {
  const live = catalogs.filter((c): c is Catalog => c !== null);
  const failed = (["openrouter", "opengateway"] as PriceSource[]).filter((s) => !live.some((c) => c.source === s));
  const all = live.flatMap((c) => c.models);
  const families = filter === "all" ? (["claude", "gpt", "deepseek", "qwen"] as Family[]) : [filter];
  const perSource = filter === "all" ? 1 : 4;
  const lines: string[] = [`모델 가격 (USD / 1M 토큰, 입력/출력) · 출처 OR=OpenRouter OG=OpenGateway · 조회 ${kst(new Date(nowMs).toISOString())}`];
  const deals = all.filter((m) => isDeal(m, config) && (filter === "all" || m.family === filter)).sort(byPrice).slice(0, 6);
  lines.push(deals.length ? `🔔 할인·저가 알림 (${deals.length})` : "🔔 할인·저가 알림: 해당 없음");
  for (const d of deals) lines.push(dealLine(d));
  for (const family of families) {
    const rows: string[] = [];
    for (const source of ["openrouter", "opengateway"] as PriceSource[]) {
      const picks = all.filter((m) => m.family === family && m.source === source).sort(byPrice).slice(0, perSource);
      for (const p of picks) rows.push(`${SOURCE_LABEL[source]} ${p.id} ${pair(p)}${p.discountPercent !== null ? ` (-${p.discountPercent}%)` : ""}`);
    }
    lines.push(`${family}: ${rows.length ? rows.join(" | ") : "없음"}`);
  }
  if (config.inputUsdPer1M !== null && config.outputUsdPer1M !== null) {
    lines.push(`이 봇(${config.provider} ${config.model || "-"}): ${fmt(config.inputUsdPer1M)}/${fmt(config.outputUsdPer1M)} (설정값)`);
  }
  if (failed.length) lines.push(`조회 실패: ${failed.join(", ")} (캐시 없음)`);
  lines.push(`캐시 ${config.priceCacheMin}분 · 명령으로만 조회 · 할인 기준 -${config.priceAlertMinDiscount}% 또는 claude/gpt ≤ ${fmt(config.priceAlertInputUsdPer1M)}/${fmt(config.priceAlertOutputUsdPer1M)}`);
  const text = lines.join("\n");
  return text.length > 3500 ? `${text.slice(0, 3480)}…` : text;
}

export async function priceCommand(config: LocalConfig, filter: Family | "all", cache: PriceCache, nowMs: number): Promise<string> {
  if (!config.priceLookup) return "가격 조회가 꺼져 있습니다 (PRICE_LOOKUP=false).";
  const ttl = config.priceCacheMin * 60 * 1000;
  const [or, og] = await Promise.all([cache.get("openrouter", ttl), cache.get("opengateway", ttl)]);
  return priceReport([or, og], config, filter, nowMs);
}
