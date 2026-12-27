<!--
CTI Slack 승인 카드 템플릿 v1.0
- 게시 전용이 아니라 운영자가 승인/보류/거절/수정을 결정하기 위한 카드다.
- 카드와 스레드 본문에는 공개 가능한 자료만 넣는다. 비밀값·토큰·비공개 원문을 넣지 않는다.
- 승인 권한은 CTI_APPROVER_IDS(Owner)에게만 있다. 카드에 적힌 report_id·version·content_hash와 승인 명령이 일치해야 한다.
-->

## 1. 채널 카드

```text
[CTI 후보] {{REPORT_ID}} v{{VERSION}} · {{DAILY|WEEKLY}} · {{PASS|REVIEW|BLOCK}}
집계: {{PERIOD_START}} ~ {{PERIOD_END}} KST · 수집: {{COMPLETE|PARTIAL}} {{MISSING_FEEDS}}
검증: {{PASS}} (block {{N}}, review {{N}}, minor {{N}})

제목: {{TITLE}}
요약: {{ONE_LINE_SUMMARY}}

우선순위
{{P1/P2 + 영향 대상 + 한 줄 조치 목록}}
- {{P1}} · {{대상}} · {{조치}} ({{기한}})
- {{P2}} · {{대상}} · {{조치}}

변경: {{신규 N · 갱신 N · 정정 N · 지연 반영 N}}
확인 필요: {{REVIEW 항목 요약, 없으면 "없음"}}
소셜 초안: {{미리보기 1~2줄 또는 "없음"}}

스레드에 한국어 전문과 소셜 초안이 있습니다.
승인: !cti approve {{REPORT_ID}} {{VERSION}} {{CONTENT_HASH8}}
보류: !cti hold {{REPORT_ID}}
거절: !cti reject {{REPORT_ID}} {{사유}}
수정: !cti edit {{REPORT_ID}} {{지시}}
상태: !cti status {{REPORT_ID}}
승인 마감: {{YYYY-MM-DD HH:MM KST}} (자동 배포 없음)
다국어 검증 보류 시: !cti approve-intl {{REPORT_ID}} {{VERSION}}
```

## 2. 스레드 답글 1 — 한국어 전문

```text
{{KR_MARKDOWN}}
```

- Slack 메시지 길이 제한을 넘으면 여러 답글로 나눈다. 마지막 답글에 "전문 끝"을 붙인다.
- 비공개 미리보기 링크가 있으면 한 줄 덧붙인다. 공개 사이트에는 승인 전 게시하지 않는다.

## 3. 스레드 답글 2 — 소셜 초안과 근거 요약

```text
[소셜 초안 · KR]
Facebook: {{TEXT}} ({{CHARS}}자)
Threads : {{TEXT}} ({{CHARS}}자)
링크    : {{SITE_URL}} (배포 후 삽입)

[검증 요약]
- 자동 검사: {{통과/실패 항목}}
- 검증 의견: {{REVIEW 사유}}
- 출처: {{S01}} {{기관}} · {{S02}} {{기관}}
```

## 4. 승인 처리 규칙

| 입력 | 처리 |
|---|---|
| `!cti approve <id> <version> <hash8>` | `PENDING_APPROVAL` → KR 릴리즈 작업 시작. 카드의 버전·해시·승인자·시각을 기록 |
| `!cti approve-intl <id> <version>` | `INTL_HOLD`(review만 있는 경우) → 다국어 릴리즈 시작. 버전·승인자·시각을 기록 |
| `!cti hold <id>` | `HOLD_BY_OWNER`. 만료되지 않으며 수정·승인 대기 |
| `!cti reject <id> <사유>` | `REJECTED`. 게시하지 않음 |
| `!cti edit <id> <지시>` | 한국어 원고를 다시 생성·검증하고 새 카드 발급. 기존 승인은 무효 |
| `!cti status <id>` | 현재 상태·마지막 오류·다음 작업 표시 |

- 승인은 카드의 report_id·version·content_hash에 바인딩된다. 원고가 한 글자라도 바뀌면 기존 승인은 무효다.
- BLOCK 카드에는 승인 버튼/명령을 제공하지 않는다. REVIEW 카드는 경고를 표시하고 Owner만 승인할 수 있다.
- 승인해도 자동 배포하지 않는다. 승인 명령을 받은 릴리즈 작업만 게시한다.
- 일간 승인 마감은 발행일 12:00 KST, 주간은 토요일 18:00 KST로 두고, 만료 시 `EXPIRED`로 표시하고 알린다(설정값).
- 승인자가 아닌 사용자의 명령은 거절하고 감사 로그에 남긴다. LLM 응답을 승인으로 해석하지 않는다.

## 5. 리마인드

- `PENDING_APPROVAL` 후 60분이 지나면 채널에 한 번 리마인드한다.
- 마감 30분 전에 한 번 더 알린다.
- 만료 후에는 새 작업으로만 다시 만들 수 있다. 기존 후보를 자동 재사용하지 않는다.
