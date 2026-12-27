// Orchestrator configuration. Slack identity, allowlists and socket settings are
// parsed by the bot's own loader so both programs apply the same rules.
import { loadConfig, type LocalConfig } from "../../bot/src/config.ts";

export type OrchConfig = {
  slack: LocalConfig;
  mock: boolean;
  bots: Map<string, string>;
  botTokenDir: string;
  /** Who reads plain language, in order of preference. */
  supervisors: string[];
  alertChannelId: string;
  alertStepUsd: number;
  usagePollMs: number;
  tickMs: number;
  misfireGraceMs: number;
  maxItems: number;
  maxItemChars: number;
};

function positive(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  return value !== undefined && value.trim() !== "" && Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
}

// "claude=http://alice-claude:8811,…". Only compose service names or loopback:
// the service token must never be sent to an arbitrary host.
export function parseBots(value: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  for (const pair of (value ?? "").split(",").map((p) => p.trim()).filter(Boolean)) {
    const at = pair.indexOf("=");
    const alias = pair.slice(0, at);
    const url = pair.slice(at + 1);
    if (at < 1 || !/^[a-z][a-z0-9]{1,15}$/.test(alias) || !/^http:\/\/(alice-[a-z]{2,20}|127\.0\.0\.1):\d{2,5}$/.test(url) || map.has(alias)) throw new Error("invalid_bots");
    map.set(alias, url);
  }
  return map;
}

export function loadOrchConfig(env: NodeJS.ProcessEnv = process.env): OrchConfig {
  // The orchestrator never calls a model provider itself.
  const slack = loadConfig({ ...env, PORT: env.PORT ?? "8816", PROVIDER: "openai", PROVIDER_MOCK: "true", ALLOW_LIVE_PROVIDER: "false", ACCESS_PORT: "", DEV_QUEUE: "false", INTERNAL_DIR: "" });
  const mock = env.ORCH_MOCK !== "false";
  // Owner decision 2026-12-28: alerts go to the channel the bots already use.
  const alertChannelId = env.ALERT_CHANNEL_ID?.trim() || ([...slack.allowedChannels][0] ?? "");
  const bots = parseBots(env.BOTS);
  const supervisors = (env.SUPERVISORS?.trim() || "claude,grok,router").split(",").map((s) => s.trim()).filter(Boolean);
  if (new Set(supervisors).size !== supervisors.length || (env.SUPERVISORS?.trim() && supervisors.some((s) => !bots.has(s)))) throw new Error("invalid_supervisors");
  if (!mock && !slack.allowedChannels.has(alertChannelId)) throw new Error("alert_channel_not_allowed");
  return {
    slack,
    mock,
    bots,
    supervisors: supervisors.filter((s) => bots.has(s)),
    botTokenDir: env.BOT_TOKEN_DIR?.trim() || "/internal",
    alertChannelId,
    alertStepUsd: positive(env.ALERT_STEP_USD, 10),
    usagePollMs: positive(env.USAGE_POLL_MS, 15_000),
    tickMs: positive(env.TICK_MS, 1000),
    misfireGraceMs: positive(env.MISFIRE_GRACE_MIN, 10) * 60_000,
    maxItems: positive(env.BATCH_MAX_ITEMS, 500),
    maxItemChars: positive(env.BATCH_MAX_ITEM_CHARS, 90_000),
  };
}
