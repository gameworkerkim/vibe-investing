export function msgUsage(botName: string): string {
  return `사용법: 질문을 입력해 주세요. Slack에서는 메시지 맨 앞에서 @${botName} 을 멘션합니다.`;
}

export const MSG_TOO_LONG = "질문이 너무 깁니다. 핵심만 남겨 다시 보내 주세요.";

export const MSG_RATE_LIMIT = "요청이 잠시 많습니다. 잠시 후 다시 보내 주세요.";

export const MSG_BUDGET =
  "오늘 사용 한도에 도달해 모델 호출을 멈췄습니다. 내일 다시 시도하거나 운영자에게 한도를 확인해 주세요.";

export const MSG_CONFIG =
  "봇 설정이 아직 완료되지 않아 답변을 생성할 수 없습니다. 운영자가 모델·단가·예산 설정을 확인해야 합니다.";

export const MSG_SETUP =
  "키는 채팅에 붙여 넣지 마세요. 이 컴퓨터의 로컬 관리 화면에서만 상태를 확인하고, 실제 키는 운영자가 런타임 환경으로만 제공합니다.";

export const MSG_SECRET_IN_CHAT =
  "비밀값은 채팅에 남기지 않습니다. 방금 올린 값은 폐기하고 다시 발급하세요.";

export const MSG_DISABLED = "봇이 일시 중지되어 새 요청을 처리하지 않습니다.";

export const MSG_MODEL_FAIL = "지금은 답변을 만들지 못했습니다. 잠시 후 다시 보내 주세요.";

export function msgProviderFailed(botName: string, errorClass: string): string {
  return `${botName}이(가) 이번 요청을 처리하지 못했습니다 (원인 분류: ${errorClass}). 이 봇은 다른 모델로 자동 전환하지 않습니다. 다른 봇에게 직접 지시하거나 잠시 후 다시 보내 주세요.`;
}

export const MSG_REFUSAL = "이 요청에는 답변할 수 없습니다. 검증 가능한 질문으로 다시 보내 주세요.";

export const MSG_INCOMPLETE = "답변이 중간에 끊겼습니다. 질문을 더 짧게 나누어 다시 보내 주세요.";

export const MSG_EMPTY = "모델이 빈 응답을 반환했습니다. 질문을 바꿔 다시 보내 주세요.";

export const MSG_NO_PRIOR_CHANNEL =
  "이 스레드에서 봇과 주고받은 이전 대화가 없습니다. 첫 멘션 이전의 채널 대화는 볼 수 없습니다.";

export const MSG_LIVE_CLOSED =
  "실제 모델 호출은 운영자가 단가·예산·허용 플래그를 모두 설정하기 전까지 닫혀 있습니다. 지금은 모의 응답만 사용합니다.";
