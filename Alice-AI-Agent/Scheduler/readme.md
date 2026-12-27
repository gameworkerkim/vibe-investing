# CTI 리포트 자동화 — Korea CTI Daily & Weekly (DeepSeek Flash)

iMac의 Alice 스케줄러에서 DeepSeek Flash로 한국어 CTI 일간·주간 초안을 만들고, **Slack에서 Owner 승인을 받은 뒤** 한국어 → 다국어 순서로 GitHub·[cti.vibequant.cc](https://cti.vibequant.cc/)·Facebook·Threads에 배포하는 운영 설계다.

- 최종 운영 계획: [Korea_CTI_DeepSeek_Flash.md](Korea_CTI_DeepSeek_Flash.md)
- 프롬프트: [prompts/](prompts/)
- 문서·Slack·소셜 템플릿: [templates/](templates/)
- 대상 리포트 저장소: [CYBER-THREAT-INTELLIGENCE-REPORT](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT)
- 상태: **설계 문서. 실제 API·Slack·GitHub·사이트·소셜 연동은 아직 검증하지 않았다.**

## 발행 리듬 (KST)

| 구분 | 트리거 | 집계 구간 | 발행 목표 | 분량 |
|---|---|---|---|---|
| Daily | 매일 `07:03` (`3 7 * * *`) | 전날 07:00 ~ 당일 07:00 | 08:00 | 핵심 1건 + 추가 0~2건, 600~1,200자 |
| Weekly | 토요일 `08:07` (`7 8 * * 6`), **토요일 일간 릴리즈 후** | 직전 토 07:00 ~ 토 07:00 (토요일 일간 포함) | 10:00 | 사건 최대 5건, 1,800~3,000자 |

- 토요일에는 일간과 주간을 **둘 다** 발행한다.
- GitHub Actions cron이 아니라 **iMac Alice 스케줄러가 유일한 예약 트리거**다.
- 놓친 실행은 건너뛰고 알린다. 몰아서 실행하지 않는다.
- 주간 대상 기간에 일간이 빠지면 주간은 HOLD다.

## 처리 순서

```text
수집·정규화(A 전)
  → A 선별(K/E/I/A, 0~16점, 코드 재계산)
  → B 일간 또는 C 주간 (한국어 초안, draft: true)
  → F 한국어 소셜 초안 → E 사전 검증
  → Slack 후보·요약·전문·소셜 초안 공유
  → Owner 승인 (!cti approve <id> <version> <hash8>)
  → KR 릴리즈: GitHub → 사이트 확인 → Facebook → Threads(KR)
  → D 번역(EN/ZH/JA) → F 다국어 소셜 → E 다국어 검증
  → 다국어 릴리즈: GitHub(3개 언어 + 언어 링크 갱신) → 사이트 확인 → Threads(EN/ZH/JA)
```

- **공개 전 승인 필수.** 승인 없이는 GitHub·사이트·소셜에 쓰지 않는다.
- **한국어 원본 하나만 번역한다.** 4개 언어를 독립 집필하지 않는다.
- **한국어 먼저, 다국어 나중.** KR 릴리즈가 실패하면 소셜·번역을 시작하지 않는다. 다국어 검증이 실패해도 이미 공개된 KR은 유지한다.
- **모델 실패 시 다른 모델로 조용히 바꾸지 않는다.** HOLD·알림 후 Owner 판단을 기다린다.

## 프롬프트

| 파일 | 단계 | thinking | 출력 |
|---|---|---|---|
| [00_SYSTEM.md](prompts/00_SYSTEM.md) | 공통 시스템 | — | — |
| [A_SELECT.md](prompts/A_SELECT.md) | 사건 선별·사실표 | ON | JSON |
| [B_DAILY.md](prompts/B_DAILY.md) | 일간 원고 | ON | Markdown |
| [C_WEEKLY.md](prompts/C_WEEKLY.md) | 주간 원고 | ON | Markdown |
| [D_TRANSLATE.md](prompts/D_TRANSLATE.md) | 번역 × 3 | OFF | Markdown |
| [E_VERIFY.md](prompts/E_VERIFY.md) | 사실·번역·소셜 검증 | ON | JSON |
| [F_SOCIAL.md](prompts/F_SOCIAL.md) | Facebook·Threads 문안 | ON | JSON |

모델은 DeepSeek Flash(`deepseek-flash`), 공식 API의 thinking·JSON 모드를 기준으로 했다. 실제 파라미터·모델 ID는 구현 시 제공자 문서로 확인한다.

## 문서·템플릿

- [DAILY_LAYOUT.md](templates/DAILY_LAYOUT.md) — 일간 Markdown + 사이트용 YAML frontmatter
- [WEEKLY_LAYOUT.md](templates/WEEKLY_LAYOUT.md) — 주간 Markdown + frontmatter
- [SLACK_APPROVAL.md](templates/SLACK_APPROVAL.md) — Slack 승인 카드·스레드·명령 처리
- [SOCIAL_POST.md](templates/SOCIAL_POST.md) — Facebook·Threads 게시 형식

## 주요 명령

```text
!cti run daily [--date YYYY-MM-DD]
!cti run weekly
!cti status [report_id]
!cti approve <report_id> <version> <hash8>
!cti approve-intl <report_id> <version>
!cti hold <report_id>
!cti reject <report_id> <사유>
!cti edit <report_id> <지시>
!cti correct <report_id> <지시>
```

## 스케줄러에 필요한 것

현재 Alice 스케줄러의 예약 동작은 알림·질문·사용량 보고다. 이 계획을 쓰려면 **`cti_run` 예약 액션(또는 승인된 로컬 실행 어댑터)** 이 추가되어야 한다.

- `cti-daily`: cron `3 7 * * *` (Asia/Seoul), action `cti_run`, `{mode:"daily"}`. 멱등 키 `schedule_id+scheduled_at`.
- `cti-weekly`: cron `7 8 * * 6`, action `cti_run`, `{mode:"weekly"}`. 토요일 일간 `KR_RELEASED` 이벤트가 선행 조건.
- 스케줄러 DB·예산·승인 정책은 Alice 오케스트레이터(8816)를 그대로 쓰고, LLM에는 게시 토큰을 주지 않는다.

세부 내용(점수표, 상태 머신, 수집·보안, 실패 처리, 구현 순서, 인수 테스트)은 [Korea_CTI_DeepSeek_Flash.md](Korea_CTI_DeepSeek_Flash.md)를 본다.
