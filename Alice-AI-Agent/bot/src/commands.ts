// Slack commands: a question starting with "!" is handled here instead of the
// model. Read-only commands are open to every allowlisted user; mutating ones
// (!role set, !stop, !start) require ADMIN_USER_IDS. With no admins configured
// every mutating command is refused (fail closed). Commands never reach the
// provider and never change provider, model, budget or allowlists.
import { effectiveDailyBudgetUsd } from "./limits.ts";
import { usageSnapshot } from "./budget.ts";
import { parseFamilyArg, type Family } from "./prices.ts";
import { PROVIDER_IDS, hardCapEstablished, liveCallsAllowed, type LocalConfig, type ProviderId } from "./config.ts";
import { setBotEnabled } from "./bot-flag.ts";
import { devCommand } from "./dev.ts";
import type { RuntimeState } from "./engine.ts";
import { logEvent } from "./log.ts";
import { MAX_ROLE_CHARS, setRole } from "./role.ts";
import { queueDepth } from "./store.ts";
import { kstDate } from "./text.ts";
import type { QueueJob } from "./types.ts";

export type Command =
  | { name: "status" }
  | { name: "help" }
  | { name: "role" }
  | { name: "role_set"; text: string }
  | { name: "handoff"; target: string; text: string }
  | { name: "stop"; extra?: string }
  | { name: "start" }
  | { name: "price"; family: Family | "all" }
  | { name: "dev"; args: string }
  | { name: "unknown"; word: string };

export const MAX_HANDOFF_CHARS = 2000;
const ROLE_PREVIEW_CHARS = 600;

// Aliases users may type after !handoff; all resolve to a provider id.
export const HANDOFF_ALIASES: Record<string, ProviderId> = {
  claude: "claude",
  anthropic: "claude",
  grok: "grok",
  xai: "grok",
  opengateway: "opengateway",
  gateway: "opengateway",
  deepseek: "opengateway",
  openrouter: "openrouter",
  router: "openrouter",
  openai: "openai",
  gpt: "openai",
  pm: "openai",
};

export const BOT_LABEL: Record<ProviderId, string> = {
  claude: "Alice-Claude",
  grok: "Alice-Grok",
  opengateway: "Alice-Gateway",
  openrouter: "Alice-Router",
  openai: "Alice-PM",
};

// Fullwidth "！" (common on Korean keyboards) counts as "!".
const BANG = /^[!！]/;

export function isCommandText(question: string): boolean {
  return BANG.test(question.trimStart());
}

export function isStartCommand(question: string): boolean {
  const parsed = parseCommand(question);
  return parsed?.name === "start";
}

export function parseCommand(question: string): Command | null {
  const trimmed = question.trim();
  if (!BANG.test(trimmed)) return null;
  const body = trimmed.slice(1).trim();
  const [wordRaw = "", ...rest] = body.split(/\s+/);
  const word = wordRaw.toLowerCase();
  const remainder = body.slice(wordRaw.length).trim();
  switch (word) {
    case "status":
    case "상태":
      return { name: "status" };
    case "dev":
    case "개발":
      return { name: "dev", args: remainder };
    case "help":
    case "도움말":
    case "":
      return { name: "help" };
    case "role":
    case "역할": {
      if (rest.length === 0) return { name: "role" };
      const sub = rest[0]!.toLowerCase();
      if (sub === "set" || sub === "설정") {
        return { name: "role_set", text: remainder.slice(rest[0]!.length).trim() };
      }
      return { name: "unknown", word: `${word} ${sub}` };
    }
    case "handoff":
    case "넘기기": {
      const target = (rest[0] ?? "").toLowerCase().replace(/^@/, "");
      const text = remainder.slice((rest[0] ?? "").length).trim();
      return { name: "handoff", target, text };
    }
    case "stop":
    case "중지":
      return remainder ? { name: "stop", extra: remainder } : { name: "stop" };
    case "start":
    case "시작":
      return { name: "start" };
    case "price":
    case "prices":
    case "가격": {
      const family = parseFamilyArg(rest[0]);
      if (family === null) return { name: "unknown", word: `${word} ${rest[0]}` };
      return { name: "price", family };
    }
    default:
      return { name: "unknown", word };
  }
}

export function helpText(config: LocalConfig): string {
  return [
    `${config.botName} 명령어 (메시지 맨 앞의 @멘션 뒤에 입력):`,
    "!status — 봇·공급자·역할·오늘 사용량",
    "!role — 현재 역할 본문(버전) 보기",
    "!role set <본문> — 역할 새 버전 저장 (관리자)",
    "!handoff <claude|grok|gateway|router|gpt> <지시> — 다른 봇에게 넘길 멘션 작성",
    "!stop / !start — 이 봇 일시 중지 / 재개 (관리자)",
    "!price [claude|gpt|deepseek|qwen|kimi] — OpenRouter·OpenGateway 공개 가격표에서 저가·할인 모델 조회 (키·비용 없음)",
    ...(config.devQueue ? ["!dev — iMac 코딩 에이전트에 개발 작업 위임 (관리자, !dev help)"] : []),
    "명령은 모델을 호출하지 않으며 공급자·모델·예산·허용 목록은 바꾸지 못합니다.",
  ].join("\n");
}

function isAdmin(config: LocalConfig, userId: string): boolean {
  return config.adminUserIds.size > 0 && config.adminUserIds.has(userId);
}

const MSG_ADMIN_ONLY = "이 명령은 ADMIN_USER_IDS에 등록된 관리자만 사용할 수 있습니다.";

export function statusText(state: RuntimeState, nowMs: number): string {
  const { config } = state;
  const usage = usageSnapshot(state.db, kstDate(nowMs));
  const liveLabel = config.providerMock ? "모의 응답" : liveCallsAllowed(config) ? "실호출 허용" : "실호출 닫힘";
  return [
    `${config.botName} 상태`,
    `공급자: ${config.provider} / 모델: ${config.model || "(없음)"}`,
    `역할: ${config.roleName} v${state.role.version} (${state.role.source})`,
    `봇: ${state.botEnabled ? "켜짐" : "중지"} / 모델 호출: ${liveLabel} / 하드캡: ${hardCapEstablished(config) ? "설정됨" : "미설정"}`,
    `오늘(KST ${kstDate(nowMs)}) 호출 ${usage.calls}회, 토큰 ${usage.tokens}, 실사용 $${usage.actualUsd.toFixed(4)}, 예약 $${usage.reservedUsd.toFixed(4)}${usage.unknownAttempts ? `, 미확정 ${usage.unknownAttempts}` : ""}`,
    `하루 한도: $${effectiveDailyBudgetUsd(state.db, config) ?? "미설정"} / ${config.dailyCallLimit}회 / 토큰 ${config.dailyTokenLimit ?? "미설정"}`,
    // The command itself still holds a queue row while it runs.
    `대기 작업(이 요청 제외): ${Math.max(0, queueDepth(state.db) - 1)}`,
  ].join("\n");
}

export function roleText(state: RuntimeState): string {
  const role = state.role;
  if (!role.text) return `${state.config.botName} 역할: 설정된 역할 본문이 없습니다 (공통 지침만 적용).`;
  const preview = role.text.length > ROLE_PREVIEW_CHARS ? `${role.text.slice(0, ROLE_PREVIEW_CHARS)}…` : role.text;
  return `${state.config.botName} 역할 v${role.version} (${role.source === "db" ? "명령으로 설정" : "파일"}), ${role.text.length}자:\n${preview}`;
}

export function resolveHandoffTarget(target: string): ProviderId | null {
  const id = HANDOFF_ALIASES[target];
  return id ?? ((PROVIDER_IDS as readonly string[]).includes(target) ? (target as ProviderId) : null);
}

export function handoffText(state: RuntimeState, job: QueueJob, target: string, text: string, nowMs: number): string {
  const { config } = state;
  const provider = resolveHandoffTarget(target);
  if (!provider) {
    return `넘길 대상을 알 수 없습니다: "${target}". 사용 가능: claude, grok, gateway(opengateway), router(openrouter), gpt(openai).`;
  }
  if (provider === config.provider) return `${config.botName} 자신에게는 넘길 수 없습니다. 그냥 지시를 보내 주세요.`;
  if (!text) return "넘길 지시 내용이 비어 있습니다. 예: !handoff grok 최근 1주 AI 반도체 뉴스 정리";
  if (text.length > MAX_HANDOFF_CHARS) return `넘길 내용이 너무 깁니다 (${MAX_HANDOFF_CHARS}자 이하).`;

  // Retries of the same event must not create a second row.
  state.db.run(
    `INSERT OR IGNORE INTO handoffs (team_id, channel_id, root_ts, from_event_id, target_bot, created_at) VALUES (?, ?, ?, ?, ?, ?)`,
    [job.teamId, job.channelId, job.rootTs, job.eventId, provider, nowMs],
  );
  logEvent("handoff", { eventId: job.eventId, status: provider });

  const mention = config.handoffTargets.get(provider) ?? config.handoffTargets.get(target);
  const label = BOT_LABEL[provider];
  const header = `[handoff ${config.botName} → ${label}, from <@${job.userId}>]`;
  if (mention) {
    // The reply itself is the relay: leading mention, no command, origin marked.
    return `<@${mention}> ${header}\n${text}`;
  }
  return `${label}의 Slack ID가 HANDOFF_TARGETS에 없어 멘션을 만들지 못했습니다. 아래를 @${label}에게 직접 보내 주세요:\n${header}\n${text}`;
}

export function runCommand(state: RuntimeState, job: QueueJob, command: Command, nowMs: number): string {
  const { config } = state;
  switch (command.name) {
    case "status":
      return statusText(state, nowMs);
    case "dev":
      return devCommand(state, job, command.args, nowMs);
    case "help":
      return helpText(config);
    case "role":
      return roleText(state);
    case "role_set": {
      if (!isAdmin(config, job.userId)) return MSG_ADMIN_ONLY;
      if (!command.text) return "역할 본문이 비어 있습니다. 예: !role set 담당: 리서치 …";
      if (command.text.length > MAX_ROLE_CHARS) return `역할 본문이 너무 깁니다 (${MAX_ROLE_CHARS}자 이하).`;
      const role = setRole(state.db, command.text, job.userId, nowMs);
      state.role = role;
      logEvent("role_updated", { eventId: job.eventId, status: String(role.version) });
      return `${config.botName} 역할을 v${role.version}으로 저장했습니다 (${role.text.length}자). 다음 요청부터 적용됩니다.`;
    }
    case "handoff":
      return handoffText(state, job, command.target, command.text, nowMs);
    case "stop": {
      if (!isAdmin(config, job.userId)) return MSG_ADMIN_ONLY;
      // "!stop KV-001" means one task. Stopping the whole bot instead would be a surprise.
      if (command.extra) return `이 봇의 !stop 은 봇 전체를 멈추는 명령이라 "${command.extra.slice(0, 40)}"만 골라 멈출 수 없습니다. 작업 중지는 @Alice !stop <작업 ID>, 봇 전체 중지는 인자 없이 !stop 을 보내 주세요.`;
      if (!state.botEnabled) return `${config.botName}은(는) 이미 중지 상태입니다. !start 로 재개합니다.`;
      setBotEnabled(state, false);
      return `${config.botName}을(를) 중지했습니다. 이후 멘션은 저장 없이 무시되며, 관리자의 !start 만 받습니다.`;
    }
    case "start": {
      if (!isAdmin(config, job.userId)) return MSG_ADMIN_ONLY;
      if (state.botEnabled) return `${config.botName}은(는) 이미 동작 중입니다.`;
      setBotEnabled(state, true);
      return `${config.botName}을(를) 재개했습니다.`;
    }
    case "price": {
      // Async (network); the engine runs priceCommand before reaching here.
      return "가격 조회는 비동기로 처리됩니다.";
    }
    case "unknown":
      return `알 수 없는 명령 "!${command.word}".\n${helpText(config)}`;
  }
}
