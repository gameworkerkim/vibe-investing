// Slack commands for the Alice app. Reading is open to allowed users; anything
// that changes state needs ADMIN_USER_IDS. Limits are changed on the dashboard
// only, so a Slack account alone can never move money.
import type { LocalDb } from "../../bot/src/db.ts";
import { looksLikeSecret } from "../../bot/src/setup.ts";
import { MSG_SECRET_IN_CHAT } from "../../bot/src/messages.ts";
import { setSetting, getSetting } from "../../bot/src/store.ts";
import { kstDate } from "../../bot/src/text.ts";
import type { QueueJob } from "../../bot/src/types.ts";
import type { OrchConfig } from "./config.ts";
import { getPolicy, type LimitMonitor } from "./limits.ts";
import { receiveText } from "./nl.ts";
import { audit } from "./outbox.ts";
import { SCHEDULE_ACTIONS, createSchedule, listSchedules, scheduleAction, type Action, type ScheduleRow } from "./schedules.ts";
import { TASK_ACTIONS, counts, createTask, getTask, listTasks, taskAction, type TaskAction } from "./tasks.ts";
import { formatKst } from "./time.ts";

export type Ctx = { db: LocalDb; config: OrchConfig; monitor: LimitMonitor };

const usd = (v: number) => `$${v.toFixed(2)}`;

export function isPaused(db: LocalDb): boolean {
  return getSetting(db, "all_paused") === "true";
}
export function setPaused(db: LocalDb, paused: boolean, actor: string, now: number): void {
  setSetting(db, "all_paused", paused ? "true" : "false");
  audit(db, actor, paused ? "pause_all" : "resume_all", "all", null, now);
}

export function usageText(ctx: Ctx, now: number): string {
  const policy = getPolicy(ctx.db);
  let total = 0;
  const today = kstDate(now);
  const lines = [...ctx.config.bots.keys()].map((alias) => {
    const s = ctx.monitor.last.get(alias);
    if (!s) return `${alias}: 아직 연결되지 않음`;
    // After midnight an unreachable bot still shows yesterday's numbers.
    if (s.dateKst !== today) return `${alias}: 오늘 값을 아직 받지 못함`;
    total += s.usage.spentUsd;
    return `${alias} (${s.model}${s.mock ? ", 모의" : ""}): ${usd(s.usage.spentUsd)} / ${usd(s.limits.effectiveUsd ?? 0)}, ${s.usage.calls} / ${s.limits.calls}회, 토큰 ${s.usage.tokens.toLocaleString("en-US")}${s.usage.unknownAttempts ? `, 결과 불명 ${s.usage.unknownAttempts}건 포함` : ""}${s.enabled ? "" : ", 봇 중지됨"}${ctx.monitor.reachable(alias) ? "" : ", 연결 끊김(마지막 값)"}`;
  });
  return [`오늘 사용량 (KST)`, ...lines, `합계: ${usd(total)}${policy.totalUsd === null ? "" : ` / 통합 한도 ${usd(policy.totalUsd)}`}`].join("\n");
}

const ERRORS: Record<string, string> = {
  unknown_bot: "그런 봇이 없습니다.",
  invalid_cron: "시각 형식이 맞지 않습니다. 반복은 '분 시 일 월 요일'(예: 0 9 * * *), 일회성은 2026-12-29T15:00 처럼 적어 주세요. 한국 시각입니다.",
  never_runs: "그 조건에 맞는 날짜가 없습니다.",
  in_the_past: "이미 지난 시각입니다.",
  too_many_schedules: "예약이 너무 많습니다. 쓰지 않는 예약을 취소해 주세요.",
  channel_not_allowed: "허용되지 않은 채널입니다.",
  invalid_action: "예약할 내용이 비어 있거나 너무 깁니다.",
  no_items: "처리할 항목이 없습니다.",
  too_many_items: "항목이 너무 많습니다. 나누어 등록해 주세요.",
  item_too_long: "항목이 너무 깁니다.",
  not_found: "그런 ID가 없습니다.",
  invalid_limit: "한도 값이 맞지 않습니다.",
  bad_key_format: "토큰 형식이 맞지 않아 저장하지 않았습니다.",
};
export function errorText(error: unknown): string | null {
  return error instanceof Error ? ERRORS[error.message] ?? null : null;
}

export const HELP = [
  "그냥 말로 부탁해도 됩니다. 예: 매일 오전 9시에 일정 확인하라고 알려 줘",
  "아래 명령은 모델을 거치지 않습니다.",
  "!status / !budget / !alerts : 상태, 오늘 사용량, 최근 알람",
  "!schedule list",
  "!schedule add <시각> notify <문구>",
  "!schedule add <시각> ask <봇> <질문>",
  "!schedule add <시각> usage : 사용량 보고",
  "  시각: 0 9 * * * (매일 9시) 또는 2026-12-29T15:00. 한국 시각",
  "!schedule pause|resume|cancel|run <S-ID>",
  "!batch add <봇> <제목>, 다음 줄부터 공통 지시, --- 한 줄, 그다음 한 줄에 항목 하나",
  "!batch list, !batch show|pause|resume|cancel|retry <B-ID>",
  "!stop <ID> 또는 !stop all, !resume : 새 작업 정지·재개",
  "한도 변경은 대시보드(127.0.0.1:8816)에서만 됩니다.",
].join("\n");

const ACTION_TEXT: Record<string, string> = { pause: "일시정지했습니다", resume: "재개했습니다", cancel: "취소했습니다", run: "지금 실행합니다", retry: "실패한 항목을 다시 실행합니다" };
const STATE_TEXT: Record<string, string> = { declaring: "선언 중", running: "실행 중", paused: "일시정지", waiting: "대기", done: "완료", partial: "일부 실패", failed: "실패", canceled: "취소", undeclared: "선언 실패" };

function actionText(json: string): string {
  const a = JSON.parse(json) as Action;
  return a.type === "ask" ? `${a.bot}에게 질문` : a.type === "notify" ? "알림" : "사용량 보고";
}
export function scheduleLine(s: ScheduleRow): string {
  return `${s.id} ${s.name} [${s.state === "paused" ? "일시정지" : "사용 중"}] ${s.spec}, ${actionText(s.action_json)}, 다음 ${s.next_run_at ? formatKst(s.next_run_at) : "없음"}`;
}

export function scheduleListText(db: LocalDb): string {
  return listSchedules(db).slice(0, 30).map(scheduleLine).join("\n") || "예약 없음";
}
export function batchListText(db: LocalDb): string {
  return listTasks(db, 15).map((t) => `${t.id} ${t.title} [${STATE_TEXT[t.state]}] ${t.bot}, 성공 ${t.done} / 실패 ${t.failed} / 전체 ${t.total}`).join("\n") || "배치 없음";
}
export function alertsText(db: LocalDb): string {
  const rows = db.all<{ text: string; created_at: number }>(`SELECT text, created_at FROM alerts ORDER BY created_at DESC LIMIT 10`);
  return rows.length ? rows.map((r) => `${formatKst(r.created_at)} ${r.text}`).join("\n") : "알람 없음";
}
export function statusText(ctx: Ctx, now: number): string {
  const { db, config } = ctx;
  const open = listTasks(db, 50).filter((t) => ["declaring", "running", "paused", "waiting"].includes(t.state));
  const manager = db.get<{ to_alias: string }>(`SELECT to_alias FROM supervisor_transitions ORDER BY id DESC LIMIT 1`)?.to_alias;
  return [
    `Alice 상태: ${isPaused(db) ? "전체 정지 중 (!resume 으로 재개)" : "동작 중"}${config.mock ? ", 모의 모드" : ""}`,
    `관리자 모델: ${manager ?? "아직 쓰지 않음"} (순서 ${config.supervisors.join(" → ")})`,
    ...(open.length ? open.slice(0, 10).map((t) => `${t.id} ${t.title} [${STATE_TEXT[t.state]}] ${t.done + t.failed}/${t.total}${t.note ? `, ${t.note}` : ""}`) : ["진행 중인 배치 없음"]),
    `예약 ${listSchedules(db).length}개`,
    usageText(ctx, now),
  ].join("\n");
}

function parseScheduleAdd(rest: string): { spec: string; action: Action; name: string } | null {
  const once = /^(\d{4}-\d{2}-\d{2}T\d{2}:\d{2})\s+([\s\S]+)$/.exec(rest);
  const cron = /^((?:[\d*\/,-]+\s+){5})([\s\S]+)$/.exec(rest);
  const spec = once?.[1] ?? cron?.[1]?.trim();
  const body = (once?.[2] ?? cron?.[2] ?? "").trim();
  if (!spec) return null;
  const m = /^(notify|ask|usage)(?:\s+([\s\S]+))?$/i.exec(body);
  if (!m) return null;
  const type = m[1]!.toLowerCase();
  const arg = (m[2] ?? "").trim();
  if (type === "usage") return { spec, action: { type }, name: "사용량 보고" };
  if (type === "notify") return { spec, action: { type, text: arg }, name: arg.slice(0, 40) };
  const ask = /^(\S+)\s+([\s\S]+)$/.exec(arg);
  if (!ask) return null;
  return { spec, action: { type: "ask", bot: ask[1]!.toLowerCase(), prompt: ask[2]! }, name: ask[2]!.slice(0, 40) };
}

/** Runs inside the caller's transaction, together with the reply it returns. Null: a supervisor model will answer. */
export function runCommand(ctx: Ctx, job: QueueJob, now: number): string | null {
  const { db, config } = ctx;
  // Slack escapes these three characters in message text.
  const text = job.question.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").trim();
  if (looksLikeSecret(text)) return MSG_SECRET_IN_CHAT;
  if (!/^[!！]/.test(text)) return receiveText(ctx, job, text, now);
  const body = text.slice(1).trim();
  const word = (/^\S+/.exec(body)?.[0] ?? "help").toLowerCase();
  const rest = body.slice(word.length).trim();
  const sub = (/^\S+/.exec(rest)?.[0] ?? "").toLowerCase();
  const args = rest.slice(sub.length).trim();
  const admin = config.slack.adminUserIds.has(job.userId);
  const DENIED = "이 명령은 관리자(ADMIN_USER_IDS)만 쓸 수 있습니다.";

  if (word === "help" || word === "도움말") return HELP;
  if (word === "budget" || word === "한도") return `${usageText(ctx, now)}${sub ? "\n한도 변경은 대시보드(127.0.0.1:8816)에서만 됩니다." : ""}`;
  if (word === "status" || word === "상태") return statusText(ctx, now);
  if (word === "alerts" || word === "알람") return alertsText(db);
  if (word === "schedule" || word === "예약") {
    if (sub === "" || sub === "list") return scheduleListText(db);
    if (!admin) return DENIED;
    if (sub === "add") {
      const parsed = parseScheduleAdd(args);
      if (!parsed) return `형식이 맞지 않습니다.\n${HELP}`;
      const s = createSchedule(db, config, { ...parsed, channelId: job.channelId, actor: job.userId }, now);
      return `예약했습니다. ${scheduleLine(s)}`;
    }
    if (SCHEDULE_ACTIONS.includes(sub)) return scheduleAction(db, config, () => usageText(ctx, now), args, sub, job.userId, now) ? `${args} ${ACTION_TEXT[sub]}.` : `${args}에는 지금 ${sub} 를 할 수 없습니다.`;
    return HELP;
  }
  if (word === "batch" || word === "배치") {
    if (sub === "" || sub === "list") return batchListText(db);
    if (sub === "show") {
      const t = getTask(db, args);
      if (!t) return ERRORS.not_found!;
      const c = counts(db, t.id);
      const items = db.all<{ seq: number; state: string; result: string | null; error_class: string | null }>(`SELECT seq, state, result, error_class FROM task_items WHERE task_id = ? ORDER BY seq LIMIT 20`, [t.id]);
      return [`${t.id} ${t.title} [${STATE_TEXT[t.state]}] 성공 ${c.done} / 실패 ${c.failed} / 전체 ${c.total}${t.note ? `, ${t.note}` : ""}`, ...items.map((i) => `${i.seq}. ${i.state}${i.error_class ? ` (${i.error_class})` : ""}: ${(i.result ?? "").replace(/\s+/g, " ").slice(0, 150)}`)].join("\n");
    }
    if (!admin) return DENIED;
    if (sub === "add") {
      const [first = "", ...lines] = args.split("\n");
      const head = /^(\S+)\s+(.+)$/.exec(first.trim());
      const cut = lines.findIndex((l) => /^\s*(---|—-|–-|—|- - -)\s*$/.test(l));
      if (!head || cut < 0) return `형식이 맞지 않습니다.\n${HELP}`;
      const id = createTask(db, config, { title: head[2]!, bot: head[1]!.toLowerCase(), instruction: lines.slice(0, cut).join("\n"), items: lines.slice(cut + 1), channelId: job.channelId, threadTs: job.rootTs, source: "slack", requestedBy: job.userId }, now);
      return `배치 ${id} 를 접수했습니다. 착수 선언을 올린 뒤 시작합니다.`;
    }
    if (TASK_ACTIONS.includes(sub)) return taskAction(db, args, sub as TaskAction, job.userId, now) ? `${args} ${ACTION_TEXT[sub]}.` : `${args}에는 지금 ${sub} 를 할 수 없습니다.`;
    return HELP;
  }
  if (word === "stop" || word === "중지") {
    if (!admin) return DENIED;
    if (rest === "all" || rest === "전체") {
      setPaused(db, true, job.userId, now);
      return "전체 정지했습니다. 새 예약과 배치 호출이 나가지 않습니다. 이미 보낸 호출은 결과만 받습니다. 개별 봇은 계속 답합니다. 재개: !resume";
    }
    if (/^B-/.test(rest)) return taskAction(db, rest, "cancel", job.userId, now) ? `${rest} 취소했습니다. 이미 보낸 항목 하나는 결과만 받습니다.` : `${rest} 는 이미 끝났습니다.`;
    if (/^S-/.test(rest)) return scheduleAction(db, config, () => usageText(ctx, now), rest, "pause", job.userId, now) ? `${rest} 일시정지했습니다.` : `${rest} 는 실행 중인 예약이 아닙니다.`;
    return "무엇을 멈출지 적어 주세요. !stop <작업 ID>, !stop <예약 ID>, !stop all";
  }
  if (word === "resume" || word === "재개") {
    if (!admin) return DENIED;
    if (rest) return `작업 재개는 !batch resume ${rest} 또는 !schedule resume ${rest} 입니다.`;
    setPaused(db, false, job.userId, now);
    return "재개했습니다. 정지 중에 지나간 예약은 놓친 실행으로 처리합니다.";
  }
  return `모르는 명령입니다: !${word.slice(0, 30)}\n${HELP}`;
}
