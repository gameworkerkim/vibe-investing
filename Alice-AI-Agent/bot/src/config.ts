// Alice bot runtime configuration. One container = one provider = one Slack app.
export const PROVIDER_IDS = ["claude", "grok", "opengateway", "openrouter", "openai"] as const;
export type ProviderId = (typeof PROVIDER_IDS)[number];

export const DEFAULT_API_BASE: Record<ProviderId, string> = {
  claude: "https://api.anthropic.com/v1",
  grok: "https://api.grok.com/v1",
  opengateway: "https://apis.opengateway.ai/v1",
  openrouter: "https://openrouter.ai/api/v1",
  openai: "https://api.openai.com/v1",
};

export const DEFAULT_ROLE_NAME: Record<ProviderId, string> = {
  claude: "develop",
  grok: "research",
  opengateway: "verify",
  openrouter: "review",
  openai: "coordinate",
};

export type SocketTransport = "ws" | "sdk";

export type LocalConfig = {
  host: string;
  port: number;
  dataDir: string;
  backupDir: string;
  backupKeep: number;
  botName: string;
  provider: ProviderId;
  roleName: string;
  roleFile: string;
  model: string;
  providerMock: boolean;
  allowLiveProvider: boolean;
  providerApiBase: string;
  botEnabled: boolean;
  socketMode: boolean;
  socketTransport: SocketTransport;
  allowLiveSocket: boolean;
  socketModeUrl: string;
  socketReconnectBaseMs: number;
  socketReconnectMaxMs: number;
  socketInflightLimit: number;
  socketAckTimeoutMs: number;
  slackPost: boolean;
  allowLiveKeyCheck: boolean;
  allowLocalModelSubstitute: boolean;
  slackApiBase: string;
  maxSlackChars: number;
  teamId: string;
  appId: string;
  botUserId: string;
  allowedChannels: Set<string>;
  allowedUsers: Set<string>;
  adminUserIds: Set<string>;
  // provider id or bot alias -> Slack user id of that bot, for !handoff mentions
  handoffTargets: Map<string, string>;
  // Slack bot_ids whose messages this bot accepts as handoff jobs (never commands)
  handoffAcceptBotIds: Set<string>;
  localUserId: string;
  localChannelId: string;
  // D8 remote admin listener (Cloudflare Access). null = no remote listener.
  accessPort: number | null;
  accessTeamDomain: string;
  accessAud: string;
  accessAllowedEmails: Set<string>;
  // `!price`: keyless catalog lookup on command only.
  priceLookup: boolean;
  priceCacheMin: number;
  priceAlertMinDiscount: number;
  priceAlertInputUsdPer1M: number;
  priceAlertOutputUsdPer1M: number;
  inputUsdPer1M: number | null;
  outputUsdPer1M: number | null;
  dailyBudgetUsd: number | null;
  dailyTokenLimit: number | null;
  maxInputChars: number;
  // Output ceiling used for the budget reservation. With outputUnlimited it is
  // the model's own maximum (MODEL_MAX_OUTPUT_TOKENS) and is sent only to
  // providers whose API requires a value.
  maxOutputTokens: number;
  outputUnlimited: boolean;
  userPerMinuteLimit: number;
  dailyCallLimit: number;
  contextPairs: number;
  contextTtlMs: number;
  dedupTtlMs: number;
  lockTtlMs: number;
  noticeCooldownMs: number;
  maxBodyBytes: number;
  maxQueueAttempts: number;
  queueLeaseMs: number;
  retryBaseMs: number;
  providerTimeoutMs: number;
  providerMaxResponseBytes: number;
  // D12/P2 `!dev`: only the bot with DEV_QUEUE=true accepts delegation.
  devQueue: boolean;
  devRepos: Map<string, string>;
  devAgents: Set<string>;
  devDailyJobs: number;
  devMaxRunning: number;
  devJobTimeoutMin: number;
  // Internal API for the Alice orchestrator. Empty = the routes do not exist.
  internalDir: string;
  internalMaxInputChars: number;
};

// "vibe=https://github.com/owner/repo,cti=https://github.com/owner/other" -> Map.
// Only https://github.com/<owner>/<repo> is accepted; alias [a-z0-9-]{1,32}.
function parseDevRepos(value: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!value) return map;
  for (const pair of value.split(",")) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const index = trimmed.indexOf("=");
    const alias = index > 0 ? trimmed.slice(0, index).trim().toLowerCase() : "";
    const url = index > 0 ? trimmed.slice(index + 1).trim().replace(/\.git$/, "") : "";
    if (!/^[a-z0-9-]{1,32}$/.test(alias) || !/^https:\/\/github\.com\/[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(url)) {
      throw new Error("invalid_dev_repos");
    }
    map.set(alias, url);
  }
  return map;
}

function parseDevAgents(value: string | undefined): Set<string> {
  const allowed = new Set(["echo", "claude", "opencode", "codex"]);
  const set = new Set<string>();
  for (const item of (value ?? "echo").split(",")) {
    const name = item.trim().toLowerCase();
    if (!name) continue;
    if (!allowed.has(name)) throw new Error("invalid_dev_agents");
    set.add(name);
  }
  return set;
}

// "grok=U123,claude=U456" -> Map. Keys lower-cased; malformed pairs rejected.
function parsePairs(value: string | undefined): Map<string, string> {
  const map = new Map<string, string>();
  if (!value) return map;
  for (const pair of value.split(",")) {
    const trimmed = pair.trim();
    if (!trimmed) continue;
    const [key, id] = trimmed.split("=").map((part) => part.trim());
    if (!key || !id || !/^[UWB][A-Z0-9]{2,31}$/.test(id)) throw new Error("invalid_handoff_targets");
    map.set(key.toLowerCase(), id);
  }
  return map;
}

function parseList(value: string | undefined): Set<string> {
  if (!value) return new Set();
  return new Set(
    value
      .split(",")
      .map((item) => item.trim())
      .filter((item) => item.length > 0),
  );
}

// ACCESS_PORT unset/empty -> no remote listener. "0" -> ephemeral (tests only).
function parseAccessPort(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value.trim());
  if (!Number.isInteger(parsed) || parsed < 0 || parsed > 65535) throw new Error("invalid_access_port");
  return parsed;
}

function parseTeamDomain(value: string | undefined): string {
  const domain = (value ?? "").trim().toLowerCase();
  if (!domain) return "";
  if (!/^[a-z0-9][a-z0-9-]{0,62}\.cloudflareaccess\.com$/.test(domain)) throw new Error("invalid_access_team_domain");
  return domain;
}

function parseAud(value: string | undefined): string {
  const aud = (value ?? "").trim();
  if (!aud) return "";
  if (!/^[a-f0-9]{32,128}$/.test(aud)) throw new Error("invalid_access_aud");
  return aud;
}

function parsePositiveInt(value: string | undefined, fallback: number): number {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed <= 0) return fallback;
  return Math.floor(parsed);
}

function parseOptionalNumber(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0) return null;
  return parsed;
}

function flag(value: string | undefined, fallback: boolean): boolean {
  if (value === undefined || value.trim() === "") return fallback;
  return value === "true";
}

function first(...values: Array<string | undefined>): string | undefined {
  for (const value of values) if (value !== undefined && value.trim() !== "") return value;
  return undefined;
}

export function parseProvider(value: string | undefined): ProviderId {
  const id = (value ?? "").trim().toLowerCase();
  if ((PROVIDER_IDS as readonly string[]).includes(id)) return id as ProviderId;
  throw new Error("invalid_provider");
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): LocalConfig {
  const host = env.HOST?.trim() || "127.0.0.1";
  const provider = parseProvider(env.PROVIDER ?? "openai");
  const transport = (env.SOCKET_TRANSPORT ?? "ws").trim().toLowerCase();
  if (transport !== "ws" && transport !== "sdk") throw new Error("invalid_socket_transport");
  // An explicitly empty MODEL stays empty so paidConfigReady fails closed; only an
  // absent variable falls back to the mock placeholder.
  const model = env.MODEL ?? env.OPENAI_MODEL;
  // MAX_OUTPUT_TOKENS=unlimited: no ceiling of ours. The reservation still needs
  // an upper bound, so the model maximum must be stated; without it the hard cap
  // is not established and live calls stay closed.
  const outputUnlimited = (env.MAX_OUTPUT_TOKENS ?? "").trim().toLowerCase() === "unlimited";
  const maxOutputTokens = outputUnlimited ? parsePositiveInt(env.MODEL_MAX_OUTPUT_TOKENS, 0) : parsePositiveInt(env.MAX_OUTPUT_TOKENS, 1200);
  const providerTimeoutMs = parsePositiveInt(env.PROVIDER_TIMEOUT_MS, 60 * 1000);
  // A job may try the provider three times under one lock. Longer provider
  // timeouts must stretch the lock and the queue lease with them, or a slow
  // answer would lose its own job and be paid for twice.
  const holdMs = providerTimeoutMs > 60 * 1000 ? 3 * (providerTimeoutMs + 60 * 1000) + 60 * 1000 : 60 * 1000;
  return {
    host,
    port: env.PORT === "0" ? 0 : parsePositiveInt(env.PORT, 8811),
    dataDir: env.DATA_DIR?.trim() || "./data",
    // D9: timestamped SQLite + secrets.enc copies; the data key is never included.
    backupDir: env.BACKUP_DIR?.trim() || `${env.DATA_DIR?.trim() || "./data"}/backups`,
    backupKeep: parsePositiveInt(env.BACKUP_KEEP, 7),
    botName: env.BOT_NAME?.trim() || `Alice-${provider}`,
    provider,
    roleName: env.ROLE_NAME?.trim() || DEFAULT_ROLE_NAME[provider],
    roleFile: env.ROLE_FILE?.trim() || "",
    model: model === undefined ? "mock-model" : model.trim(), // explicit empty string stays empty (fails closed)
    providerMock: flag(first(env.PROVIDER_MOCK, env.OPENAI_MOCK), true),
    allowLiveProvider: flag(env.ALLOW_LIVE_PROVIDER, false),
    providerApiBase:
      first(env.PROVIDER_API_BASE, provider === "openai" ? env.OPENAI_API_BASE : undefined)?.trim() ||
      DEFAULT_API_BASE[provider],
    botEnabled: flag(env.BOT_ENABLED, false),
    socketMode: flag(env.SOCKET_MODE, false),
    socketTransport: transport,
    allowLiveSocket: flag(env.ALLOW_LIVE_SOCKET, false),
    socketModeUrl: env.SOCKET_MODE_URL?.trim() || "",
    socketReconnectBaseMs: parsePositiveInt(env.SOCKET_RECONNECT_BASE_MS, 500),
    socketReconnectMaxMs: parsePositiveInt(env.SOCKET_RECONNECT_MAX_MS, 8000),
    socketInflightLimit: parsePositiveInt(env.SOCKET_INFLIGHT_LIMIT, 32),
    socketAckTimeoutMs: parsePositiveInt(env.SOCKET_ACK_TIMEOUT_MS, 2000),
    slackPost: flag(env.SLACK_POST, false),
    allowLiveKeyCheck: flag(env.ALLOW_LIVE_KEY_CHECK, false),
    allowLocalModelSubstitute: flag(env.ALLOW_LOCAL_MODEL_SUBSTITUTE, false),
    slackApiBase: env.SLACK_API_BASE?.trim() || "https://slack.com/api",
    maxSlackChars: parsePositiveInt(env.MAX_SLACK_CHARS, 2800),
    teamId: env.SLACK_TEAM_ID?.trim() || "TLOCAL",
    appId: env.SLACK_APP_ID?.trim() || "ALOCAL",
    botUserId: env.BOT_USER_ID?.trim() || "UBOTLOCAL",
    allowedChannels: parseList(env.ALLOWED_CHANNEL_IDS || "CLOCAL"),
    allowedUsers: parseList(env.ALLOWED_USER_IDS || "ULOCAL"),
    adminUserIds: parseList(env.ADMIN_USER_IDS || ""),
    handoffTargets: parsePairs(env.HANDOFF_TARGETS || ""),
    handoffAcceptBotIds: parseList(env.HANDOFF_ACCEPT_BOT_IDS || ""),
    localUserId: env.LOCAL_USER_ID?.trim() || "ULOCAL",
    localChannelId: env.LOCAL_CHANNEL_ID?.trim() || "CLOCAL",
    accessPort: parseAccessPort(env.ACCESS_PORT),
    accessTeamDomain: parseTeamDomain(env.ACCESS_TEAM_DOMAIN),
    accessAud: parseAud(env.ACCESS_AUD),
    accessAllowedEmails: new Set([...parseList(env.ACCESS_ALLOWED_EMAILS || "")].map((e) => e.toLowerCase())),
    priceLookup: flag(env.PRICE_LOOKUP, true),
    priceCacheMin: parsePositiveInt(env.PRICE_CACHE_MIN, 60),
    priceAlertMinDiscount: parsePositiveInt(env.PRICE_ALERT_MIN_DISCOUNT, 30),
    priceAlertInputUsdPer1M: parseOptionalNumber(env.PRICE_ALERT_INPUT_USD_PER_1M) ?? 1,
    priceAlertOutputUsdPer1M: parseOptionalNumber(env.PRICE_ALERT_OUTPUT_USD_PER_1M) ?? 4,
    inputUsdPer1M: parseOptionalNumber(first(env.INPUT_USD_PER_1M, env.OPENAI_INPUT_USD_PER_1M)),
    outputUsdPer1M: parseOptionalNumber(first(env.OUTPUT_USD_PER_1M, env.OPENAI_OUTPUT_USD_PER_1M)),
    dailyBudgetUsd: parseOptionalNumber(env.DAILY_BUDGET_USD),
    dailyTokenLimit: parseOptionalNumber(env.DAILY_TOKEN_LIMIT),
    maxInputChars: parsePositiveInt(env.MAX_INPUT_CHARS, 3000),
    maxOutputTokens,
    outputUnlimited,
    userPerMinuteLimit: parsePositiveInt(env.USER_PER_MINUTE_LIMIT, 5),
    dailyCallLimit: parsePositiveInt(env.DAILY_CALL_LIMIT, 50),
    contextPairs: 3,
    contextTtlMs: 24 * 60 * 60 * 1000,
    dedupTtlMs: 7 * 24 * 60 * 60 * 1000,
    lockTtlMs: holdMs,
    noticeCooldownMs: 10 * 60 * 1000,
    maxBodyBytes: 32 * 1024,
    maxQueueAttempts: parsePositiveInt(env.MAX_QUEUE_ATTEMPTS, 5),
    queueLeaseMs: parsePositiveInt(env.QUEUE_LEASE_MS, holdMs),
    retryBaseMs: 200,
    providerTimeoutMs,
    providerMaxResponseBytes: parsePositiveInt(env.PROVIDER_MAX_RESPONSE_BYTES, 8 * 1024 * 1024),
    devQueue: env.DEV_QUEUE === "true",
    devRepos: parseDevRepos(env.DEV_REPOS),
    devAgents: parseDevAgents(env.DEV_AGENTS),
    devDailyJobs: parsePositiveInt(env.DEV_DAILY_JOBS, 100),
    devMaxRunning: parsePositiveInt(env.DEV_MAX_RUNNING, 10),
    devJobTimeoutMin: parsePositiveInt(env.DEV_JOB_TIMEOUT_MIN, 30),
    internalDir: env.INTERNAL_DIR?.trim() || "",
    internalMaxInputChars: parsePositiveInt(env.INTERNAL_MAX_INPUT_CHARS, 100_000),
  };
}

export function paidConfigReady(config: LocalConfig): boolean {
  return (
    config.model.length > 0 &&
    config.inputUsdPer1M !== null &&
    config.inputUsdPer1M > 0 &&
    config.outputUsdPer1M !== null &&
    config.outputUsdPer1M > 0 &&
    config.dailyBudgetUsd !== null &&
    config.dailyBudgetUsd > 0 &&
    config.dailyTokenLimit !== null &&
    config.dailyTokenLimit > 0
  );
}

// The hard cap is the per-attempt reservation in budget.ts: a conservative
// input bound plus maxOutputTokens, which every adapter sends to the provider
// as its output ceiling. It is only established when prices and limits exist.
export function hardCapEstablished(config: LocalConfig): boolean {
  return paidConfigReady(config) && Number.isSafeInteger(config.maxOutputTokens) && config.maxOutputTokens > 0;
}

// Live provider calls need three independent switches: mock off, an explicit
// operator flag, and an established hard cap. Any one missing fails closed.
export function liveCallsAllowed(config: LocalConfig): boolean {
  return !config.providerMock && config.allowLiveProvider && hardCapEstablished(config);
}

export function allowlistsReady(config: LocalConfig): boolean {
  return (
    config.teamId.length > 0 &&
    config.appId.length > 0 &&
    config.botUserId.length > 0 &&
    config.allowedChannels.size > 0 &&
    config.allowedUsers.size > 0
  );
}

export function bindHostAllowed(host: string): boolean {
  return host === "127.0.0.1" || host === "localhost" || host === "::1" || host === "0.0.0.0";
}
