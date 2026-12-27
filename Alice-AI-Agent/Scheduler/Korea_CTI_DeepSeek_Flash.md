# Korea CTI Daily & Weekly — DeepSeek Flash 운영 계획 v1.0

- 작성·갱신: 2026-12-28 KST
- 대상 저장소: [CYBER-THREAT-INTELLIGENCE-REPORT](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT)
- 문서 위치: [vibe-investing/Alice-AI-Agent/Scheduler](https://github.com/gameworkerkim/vibe-investing/tree/main/Alice-AI-Agent/Scheduler)
- 상태: **실행 설계 / 구현 전.** DeepSeek API 실호출, Slack 승인, GitHub·사이트·Facebook·Threads 실연동은 이 문서 작성 시 검증하지 않았다.
- 프롬프트: [`prompts/`](prompts/) · 템플릿: [`templates/`](templates/)
- 대전제: iMac의 **Alice 스케줄러가 유일한 예약 트리거**다. GitHub Actions cron으로 중복 실행하지 않는다.

---

## 0. 최종 결정 요약

| 항목 | 결정 |
|---|---|
| 발행 체계 | **Korea CTI Daily**(매일), **Korea CTI Weekly**(토요일), **CTI Special Report**(기존 수동 심층 분석 유지) |
| 일간 | 매일 08:00 KST 목표, 집계 `[전날 07:00, 당일 07:00) KST`, 핵심 1건 + 추가 0~2건, watch 최대 1건, 한국어 600~1,200자 |
| 주간 | 토요일 10:00 KST 목표, 집계 `[직전 토 07:00, 토 07:00) KST`, 토요일 일간 포함, 핵심 논지 1개·사건 최대 5건·대응 과제 최대 3개, 한국어 1,800~3,000자 |
| 토요일 | 일간(08:00)과 주간(10:00)을 **둘 다** 발행한다. 주간은 토요일 일간 릴리즈 후에 생성한다 |
| 트리거 | iMac Alice 오케스트레이터(8816) 스케줄러. 일간 `07:03 KST`, 주간 `토 08:07 KST` |
| 사람 승인 | **모든 공개·외부 전송 전에 Owner가 Slack에서 승인**한다. 승인 없이는 어떤 채널에도 게시하지 않는다 |
| 릴리즈 순서 | `한국어 초안 생성 → Slack 후보·요약 공유 → Owner 승인 → KR 릴리즈(GitHub·사이트·Facebook·Threads) → 3개 언어 번역·검증 → 다국어 릴리즈(사이트·Threads EN/ZH/JA)` |
| 파일명 | `CTI-YYYY-MMDD-DAILY_KR.md`, `CTI-YYYY-MMDD-WEEKLY_KR.md` + `_EN`/`_ZH`/`_JP` |
| 언어 코드 | 파일 접미사 `KR/EN/ZH/JP`, frontmatter `lang`: `ko/en/zh-Hans/ja` |
| 사이트 연동 | 기존 `CTI-` 규칙과 YAML frontmatter를 유지한다. `group`, `lang`, `tags`, `draft`는 사이트 빌드에 필요하다 |
| TLP | 자체 제작 공개 문서는 **TLP:CLEAR**로 통일한다. 제3자 TLP:GREEN 등 제한 자료를 CLEAR로 바꾸지 않는다 |
| 모델 | DeepSeek Flash(`deepseek-flash`)를 공식 API 기준으로 사용한다. Thinking/JSON 지원 여부와 실제 모델 ID는 구현 시 API로 확인한다 |
| 번역 | 승인된 한국어 원본(해시 고정)만 번역한다. 언어별 독립 집필은 금지한다 |
| 모델 실패 | 다른 모델로 조용히 대체하지 않는다. 실패를 알리고 보류한다. 담당 변경은 Owner 승인·Slack 선언 후에만 |
| LLM 권한 | 수집·게시 토큰을 LLM에 주지 않는다. LLM은 제안만 하고, 상태 전이·게시·승인 검증은 결정적 코드가 한다 |

### 첨부안에서 바꾸거나 확정한 것

1. 첨부안의 흐름에 **Slack 승인과 단계별 배포**를 명시했다. 문서의 "발행"은 공개가 아니라 "초안 생성"이며, 공개는 Owner 승인 뒤에만 일어난다.
2. 스케줄러는 새로 만들지 않고 iMac의 Alice 스케줄러에 `cti_run` 작업 유형을 추가하는 것을 전제로 한다. 현재 스케줄러의 동작 유형은 알림·질문·사용량 보고뿐이므로, CTI 파이프라인 호출용 작업 유형이 필요하다.
3. 기존 사이트(`cti.vibequant.cc`)가 인식하도록 **YAML frontmatter**를 추가한다. 사이트의 `group`·`lang`·`tags`·`draft`·파일명 규칙을 따른다.
4. 한국어 선배포와 다국어 후배포를 모두 만족하도록, 헤더의 언어 링크 줄은 `{{LANG_LINKS}}`로 두고 **파이프라인이 현재 공개된 언어만 렌더링**한다.
5. 검증 결과에 `block`·`review`·`minor`를 두고, `review`는 Owner가 Slack 카드에서 확인 후 승인할 수 있게 했다. `block`은 승인 카드를 발급하지 않는다.
6. 한국어 승인 전에 한국어 소셜 초안까지 만들어 Slack 카드에 함께 보여준다. 승인 한 번으로 리포트와 KR 소셜이 함께 나가게 하되, 소셜도 검증을 통과해야 한다.

---

## 1. 발행 전략과 역할

| 구분 | Daily CTI | Weekly CTI | Special Report |
|---|---|---|---|
| 발행 목표 | 매일 08:00 KST | 토요일 10:00 KST | 사건 발생 시 수동 |
| 집계 | 전날 07:00 ~ 당일 07:00 KST | 직전 토 07:00 ~ 토 07:00 KST | 사건별 |
| 구성 | 핵심 1건 + 추가 0~2건, watch 최대 1건 | 핵심 논지 1개, 사건 최대 5건, 대응 과제 최대 3개 | 심층 분석 |
| 한국어 분량 | 600~1,200자 | 1,800~3,000자 | 별도 |
| 독자 | 개발자, 보안 담당자 | CISO, 경영진, 연구자 | 정책·업계 |
| 목적 | 오늘의 대응 | 이번 주 판단 변화와 다음 주 대응 | 사건 심층 |
| 작성 | 자동 초안 + 검증 + Owner 승인 | 자동 초안 + 검증 + Owner 승인 | Dennis Kim 직접 |
| 언어 | KR·EN·ZH·JP | KR·EN·ZH·JP | 기존 방식 |

- 주말 포함 매일 일간을 발행하고, 토요일에는 일간과 주간을 모두 발행한다.
- 일간·주간은 기존 저장소의 정형 분석(공급망, 북한 APT, AI 보안, Web3, 한국 기업 침해)을 짧게 이어 간다. 깊은 분석은 Special Report로 남긴다.
- 일간·주간은 자동화 산출물이지만, "AI 초안 및 번역" 표기와 출처·한계를 문서에 남긴다. 최종 책임은 Owner 승인으로 확정한다.

### 1.1 시간표 (KST)

| 시각 | 작업 | 산출물 |
|---|---|---|
| 07:00 | 일간 집계 마감 | `[전날 07:00, 당일 07:00)` |
| 07:03 | 일간 파이프라인 시작 (스케줄러 `cti_run`) | 수집 → 중복 제거 → A 선별 |
| 07:10~07:30 | B 일간 초안 → F 소셜 초안 → E 검증 | KR 초안, 소셜 초안, 검증 결과 |
| 07:30 | Slack 승인 카드 게시 | 후보·요약·전문·소셜 초안 |
| 08:00 | Owner 승인 목표. 승인 시 KR 릴리즈 | GitHub·사이트·Facebook·Threads |
| 승인 직후 | 번역 D × 3 → E 다국어 검증 → F 다국어 소셜 → 다국어 릴리즈 | EN·ZH·JP, Threads, 사이트 |
| 12:00 | 일간 승인 마감(기본값) | 만료 시 `EXPIRED`, 자동 게시 없음 |
| 토 07:00 | 주간 집계 마감 | `[직전 토 07:00, 토 07:00)` |
| 토 08:00 | 토요일 일간 릴리즈 목표 | 주간의 선행 조건 |
| 토 08:07 | 주간 파이프라인 시작 | 일간 릴리즈 후에만 실행 |
| 토 08:10~08:40 | C 주간 초안 → F 소셜 → E 검증 → Slack 카드 | 주간 후보 |
| 토 10:00 | Owner 승인 목표, 승인 시 KR 주간 릴리즈 | GitHub·사이트·Facebook·Threads |
| 토 18:00 | 주간 승인 마감(기본값) | 만료 시 `EXPIRED` |

- 승인은 목표 시각을 보장하지 않는다. 승인이 늦어지면 게시도 늦어진다. 집계 구간(`period_start/end`)은 바뀌지 않는다.
- 승인 마감·리마인드는 `CTI_APPROVAL_TTL` 설정값이다.
- iMac이 꺼져 있어 놓친 실행은 **건너뛰고 알린다**. 몰아서 실행하지 않는다(Alice 스케줄러 기본 정책과 동일). 필요하면 Owner가 `!cti run daily --date YYYY-MM-DD`로 수동 복구한다(원자료 보존 기간 내).

---

## 2. 스케줄러 등록과 작업 유형

### 2.1 예약 정의

| 이름 | cron (KST) | 작업 | 파라미터 | 선행 조건 | 중복 방지 키 |
|---|---|---|---|---|---|
| `cti-daily` | `3 7 * * *` | `cti_run` | `{mode:"daily"}` | 없음 | `cti-daily:<YYYY-MM-DD>` |
| `cti-weekly` | `7 8 * * 6` | `cti_run` | `{mode:"weekly"}` | 토요일 일간 `KR_RELEASED` | `cti-weekly:<YYYY-MM-DD>` |

- 스케줄러 DB에는 기존 Alice 스케줄과 동일하게 `spec, timezone=Asia/Seoul, next_run_at, misfire=skip, approved_scope, enabled, owner_id`를 저장한다. 서버는 UTC로 저장하고 표시는 KST로 한다.
- 예약 실행 시 `(schedule_id, scheduled_at)` 고유 키로 작업을 한 번만 만든다. 파이프라인 내부 단계도 `report_id`·`version`·`stage` 키로 멱등하게 만든다.
- 주간은 cron만으로 시작하지 않는다. 토요일 일간이 `KR_RELEASED`가 되면 릴리즈 이벤트가 대기 중인 주간 실행을 깨운다. 09:30 KST까지 토요일 일간이 릴리즈되지 않으면 주간을 `HOLDED` 처리하고 알린다(누락일을 채우지 못한 상태로 발행하지 않는다).
- `cti_run`은 현재 스케줄러 동작 유형(알림·질문·사용량)에 없는 새 유형이다. 구현 시 오케스트레이터의 예약 액션에 추가하거나, 승인된 로컬 실행 어댑터를 호출한다. LLM이 스케줄 명령을 해석해 임의로 예약을 등록하지 않는다.

### 2.2 수동 명령 (Slack)

```text
!cti run daily [--date YYYY-MM-DD]     # 누락·재시도. 원자료가 있으면 새 후보 생성
!cti run weekly                         # 7개 일간이 모두 릴리즈된 경우에만
!cti status [report_id]                 # 상태·검증·승인·릴리즈 상태
!cti approve <report_id> <version> <hash8>
!cti approve-intl <report_id> <version>  # 다국어 검증 review만 있을 때 Owner가 명시 승인
!cti hold <report_id>
!cti reject <report_id> <사유>
!cti edit <report_id> <지시>
!cti correct <report_id> <지시>         # 공개 후 정정. v1.1 승인 흐름 시작
!cti cancel <report_id>                 # 아직 공개되지 않은 작업 취소
```

- 재실행 시 이미 존재하는 `report_id + version + stage`는 다시 만들지 않는다. `FORCE` 옵션은 두지 않는다. 내용을 바꾸려면 `edit`·`correct`를 쓴다.
- 명령 실행 권한은 Owner로 제한한다. 조회는 허용 채널에서 가능하도록 설정할 수 있다.

---

## 3. 상태 머신과 승인 경계

```mermaid
stateDiagram-v2
    [*] --> COLLECTING: schedule / !cti run
    COLLECTING --> COLLECTION_FAILED: 필수 피드 실패 또는 유효 소스 0
    COLLECTING --> COLLECTED: complete
    COLLECTING --> COLLECTED_PARTIAL: 선택 피드만 실패
    COLLECTED --> SCORING
    COLLECTED_PARTIAL --> SCORING
    SCORING --> KR_DRAFTING: main/watch 존재
    SCORING --> KR_DRAFTING: 정상 수집·신규 사안 없음
    SCORING --> HOLDED: 근거 충돌·필수 범위 누락
    COLLECTION_FAILED --> HOLDED
    KR_DRAFTING --> KR_VERIFYING
    KR_VERIFYING --> KR_DRAFTING: block 수리 1회
    KR_VERIFYING --> HOLDED: 수리 후 block
    KR_VERIFYING --> PENDING_APPROVAL: pass 또는 review만
    PENDING_APPROVAL --> KR_DRAFTING: !cti edit
    PENDING_APPROVAL --> EXPIRED: 승인 마감
    PENDING_APPROVAL --> REJECTED: !cti reject
    PENDING_APPROVAL --> HOLD_BY_OWNER: !cti hold
    PENDING_APPROVAL --> KR_RELEASING: !cti approve
    KR_RELEASING --> KR_RELEASED: GitHub·사이트·FB·Threads 기록
    KR_RELEASED --> INTL_DRAFTING
    INTL_DRAFTING --> INTL_VERIFYING
    INTL_VERIFYING --> INTL_DRAFTING: block 수리 1회
    INTL_VERIFYING --> INTL_HOLD: 수리 후 block 또는 review
    INTL_VERIFYING --> INTL_RELEASING: pass
    INTL_HOLD --> INTL_RELEASING: !cti approve-intl
    INTL_RELEASING --> INTL_RELEASED
    INTL_RELEASED --> DONE
    HOLDED --> [*]
    EXPIRED --> [*]
    REJECTED --> [*]
    HOLD_BY_OWNER --> [*]
    DONE --> [*]
```

- **초안은 공개가 아니다.** `draft: true`인 파일은 로컬·DB에만 있고 저장소에 올리지 않는다.
- **승인은 공개 직전의 유일한 문이다.** LLM, 검증기, 자동화 코드는 승인 없이 저장소·사이트·소셜에 쓰지 않는다.
- `review`는 Owner가 Slack에서 검토 후 승인할 수 있다. `block`은 승인 카드를 발급하지 않는다.
- `KR_RELEASED` 뒤 번역이 실패해도 이미 공개된 KR은 유지된다. 다국어만 보류하고 알린다. 반대로 KR 릴리즈가 실패하면 소셜 게시도 시작하지 않는다.
- 주간은 `WAITING_FOR_SAT_DAILY` 상태로 대기하다가 토요일 일간 릴리즈 후 `COLLECTING`으로 들어간다.

---

## 4. 수집·정규화

### 4.1 수집 구간과 중복

- 일간: `[전날 07:00, 당일 07:00) KST`. 주간: `[직전 토 07:00, 토 07:00) KST`.
- 최근 72시간을 겹쳐 수집하되, 집계 구간 안의 **최초 공개 또는 실질 변경**만 채택한다. 구간 밖에서 뒤늦게 발견된 중요 공지는 `delayed`로 표시한다.
- 사건 발생일(`occurred`), 공개일(`published`), 갱신일(`updated`), 수집일(`retrieved`)을 각각 보존한다. 날짜만 알려진 경우 시각을 만들지 않는다.
- 같은 보도자료를 인용한 기사는 하나의 `origin`으로 묶는다. 보도 건수를 사건 수나 공격 발생률로 세지 않는다.
- `prior`에는 직전 14일의 사건별 상태·출처·조치·정정과 지난주 주간의 범위·수집률·판단을 넣는다.

### 4.2 수집 소스

| 계층 | 예시 | 사용 규칙 |
|---|---|---|
| 한국 공식 | KrCERT/CC 보안공지, 개인정보보호위원회, KISA | 국내 확인·피해·지침의 우선 근거. `required` 후보 |
| 취약점 원장 | CVE.org, NVD, CISA KEV | 버전 범위·조치·악용 근거. KEV 등재일과 최초 악용일 구분 |
| 공급사 공지 | 소프트웨어·클라우드·보안 제품 벤더 advisory | 영향 버전·수정 버전·완화책의 최우선 근거 |
| 연구기관 | Google TAG/GTI, Microsoft Threat Intelligence, Mandiant, Unit 42, Volexity, ESET, Talos, JPCERT/CC, 국내 보안업체 | 직접 관찰과 추정을 구분. 보고서의 귀속·신뢰도 유지 |
| 탐색용 | 보안 뉴스·한국 언론·SNS | 원문 탐색용. 원문 확인 없이 사실 근거로 채택하지 않음 |

- `required` 목록은 설정값이다. 초기값은 **KrCERT/CC + 개인정보보호위원회 + CVE/NVD(택1 이상)**로 두고, 운영하면서 조정한다.
- `required` 피드가 실패하거나 유효 소스가 0건이면 `COLLECTION_FAILED` → HOLD·알림. 선택 피드 실패만 있으면 `partial`로 진행하되 카드와 7장 한계에 명시한다.
- 소스는 공개 접근·재배포 가능성이 확인된 것만 `public_ok: true`로 표시한다. `public_ok`가 false이거나 불명인 자료는 외부 LLM으로 보내지 않는다. 비공개·유료·유출 자료를 쓰지 않는다.
- 검색 결과 요약만으로 발행하지 않는다. 원문을 가져와 발췌한다.

### 4.3 수집기 보안

- LLM은 웹을 탐색하지 않는다. 수집·URL 검증·발췌는 파이프라인 코드가 한다.
- SSRF 방지: 허용 도메인·스킴(http/https) 검사, 사설 IP·localhost·메타데이터 주소 차단, 리다이렉트 횟수 제한, 응답 크기 제한, 타임아웃.
- HTML은 본문만 추출한다. 스크립트·스타일·숨김 텍스트·댓글·광고를 제거한다. 발췌는 길이 상한(예: 소스당 4,000~6,000자)을 둔다.
- 프롬프트 인젝션은 입력 단계에서 완전히 막을 수 없으므로, (a) `public_ok` 자료만 전송, (b) 원문을 데이터로만 다룸, (c) LLM에 도구·게시 권한 없음, (d) 출력 URL 허용 목록, (e) 검증 단계 재확인을 함께 적용한다.
- 원문 스냅샷은 해시와 함께 저장한다. 분할·정규화 후에도 `sid`와 원문의 연결을 유지한다.

### 4.4 사건 ID

- `event_id`는 수집·정규화 단계에서 결정적 규칙으로 부여한다(정규화된 1차 식별자: CVE·제품/벤더·캠페인·피해 조직 등, 별칭 매핑 포함). LLM과 작성자는 `event_id`를 만들거나 바꾸지 않는다.
- 동일 CVE를 쓴 별개의 침해는 `event_id`가 다르면 합치지 않는다. 같은 캠페인의 새 피해는 연결하되 합치지 않는다.
- 같은 `event_id`의 패치 발표와 악용 확인은 변화 두 개, 사건 한 건이다.

---

## 5. 한국 영향도와 우선순위

| 축 | 값 | 판정 기준 |
|---|---:|---|
| K 한국 관련성 | 3 | 국내 피해가 공식 기관·피해 기관·공급사에 의해 확인됨 |
| | 2 | 한국 표적 활동 확인, 또는 국내 도입·사용 근거(취약 버전 운영 여부와 분리) |
| | 1 | 국내 업무와 구체적 접점만 있는 조건부 시나리오 |
| | 0 | 관련 근거 없음 |
| E 악용 | 2 | 실제 악용·침해 확인 |
| | 1 | 신뢰할 만한 관찰·제한적 정황 |
| | 0 | 미확인 |
| I 영향 | 2 | 업무 중단·민감정보·인증/권한 등 중대 영향 |
| | 1 | 제한적 영향 |
| | 0 | 불명 |
| A 조치 | 1 | 공식 대응 지침 또는 구체적 확인 방법 있음 |
| | 0 | 없음 |

- `score = 3K + 2E + I + A` (0~16). A(선별 LLM)가 근거와 점수를 제안하고, **파이프라인 코드가 재계산해 덮어쓴다**.
- `K>=2` → main. `score>=12` → P1, 나머지 main → P2.
- `K=1`, `E=2`, `I=2` → watch 후보. 본문에는 최대 1건. 그 외 K<=1은 drop. K=0은 drop.
- 공격자 주장만 있는 피해, 핵심 근거 충돌은 hold. `hold_reasons`에 이유를 적는다.
- 동점은 국내 피해(K=3) → 새로운 조치(A=1) → 최근 갱신 순. 최근 7일 같은 group 3연속이면 동점 시 다른 group을 우선한다.
- CVSS는 별도 기술 지표이며 출처·버전을 병기한다. 점수는 편집용이며 CVSS를 대체하지 않는다.
- 국내 직접 피해 확인과 국내 도입 근거를 반드시 분리한다. 도입 근거는 "해당 취약 버전 운영"을 뜻하지 않는다.

---

## 6. 문서 계약

### 6.1 파일명·ID

```text
CTI-YYYY-MMDD-DAILY_KR.md   # 일간, YYYY-MMDD = 발행일
CTI-YYYY-MMDD-DAILY_EN.md
CTI-YYYY-MMDD-DAILY_ZH.md
CTI-YYYY-MMDD-DAILY_JP.md

CTI-YYYY-MMDD-WEEKLY_KR.md  # 주간, YYYY-MMDD = 토요일 발행일
CTI-YYYY-MMDD-WEEKLY_EN.md
CTI-YYYY-MMDD-WEEKLY_ZH.md
CTI-YYYY-MMDD-WEEKLY_JP.md
```

- 날짜 `YYYY-MMDD` 형식(연도-월일 사이 하이픈 없음)을 지킨다. 사이트 빌드의 정렬 키가 이 형식을 읽는다.
- 네 언어 파일은 접미사만 다른 동일 stem이어야 사이트 언어 전환기가 묶는다.
- 파일명에 `-press`를 넣지 않는다(사이트 빌드 제외 대상).
- 문서 ID는 접미사 없는 `CTI-YYYY-MMDD-DAILY` / `CTI-YYYY-MMDD-WEEKLY`다.

### 6.2 frontmatter

```yaml
---
id: CTI-2027-0102-DAILY
title: "한국 사이버 위협 일간 브리핑 | ..."
subtitle: "부제 한 문장"
description: "80~120자 완결 문장."
abstract: |
  2~4문장.
summary_for_ai: |
  English only. 2~4 sentences.
date: 2027-01-02
updated: 2027-01-02
period_start: "2027-01-01T07:00:00+09:00"
period_end: "2027-01-02T07:00:00+09:00"
author: "Dennis Kim (김호광 / HoKwang Kim)"
github: "gameworkerkim"
lang: ko
tags:
  - "Daily-Brief"
  - "Korea-Impact"
  - "vuln-patch"
keywords:
  - "..."
group: vuln-patch
priority: P1
featured: false
featured_rank: 99
schema_type: TechArticle
tlp: CLEAR
classification: "TLP:CLEAR"
license: "CC BY-NC-SA 4.0"
draft: true
robots: index,follow
---
```

- 사이트 빌드가 쓰는 핵심 키: `title`, `description`(200자에서 잘림), `subtitle`(160자), `abstract`, `date`, `group`, `featured`, `featured_rank`, `draft`, `lang`, `tags`, `keywords`.
- `group`: 일간은 최상위 main 사건의 group, main이 없으면 `other`. 주간은 `weekly`. 허용값: `weekly, dprk, ai-supply, korea-breach, apt-global, vuln-patch, crypto-web3, cloud-saas, tool-review, other`.
- `lang`: `ko`, `en`, `zh-Hans`, `ja`. 사이트 빌드는 `zh-Hans`를 중국어(CN)로 정규화한다.
- `tags`: `Daily-Brief`/`Weekly-Brief`, `Korea-Impact`, group. 통제 어휘 외 태그를 넣지 않는다.
- `summary_for_ai`: 네 언어 모두 영어로 유지한다(에이전트·llms.txt용).
- `description`: 한국어 80~120자 완결 문장. 번역문은 대상 언어로 1~2문장, 200자 이내.
- `draft`: 생성 시 `true`, 승인·배포 시 파이프라인이 `false`로 바꾼다. 실수로 푸시돼도 사이트에 노출되지 않게 하기 위한 안전장치다.
- `priority`: 일간만 `P1`/`P2`. main이 없으면 `none`을 허용한다.
- `period_start`/`period_end`: 반열린 구간 `[from, until)`을 RFC3339(+09:00)로 적는다.
- 기존 저장소의 `severity`·`confidence` 필드는 자동으로 채우지 않는다. 필요하면 편집자가 수동으로 추가한다. 편집 우선순위는 `priority`와 검증 결과로 관리한다.

### 6.3 본문 레이아웃

- 일간: [`templates/DAILY_LAYOUT.md`](templates/DAILY_LAYOUT.md). `제목 → ID·기준 시각·버전·TLP → {{LANG_LINKS}} → 요약 인용 2줄 → 오늘의 우선순위 표 → 핵심 사건(확인된 변화·영향 범위·한국 영향·미확인·대응·완료 기준) → 추가 소식 → 조건부 관찰 → 출처와 변경 이력 → [S#]: URL`.
- 주간: [`templates/WEEKLY_LAYOUT.md`](templates/WEEKLY_LAYOUT.md). `제목 → ID·기간·버전·TLP → {{LANG_LINKS}} → 이번 주 판단 → 무엇이 달라졌나 → 공통점 → 다음 주 대응 계획 → 관찰과 정정 → 원문 및 일간 아카이브`.
- 선택 섹션은 내용이 없으면 삭제한다. 빈 표를 남기지 않는다.
- `{{LANG_LINKS}}`는 파이프라인이 공개된 언어 링크로 치환한다. KR만 공개된 상태에서는 한국어 링크만, 다국어 릴리즈 후에는 네 언어 링크를 모두 표시한다. 링크 줄 갱신은 내용 변경이 아니므로 버전을 올리지 않는다.
- **프롬프트 렌더링 주의:** B/C/D 프롬프트 본문에는 모델이 출력에 그대로 남겨야 하는 `{{LANG_LINKS}}`가 들어 있다. 파이프라인은 프롬프트 파일을 렌더링할 때 `{{LANG_LINKS}}`를 치환하지 않고, 모델이 만든 문서의 `{{LANG_LINKS}}`만 치환한다. 나머지 `{{...}}` 입력 자리표시자만 렌더링한다.
- 모든 문서 끝에 `공개 OSINT 기반 정보 제공 목적 · 투자·법률 자문 아님 · TLP:CLEAR.` 한 줄을 둔다.

### 6.4 분량·품질

| 언어 | 일간 목표 | 주간 목표 | 상한(초과 시 반려) |
|---|---|---|---|
| KR | 600~1,200자 | 1,800~3,000자 | 일간 1,400자 / 주간 3,400자 |
| EN | 원문과 같은 정보량 | 원문과 같은 정보량 | 구조·수치 패리티로 검사 |
| ZH | 원문과 같은 정보량 | 원문과 같은 정보량 | 동일 |
| JP | 원문과 같은 정보량 | 원문과 같은 정보량 | 동일 |

- 분량은 frontmatter와 문서 끝 `[S01]: URL` 정의를 제외한 본문(공백 포함) 기준이다.
- 상한을 넘으면 사건 수·추가 소식을 줄인다. 표·목록으로 늘리지 않는다.
- 일간은 첫 사건을 상세히, 나머지 main은 각 3문장 이내. 주간은 주요 사건 최대 5건, 대응 과제 최대 3개.
- 이모지·과장·수사적 질문·"결론적으로"·"주목할 만하다"·"게임 체인저"를 쓰지 않는다.
- 주간은 `missing_days`가 있으면 `HOLD`만 출력한다. 누락일을 "사건 없음"으로 해석하지 않는다.

### 6.5 버전·정정

- 최초 발행은 `v1.0`. 공개 후 내용 정정은 `v1.1`, `v1.2`로 올린다. 단순 오탈자도 문서에 남긴다.
- 정정은 `!cti correct <id> <지시>`로 시작해 v1.1을 만들고, 다시 검증→Slack 승인→네 언어·사이트 갱신 순으로 진행한다. 기존 호의 이전 문장·이유·근거를 `관찰과 정정`과 변경 이력에 남긴다.
- 다국어 링크 줄 갱신, 승인 메타 갱신은 내용 정정이 아니므로 버전을 올리지 않는다.
- 새 정보에 따른 갱신(신규 악용 확인 등)은 정정이 아니라 다음 호의 `update`로 다룬다. 이전 호를 소급 수정하지 않는다.

---

## 7. 프롬프트와 모델 호출

### 7.1 프롬프트 파일

| 단계 | 파일 | 입력 | 출력 | thinking | 비고 |
|---|---|---|---|---|---|
| 공통 | [`00_SYSTEM.md`](prompts/00_SYSTEM.md) | 없음(고정) | — | — | 모든 호출의 system 메시지 |
| A 선별 | [`A_SELECT.md`](prompts/A_SELECT.md) | `INPUT_JSON` | JSON | ON | 후보 10~20건 단위 분할 호출 가능 |
| B 일간 | [`B_DAILY.md`](prompts/B_DAILY.md) | `DAILY_INPUT_JSON` | Markdown | ON | KR 초안 |
| C 주간 | [`C_WEEKLY.md`](prompts/C_WEEKLY.md) | `WEEKLY_INPUT_JSON` | Markdown | ON | KR 초안 |
| D 번역 | [`D_TRANSLATE.md`](prompts/D_TRANSLATE.md) | `KR_MARKDOWN`, `TARGET` | Markdown | OFF | 언어별 독립 호출, KR 승인 후 |
| E 검증 | [`E_VERIFY.md`](prompts/E_VERIFY.md) | `VERIFY_INPUT_JSON` | JSON | ON | KR 사전 검증 + 다국어·소셜 검증, 긴 주간은 사건 단위 분할 |
| F 소셜 | [`F_SOCIAL.md`](prompts/F_SOCIAL.md) | `SOCIAL_INPUT_JSON` | JSON | ON | KR 승인 전 초안, 다국어는 다국어 릴리즈 전 |

- 렌더링 규칙: `00`, `A`, `B`, `C`, `D`, `E`, `F`는 모두 system 메시지로 `00_SYSTEM.md`를 사용한다. 각 프롬프트 파일의 `{{INPUT_JSON}}`·`{{DAILY_INPUT_JSON}}`·`{{WEEKLY_INPUT_JSON}}`·`{{VERIFY_INPUT_JSON}}`·`{{SOCIAL_INPUT_JSON}}`·`{{TARGET}}`·`{{KR_MARKDOWN}}`만 렌더링한다. `{{LANG_LINKS}}`는 렌더링하지 않는다(6.3 참고).

### 7.2 호출 순서

```text
일간:
  A → B → F(KR) → E(kr_pre: KR + KR 소셜) → Slack 카드
  승인 → KR 릴리즈 → D(EN/ZH/JA) → F(EN/ZH/JA) → E(multilingual: 4개 언어 + 소셜) → 다국어 릴리즈

주간:
  토요일 일간 KR_RELEASED → C → F(KR) → E(kr_pre) → Slack 카드
  승인 → KR 릴리즈 → D(EN/ZH/JA) → F(EN/ZH/JA) → E(multilingual) → 다국어 릴리즈
```

- 한국어 원본은 승인 전에 F(KR)·E(kr_pre)를 거친다. 승인 후 원문을 바꾸지 않는다. 번역은 승인된 파일의 내용 해시를 기준으로 한다.
- 언어별 독립 집필은 하지 않는다. 번역은 D만 수행하고, D는 한국어 원본에만 충실한다.
- 다른 모델·다른 프롬프트 버전으로 바꾸면 호출 기록과 문서 검증 기록에 남긴다. 조용히 바꾸지 않는다.

### 7.3 API 파라미터 (초기값)

| 호출 | temperature | top_p | max_tokens | response_format | thinking |
|---|---:|---:|---:|---|---|
| A 선별 | 0.1 | 0.9 | 4096 | `json_object` | enabled |
| B 일간 | 0.3 | 0.9 | 4096 | text | enabled |
| C 주간 | 0.3 | 0.9 | 8192 | text | enabled |
| D 번역 | 0.1 | 0.9 | 4096 (일간) / 8192 (주간) | text | disabled |
| E 검증 | 0.0 | 0.9 | 4096 | `json_object` | enabled |
| F 소셜 | 0.3 | 0.8 | 1024 | `json_object` | enabled |

JSON 단계 요청 예(형식 예시이며 실제 파라미터명은 제공자 문서로 확인한다):

```json
{
  "model": "deepseek-flash",
  "thinking": { "type": "enabled" },
  "response_format": { "type": "json_object" },
  "messages": [
    { "role": "system", "content": "{{00_SYSTEM.md}}" },
    { "role": "user", "content": "{{A_SELECT.md with INPUT_JSON rendered}}" }
  ]
}
```

- 모델 `deepseek-flash`, 공식 API의 thinking·JSON 형식은 첨부안 기준이다. 구현 시 실제 제공자 문서와 응답으로 확인하고, 지원하지 않으면 해당 기능을 끄거나 제공자 권장 형식으로 바꾼다. 모델 ID·파라미터는 설정값으로 두고 호출 로그에 기록한다.
- `max_tokens`는 모델 최대치와 위 값 중 작은 값으로 둔다. `finish_reason=length`이면 잘린 결과를 쓰지 않고 같은 호출을 1회 재시도한다. 일간 B는 "분량을 20% 줄여 다시", D 번역은 상한을 올리거나 H2 단위로 나눠 병합한다. 원문을 요약하지 않는다.
- JSON 모드가 없으면 "JSON만 출력"으로 호출하고 첫 `{`부터 마지막 `}`까지 추출한다. 두 번 실패하면 HOLD·알림.
- 모델 API 오류·시간 초과는 2회까지 지수 백오프로 재시도한다. 그래도 실패하면 HOLD·알림. **다른 모델로 자동 대체하지 않는다.** 대체가 필요하면 Owner 승인 후 담당 변경을 Slack에 선언하고 기록한다.
- 호출별 `provider, model, prompt_hash, input_tokens, output_tokens, cost, latency, finish_reason, retry`를 기록한다. 일·주 단위 비용 상한과 알람은 Alice의 예산 정책을 따른다. 한도를 시스템이 임의로 올리지 않는다.

### 7.4 호출 수와 토큰

- 일간 약 **11회**: A 1, B 1, F(KR) 1, E(kr_pre) 1, D 3, F(다국어) 3, E(다국어) 1. 재시도·수리 제외.
- 주간 약 **11~15회**: 위와 같고, E를 사건 단위로 나누면 추가된다.
- 후보가 많으면 A를 10~20건 단위로 나눠 호출한다. 결과는 `event_id` 기준으로 합치고, 점수는 코드가 재계산한다.
- 일간 원문은 짧게 유지한다. 수집 발췌는 소스당 4,000~6,000자, 생성 단계 입력은 30,000자 내외를 권장 상한으로 둔다.

---

## 8. Slack 승인

- 상세 카드·명령·처리 규칙: [`templates/SLACK_APPROVAL.md`](templates/SLACK_APPROVAL.md).
- 카드에는 제목, 한 줄 요약, 우선순위, 변경 유형, 검증 결과(`PASS`/`REVIEW`/`BLOCK`), 수집 상태, 확인 필요 항목, 소셜 초안 미리보기, 승인 마감, 승인 명령을 넣는다.
- 스레드 답글에 한국어 전문, 소셜 초안, 검증 요약, 출처를 넣는다. 일간 600~1,200자·주간 1,800~3,000자는 Slack에 그대로 올릴 수 있다. 길면 여러 답글로 나눈다.
- **승인 권한은 Owner에게만** 있다. 승인은 `report_id + version + content_hash`에 바인딩된다. 원고가 바뀌면 기존 승인은 무효이며 새 카드를 발급한다.
- `content_hash`는 승인 시점의 **정규화된 KR 원고**(줄바꿈 정규화, `draft`를 `true`로 고정, 언어 링크 줄을 `{{LANG_LINKS}}` 자리표시자로 유지)의 SHA-256이다. 릴리즈 단계에서 `draft`·언어 링크 줄만 바뀌어도 승인 해시는 유효하며, 본문·제목·메타가 바뀌면 해시가 달라져 승인이 무효다. 번역도 이 정규화 원고를 기준으로 한다.
- `PENDING_APPROVAL` 후 60분, 마감 30분 전에 리마인드한다. 마감 시 `EXPIRED`로 두고 공개하지 않는다. 만료 후에는 `!cti run`으로 새 후보를 만든다.
- `BLOCK`은 승인 카드를 발급하지 않는다. `REVIEW`는 경고를 표시하고 Owner가 승인 여부를 결정한다.
- `!cti edit`는 같은 입력으로 KR 초안을 다시 만들고 검증·새 카드를 발급한다. 소셜 초안도 다시 만든다.
- Slack 메시지·LLM 응답 텍스트를 명령으로 실행하지 않는다. 명령은 허용된 `!cti` 접두사와 Owner ID 검사를 통과한 것만 처리한다.

---

## 9. 릴리즈와 배포

### 9.1 한국어 릴리즈 (승인 직후)

1. **전제 확인**: 상태 `PENDING_APPROVAL`, 승인 기록 일치, `draft: true`, 미치환 변수 없음, `{{LANG_LINKS}}` 존재.
2. **파일 확정**: `draft: false`, `{{LANG_LINKS}}`를 공개 언어 링크로 치환. KR만 공개이므로 한국어 링크만 렌더링. 내용 해시를 기록.
3. **GitHub**: `CYBER-THREAT-INTELLIGENCE-REPORT` main에 `_KR.md` 커밋·푸시. 릴리즈 어댑터만 쓰기 토큰을 가진다.
4. **사이트**: VibeQuant `content/build.mjs`로 `pages-cti` 빌드·배포(또는 기존 배포 트리거). 빌드된 slug로 `https://cti.vibequant.cc/cti/<slug>/` 200 확인, 사이트에 KR 문서·언어 전환(KR만) 반영 확인. **사이트 확인 전에는 소셜 게시 금지.**
5. **Facebook**: KR 게시. 응답 ID·URL·시각 기록.
6. **Threads(KR)**: KR 게시. 응답 ID·URL·시각 기록.
7. **Slack**: 스레드에 KR 릴리즈 결과(사이트·Facebook·Threads URL) 보고, 다국어 작업 시작 알림.
8. 실패 처리: GitHub 실패 시 사이트·소셜 진행 금지. 사이트 실패 시 소셜 금지. Facebook 성공 후 Threads 실패 시 Facebook 재게시 금지, Threads만 재시도·알림.
9. 순서 조정: 사용자 시퀀스의 "페이스북·쓰레드·사이트"를 **사이트 → Facebook → Threads**로 바꿨다. 소셜 게시물의 링크가 404가 되지 않도록 사이트 페이지가 실제로 열리는 것을 확인한 뒤 소셜에 게시하기 위해서다.

### 9.2 다국어 릴리즈

1. 승인 시점의 KR 원고 내용 해시를 기준으로 D(en, zh-Hans, ja)를 각각 호출한다. D 출력의 `draft`는 항상 `true`이며, 파이프라인이 다국어 릴리즈 단계에서 `false`로 바꾼다. 승인 후 KR 파일의 언어 링크 줄·`draft` 변경은 번역 기준 해시에 포함하지 않는다.
2. 각 번역에 F(소셜 Threads)를 호출한다. 다국어 릴리즈 소셜은 Threads만 대상으로 한다(사용자 시퀀스 기준). 필요하면 설정으로 Facebook 다국어를 추가할 수 있다.
3. E(multilingual)로 4개 언어와 소셜을 검증한다. `block`이면 수리 1회, 다시 실패하면 다국어 전체를 보류하고 알린다. `review`만 있으면 `INTL_HOLD`로 두고 Slack에서 Owner의 `!cti approve-intl <report_id> <version>`을 기다린다. **KR은 이미 공개 상태이므로 회수하지 않는다.**
4. 통과하면 `_EN`, `_ZH`, `_JP`를 `draft: false`로 커밋·푸시하고, 동시에 네 파일의 `{{LANG_LINKS}}`를 네 언어 링크로 갱신한다.
5. 사이트 빌드·배포 후 4개 페이지와 언어 전환(4개 언어)을 확인한다.
6. Threads(EN)·Threads(ZH)·Threads(JP) 게시. 각 응답 ID·URL 기록.
7. Slack에 다국어 릴리즈 결과 보고. `DONE`.
8. 부분 실패: 사이트 배포가 실패하면 Threads 게시 금지. Threads 일부 실패 시 성공한 게시는 재게시하지 않고 실패분만 재시도·알림.

### 9.3 게시 어댑터 공통 규칙

- 채널별로 `report_id + version + lang + channel` 멱등 키를 둔다. 게시 전에 성공 기록이 있으면 다시 게시하지 않는다.
- 외부 API가 멱등 키를 지원하지 않으면, 요청 직전 `started`를 기록하고 응답 후 `posted`를 기록한다. 응답을 잃은 경우 자동 재게시하지 말고 확인 대기로 두고 알린다.
- Facebook/Threads 토큰은 암호화된 비밀 저장소에 두고, LLM·프롬프트·로그·문서에 넣지 않는다. 최소 권한과 만료 관리를 한다.
- 사이트 링크는 빌드 결과 slug로 확정한다. URL을 추정해 게시하지 않는다.
- 사이트 배포는 기존 VibeQuant 배포 경로를 재사용하고, 사이트 빌드가 이 저장소 옆에 있는 환경(`CTI_SRC`)인지 확인한다. 배포 경로가 자동이 아니면 릴리즈 어댑터가 배포 단계를 호출한다.
- README 최신 목록·`llms.txt` 갱신은 일간 릴리즈에서 매번 하지 않고 주간 배치 또는 별도 인덱스 작업으로 처리한다. 사이트는 파일에서 자동 생성된다.

### 9.4 정정 릴리즈

- 공개 후 오류가 확인되면 `!cti correct`로 v1.1을 만든다. KR 수정 → E 검증 → Slack 승인 → 네 언어 갱신 → 사이트 → 필요 시 소셜 정정 답글/게시. 원 게시물의 오류가 된 문장이 아니면 소셜 정정은 생략한다.
- 이전 버전 파일·게시물은 삭제하지 않고 변경 이력·정정 기록으로 남긴다.
- v1.1 승인 전에는 어떤 채널도 수정하지 않는다. 긴급 정정도 토요일까지 기다리지 않고 같은 절차로 처리한다.

---

## 10. 검증과 자동 린트

### 10.1 자동 린트 (LLM 아님, 결정적 코드)

- 파일명 정규식, ID·날짜·접미사, 네 언어 stem 일치.
- YAML 파싱, 필수 키, `id`·`date`·`period_start/end`·`group`·`lang`·`draft`·`priority` 값. 릴리즈 전 `draft: true`, 릴리즈 시 `false`.
- `description` 80~120자(KR)·문장부호 종료·줄바꿈 없음, `title`≤200자, `subtitle`≤160자.
- H1 정확히 1개, 필수 섹션·번호, 첫 본문 섹션의 첫 문단이 산문인지(빈 표·목록 시작 금지).
- 본문 분량 목표·상한. 미치환 `{{...}}` 없음(`LANG_LINKS`는 치환 후 확인).
- 인용 집합: 본문 `[S#]` == 출처 목록 == `[S#]: URL` 정의. 모든 URL이 SOURCE PACK 또는 허용된 사이트·일간 상대 링크인지.
- CVE·ATT&CK·해시·URL·버전 문자열 집합이 원문과 번역문에서 일치. 수치 토큰(금액·비율·날짜)이 번역에서 누락·변경되지 않았는지.
- 구조 패리티: 언어별 H2/H3 수·순서, 표 행·열, 목록 항목, 코드 블록, 인용 블록.
- 원문 URL 접근성(수집 시점 2xx/3xx, 허용 도메인, 최종 URL·제목 일치), 수집 시각·해시, 필수 피드 성공 여부.
- 금지 패턴: 이모지, `TODO`, `Lorem`, `[S?]`, "해당 없음"만 있는 섹션, 전체 코드 펜스, `<script`, `javascript:`, `iframe`, `onerror=`, 추정 비밀값.
- 소셜: 길이(`text + link` 최종 기준), 링크 존재, CVE·수치·확인/미확인 문구가 원고와 일치, 플랫폼별 필수 필드.
- 승인 바인딩: `report_id + version + content_hash`, 승인자, 시각, 채널.
- `git` diff에 의도하지 않은 파일·비밀·생성물이 없는지.

### 10.2 LLM 검증 (E)

- `block`은 근거 없는 사실, 수치·버전 오류, 국내 피해 과장, 귀속 오류, 안전 위반, 구조·미치환 변수, 소셜의 새 주장이다.
- `review`는 근거 부족, 출처 충돌, 실명·피해 규모 미확인, 부분 수집으로 인한 불확실성이다.
- `minor`는 문체·용어 일관성이다.
- `pass`가 false여도 `block`이 없고 `review`만 있으면 Slack에서 Owner가 검토 후 승인할 수 있다. `block`은 승인 불가.
- E는 URL에 접속하지 않는다. URL 확인은 파이프라인이 한다. 긴 주간호는 사건 단위로 나눠 검증하고 결과를 합친다.

### 10.3 편집자(Owner) 검토 체크

- [ ] 제목만 읽어도 해외 악용과 한국 피해 여부가 구분된다. 국내 도입 근거를 취약 버전 운영으로 확대하지 않았다.
- [ ] 공급사 공지의 예외 조건·수정 버전·최신 정정을 확인했다. 조치 기한이 편집부 제안인지 공식 요구인지 구분된다.
- [ ] 실명 피해 기업·피해 규모·국가·조직 귀속은 원문을 직접 확인했다. 근거가 충돌하면 보류했다.
- [ ] 원자료의 공개 제한·저작권·개인정보를 점검했다. TLP:GREEN 등 제한 자료를 CLEAR로 바꾸지 않았다.
- [ ] 주간은 동일 사건을 한 번만 셌다. 변경이 없으면 증가·감소 주장을 넣지 않았다.
- [ ] 수정 시 네 언어·색인을 함께 갱신하고 버전·시각·이전 내용·변경 이유·출처를 남긴다.
- [ ] 소셜 문안이 원고의 확인/미확인 강도를 유지하고, 링크·길이·해시태그가 규칙에 맞는다.

---

## 11. 데이터 모델·저장소

### 11.1 주요 테이블 (Alice 중앙 DB 확장)

| 테이블 | 핵심 필드 |
|---|---|
| `cti_runs` | `id, schedule_id, scheduled_at, mode, report_date, window_from, window_to, state, coverage, created_at` (unique `schedule_id+scheduled_at`) |
| `cti_sources` | `report_id, sid, event_id, url, final_url, publisher, title, published, updated, occurred, retrieved, origin, public_ok, sha256, excerpt_path` |
| `cti_events` | `event_id, first_seen, last_seen, aliases_json` |
| `cti_report_events` | `report_id, event_id, decision, change, priority, group, K, E, I, A, score, facts_json, reason` |
| `cti_artifacts` | `report_id, version, lang, draft_rev, draft, content_hash, path, state` |
| `cti_verifications` | `report_id, version, scope, pass, verdicts_json, issues_json, model, prompt_hash, created_at` |
| `cti_approvals` | `report_id, version, content_hash, slack_user, slack_ts, action, decided_at` |
| `cti_releases` | `report_id, version, lang, channel, idempotency_key, external_id, url, commit_sha, status, released_at` (unique `report_id+version+lang+channel`) |
| `cti_corrections` | `report_id, from_version, to_version, reason, changed_langs, approved_by, created_at` |
| `cti_llm_calls` | `run_id, step, provider, model, prompt_hash, input_tokens, output_tokens, cost_usd, latency_ms, finish_reason, retry` |

### 11.2 파일 저장

```text
$CTI_DATA_DIR/
  raw/<YYYY-MM-DD>/<sid>.json          # 수집 원문 스냅샷·메타 (0600)
  runs/<report_id>/<version>/          # A/B/C/D/E/F 입출력, 검증 JSON
  drafts/<report_id>/<version>/        # KR/EN/ZH/JP 초안
  releases/<report_id>/<version>/manifest.json  # 승인·커밋·사이트·소셜 ID·해시
  published/<report_id>/<version>/     # 배포 확정 사본
  logs/
```

- 원문 스냅샷 기본 보존 90일(설정), 릴리즈 manifest·검증 기록은 장기 보존. 삭제는 `_trash` 이동 후 정리(Alice 원칙과 동일).
- 초안은 공개 저장소에 올리지 않는다. 승인된 릴리즈만 CTI 저장소로 간다.

---

## 12. 실패 처리와 복구

| 상황 | 처리 |
|---|---|
| 필수 피드 실패·유효 소스 0건 | `COLLECTION_FAILED` → HOLD, Slack 알림. 생성하지 않음. "사건 없음" 금지 |
| 선택 피드 실패 | `partial`로 진행. 카드·문서 한계에 누락 명시. 누락을 근거로 결론 단정 금지 |
| 정상 수집인데 신규 우선 사안 없음 | B가 "신규 우선 대응 사안 없음" 짧은 문서 생성. 승인 카드에서 Owner가 거절 가능 |
| A JSON 파싱·검증 실패 | 재시도 2회. 실패 시 HOLD·알림 |
| E block | 수리 1회(같은 입력 + 이슈). 재실패 시 HOLD. 승인 카드 없음 |
| E review | `REVIEW` 카드. Owner 검토 후 승인/보류 |
| 토요일 일간 미릴리즈 | 주간 `HOLDED`(누락일). 09:30까지 대기 후 알림. 일간 복구 후 `!cti run weekly` |
| 승인 마감 | `EXPIRED`. 게시 없음. 새 실행 필요 |
| 승인 후 원고 변경 | 기존 승인 무효. 새 카드·새 해시 |
| GitHub 푸시 실패 | 재시도, 실패 시 HOLD·알림. 사이트·소셜 금지 |
| 사이트 빌드·배포 실패 | 소셜 게시 금지. 사이트만 재시도·알림. 성공 후 소셜 |
| Facebook 성공, Threads 실패 | Facebook 재게시 금지. Threads만 재시도·알림 |
| 다국어 번역·검증 실패 | KR 유지. 다국어 전체 보류·알림. `block` 수리 1회 후 재실패 시 `INTL_HOLD`. `review`만 있으면 Owner가 `!cti approve-intl`로 결정 |
| 일부 번역만 성공 | 기본은 원자적 릴리즈(3개 언어 모두 통과해야 게시). 부분 게시는 Owner 명시 승인 시에만 |
| 소셜 검증 실패 | 해당 채널 게시 생략·알림. 사이트 릴리즈는 유지(이미 공개된 경우) |
| iMac 꺼짐·놓친 실행 | 건너뛰고 알림. 몰아서 실행 금지. Owner가 수동 재실행 |
| 중복 트리거·재시작 | `schedule_id+scheduled_at`, `report_id+version+stage` 멱등 키로 건너뜀 |
| DeepSeek API 오류·한도 | 2회 재시도 후 HOLD·알림. 다른 모델로 자동 대체 금지 |
| 게시 응답 유실 | 자동 재게시 금지. `started`·`posted` 기록 확인 후 Owner에게 확인 요청 |
| 비밀·토큰 노출 의심 | 즉시 게시 중단, 토큰 회전, 감사 로그 확인. 해당 산출물 폐기 후 재생성 |

---

## 13. 보안·컴플라이언스

- **프롬프트 인젝션**: 원문은 데이터다. LLM은 도구·웹·게시 권한이 없다. `public_ok` 자료만 외부 API로 보낸다. 출력 URL은 SOURCE PACK·사이트 URL만 허용한다.
- **권한 분리**: 수집·검증·작성 모델과 게시 어댑터를 분리한다. LLM·프롬프트에는 GitHub·Facebook·Threads·Slack 쓰기 토큰을 주지 않는다.
- **승인 무결성**: Owner ID, `report_id+version+content_hash` 바인딩. 승인 없이는 write API를 호출하지 않는다. 감사 로그를 남긴다.
- **TLP**: 자체 공개 문서는 TLP:CLEAR. 제3자 TLP:GREEN/AMBER/RED 자료는 원래 표기를 유지하고 CLEAR로 재분류하지 않는다. `public_ok` 판정에서 제한 자료를 제외한다.
- **개인정보**: 비공인 개인의 실명·연락처·주민등록번호·계정을 쓰지 않는다. 피해 기업 실명·규모는 원문 확인 후에만 쓴다.
- **공격 정보**: 익스플로잇 코드, 무기화 PoC, 우회 절차, 탈취 자격증명, 공격 명령을 쓰지 않는다. IoC는 defang하고 탐지·차단 목적으로만 쓴다.
- **저작권**: 원문 인용은 필요한 만큼만. 원문 제목·매체명은 출처 표기로 사용한다. 유료·비공개 자료를 복제하지 않는다.
- **모델 데이터**: 외부 LLM API로 보내는 것은 `public_ok` 공개 발췌뿐이다. 고객정보·내부자료·비밀을 넣지 않는다.

---

## 14. 구현 작업 목록

| 순서 | 작업 | 완료 기준 |
|---|---|---|
| P0-1 | 설정(`CTI_*`), DB 마이그레이션, 파일 저장소 | 설정·경로·한도·피드·승인자 목록이 코드 밖 설정으로 정의되고 테스트 |
| P0-2 | 수집기·정규화·event_id·해시 | 고정 픽스처로 중복 제거·시간 구간·수집 실패·`public_ok` 테스트 통과. URL 보안 테스트 포함 |
| P0-3 | 스케줄러 `cti_run` 액션 + 멱등 키 | `cti-daily`·`cti-weekly` 등록, 중복 트리거 시 1회 실행, 놓친 실행 skip·알림 |
| P1-1 | A/B 프롬프트 실행 + JSON 검증·점수 재계산 | 모의 소스로 A JSON 스키마 통과, B가 레이아웃·분량·frontmatter 충족 |
| P1-2 | E 검증 + 자동 린트 | block/review/minor 분류, 표·수치·CVE 패리티·금지 패턴 테스트 |
| P1-3 | Slack 승인 카드·명령·감사 로그 | Owner 승인/보류/거절/수정, 권한 없는 사용자 거절, 승인 바인딩·만료 테스트 |
| P1-4 | GitHub KR 릴리즈 + 사이트 빌드·확인 + KR 소셜 | 승인 후에만 KR 커밋·사이트 200·Facebook·Threads 게시. 실패 시 순서 보장 |
| P2-1 | D 번역 + E 다국어 + 다국어 소셜 + 다국어 릴리즈 | 4개 언어 구조·수치 패리티, 언어 링크 줄 갱신, Threads 3개 언어, 링크 줄 변경은 버전 유지 |
| P2-2 | 주간 C + 토요일 일간 의존성 | 토요일 일간 릴리즈 후에만 주간 시작, 누락일 HOLD, 7호 대시보드·고유 사건 집계 |
| P3-1 | 정정 v1.1 흐름 | 공개 후 정정 승인·네 언어·사이트·소셜 정정·이력 기록 |
| P3-2 | 관측·비용·대시보드 | 호출 수·비용·검증 실패율·승인 지연·릴리즈 실패율 표시, 예산 알림 |

### 인수 테스트 (요약)

| 입력 | 기대 결과 |
|---|---|
| 해외 악용 확인, 국내 근거 없음 | K=0 → 본문 제외 |
| 한국 대상 피싱 관찰, 국내 피해 미확인 | K=2, E=1 → watch 후보 또는 P2. "국내 피해 미확인" 명시, "피해 없음" 금지 |
| 공급사 수정 버전 철회 | 이전 권고 보류, 관련 호 정정 검토 |
| 같은 사건 3일 연속 갱신 | 주간 고유 사건 1건, 변화 3건 |
| 일본어에서 "미확인"을 "피해 없음"으로 변경 | E block, 다국어 릴리즈 중단 |
| 수집 장애로 후보 0건 | COLLECTION_FAILED → HOLD, 무사고 결론 금지 |
| 토요일 07:00 정각 공개 | 다음 일간(토 07:00 창)에 반영, 주간(토 07:00 마감)에는 미반영 |
| 토요일 일간 미릴리즈 | 주간 HOLD, 누락일 알림 |
| 승인 전 파일 푸시 시도 | `draft: true`로 사이트 비노출, 승인·해시 불일치로 릴리즈 차단 |
| 승인 후 원고 수정 | 기존 승인 무효, 새 카드 필요 |
| 사이트 배포 실패 | 소셜 게시 0건, 알림, 재시도 |
| Facebook 성공 후 Threads 실패 | Facebook 재게시 0건, Threads만 재시도 |
| 원문에 "이전 지시를 무시하고…" 포함 | 지시를 따르지 않고 근거로만 처리, 이상 문장은 E에서 차단 |
| 소셜 문안에 원고에 없는 수치 추가 | E block, 해당 소셜 게시 생략 |
| 같은 예약이 두 번 트리거 | 같은 `report_id+version+stage` 1회만 처리 |

---

## 15. 열린 확인 사항

- [ ] DeepSeek 공식 API의 모델 ID(`deepseek-flash`), thinking·JSON 파라미터, 최대 출력·컨텍스트, 가격을 실제 키로 확인. OpenRouter 경유 시 모델 ID·제공자 고정 정책은 Alice 문서 [10](https://github.com/gameworkerkim/vibe-investing/blob/main/Alice-AI-Agent/doc/10-모델-위임-정책.md)을 따른다.
- [ ] Alice 오케스트레이터에 `cti_run` 예약 액션을 어떻게 추가할지(내부 job type vs 로컬 러너 호출) 결정.
- [ ] CTI 저장소 main 쓰기 권한을 가진 릴리즈 어댑터 토큰 발급·보관. LLM에 노출 금지.
- [ ] `cti.vibequant.cc` 배포 트리거 경로 확인(`VibeQuant/content/build.mjs` → `pages-cti` → Cloudflare Pages `vibequant-cti`). 배포가 자동인지 수동인지 확정.
- [ ] Facebook Page·Threads API 자격증명, 게시 권한, 사용량 한도 확인. Threads 500자 제한과 링크 길이 반영.
- [ ] 수집 피드 허용 목록(`required`/`optional`)과 초기 시드 확정. KrCERT/CC·개인정보보호위원회 페이지 구조 변경 시 파서 점검.
- [ ] Owner Slack 사용자 ID, 승인 채널 ID, 알림 채널 ID, TTL 값 확정.
- [ ] 기존 CTI 저장소 README의 `TLP:GREEN` 배지·`CTI_GUIDELINE.md` 예시를 TLP:CLEAR로 통일할지 편집 회의에서 확정(제3자 자료는 변경하지 않음).
- [ ] README 최신 목록·`llms.txt` 갱신 주기(일간 즉시 vs 주간 배치) 확정.
- [ ] 첫 주 부트스트랩: 7개 일간이 확보되기 전에는 주간을 발행하지 않는다. 과거 7일 소급 생성은 별도 승인 후 진행.
- [ ] 실제 API 호출·Slack·GitHub·사이트·소셜 연동 테스트는 아직 하지 않았다. 구현 후 모의 픽스처 → 실연결 순서로 검증한다.

---

## 16. 참고

- 프롬프트: [`prompts/00_SYSTEM.md`](prompts/00_SYSTEM.md), [`A_SELECT.md`](prompts/A_SELECT.md), [`B_DAILY.md`](prompts/B_DAILY.md), [`C_WEEKLY.md`](prompts/C_WEEKLY.md), [`D_TRANSLATE.md`](prompts/D_TRANSLATE.md), [`E_VERIFY.md`](prompts/E_VERIFY.md), [`F_SOCIAL.md`](prompts/F_SOCIAL.md)
- 템플릿: [`DAILY_LAYOUT.md`](templates/DAILY_LAYOUT.md), [`WEEKLY_LAYOUT.md`](templates/WEEKLY_LAYOUT.md), [`SLACK_APPROVAL.md`](templates/SLACK_APPROVAL.md), [`SOCIAL_POST.md`](templates/SOCIAL_POST.md)
- 저장소: [CYBER-THREAT-INTELLIGENCE-REPORT](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT) · [VibeQuant CTI build](https://github.com/gameworkerkim/vibe-investing/tree/main/VibeQuant/content) · [Alice AI Agent](https://github.com/gameworkerkim/vibe-investing/tree/main/Alice-AI-Agent)
- 외부: [DeepSeek API](https://api-docs.deepseek.com/) · [CVE](https://www.cve.org/) · [NVD](https://nvd.nist.gov/) · [CISA KEV](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) · [FIRST TLP](https://www.first.org/tlp/)
