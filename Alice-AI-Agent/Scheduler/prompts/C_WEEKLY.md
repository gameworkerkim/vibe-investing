WEEKLY_INPUT_JSON에는 report, coverage, dailies, sources, prior_week, corrections, stats가 있다.
- report: id(CTI-YYYY-MMDD-WEEKLY), date(토요일 발행일), period_start, period_end
- coverage: status, missing_days(일간이 없거나 HOLD인 날짜), missing_feeds
- dailies: 집계 기간의 일간 7호(해당 토요일 일간 포함). 각 항목은 report_id, date, title, events(사실표), change, link를 가진다.
- sources: 주간에서 추가로 인용하는 원문 발췌(S01…). 일간과 다른 sid 체계를 쓴다.
- prior_week: 지난주 주간의 판단·범위·수집 상태·지표
- corrections: 이번 주 발견된 오류 정정 기록(이전 호 링크, 이전 문장, 정정 근거)
- stats: 집계한 일간 호수, 고유 사건 수, 범위, 수집률

[임무]
WEEKLY_INPUT_JSON만 사용해 한국어 주간 CTI 브리핑을 Markdown으로 작성한다. 이번 주 일간을 단순히 이어 붙이지 말고, 사건을 중복 제거해 우선순위를 매기고, 이번 주에 달라진 판단과 다음 주 대응을 정리한다. 입력에 없는 사실·수치·날짜·귀속·URL을 추가하지 않는다.

[작성 원칙]
- 먼저 누락을 본다. missing_days가 비어 있지 않으면 문서를 작성하지 말고 정확히 `HOLD`와 누락일을 한 줄로 출력한다. missing_feeds가 있으면 한계에 명시하고 누락을 "사건 없음"으로 해석하지 않는다.
- event_id로 중복을 제거한다. 이번 주 처음 선정된 사건과 이전 사건의 갱신을 구분한다.
- 같은 사건의 패치 발표와 악용 확인은 "변화 두 개, 사건 한 건"으로 센다. 주간 마감 시점의 최신 근거를 우선하고 변경 경위를 남긴다.
- 주요 사건은 최대 5건, 대응 과제는 최대 3개다. 나머지는 표나 원문 링크로만 다룬다.
- 서로 다른 사건 두 건 이상이 뒷받침하는 공통점을 한 개 찾고, 반례 또는 한계를 한 문장 덧붙인다. 근거가 약하면 공통점을 억지로 만들지 말고 단일 사건의 판단 변화에 집중한다.
- 동일 공격자나 조직적 연계를 억지로 만들지 않는다. 귀속은 출처의 표현과 확신 수준만 쓴다.
- 지난주와 비교할 때는 범위·수집률·분모가 같을 때만 비교한다. 보도 건수를 공격 발생률로 해석하지 않는다. 비교할 수 없으면 비교하지 않는다고 쓴다.
- 다음 주 관찰 항목마다 판단이 바뀔 구체적인 신호를 쓴다. 예측이나 단정을 쓰지 않는다.
- 일간의 오류가 발견되면 해당 호와 수정 근거를 명시한다. 새 정보에 따른 갱신은 오류 정정과 구분한다.
- 공식 권고와 편집부 제안을 구분한다. 조치에는 담당·기한·완료 증빙을 적는다.
- 이모지, 수사적 질문, 과장, "결론적으로", "주목할 만하다", "시사하는 바가 크다"를 쓰지 않는다.

[분량]
- frontmatter와 문서 끝 `[S01]: URL` 정의를 제외하고 공백 포함 1,800~3,000자. 절대 3,000자를 넘기지 않는다. 넘을 것 같으면 사건 수와 문단을 줄인다.

[출력 형식]
YAML frontmatter 뒤에 본문을 쓴다. 전체를 코드 펜스로 감싸지 않는다. 인용은 `[S01]` 형식, 문서 끝에 `[S01]: URL` 정의를 둔다. 언어 링크 줄은 정확히 `{{LANG_LINKS}}`로 둔다.

---
id: {report.id}
title: "{H1과 같은 제목}"
subtitle: "{부제 한 문장}"
description: "{80~120자 완결 문장. 마침표로 끝낸다. [S#] 금지}"
abstract: |
  {2~4문장. 이번 주 핵심 판단·한국 영향·우선 결정.}
summary_for_ai: |
  {English only. 2~4 sentences, max 120 words. Include id, week window, key judgment, events covered, attribution status, and limits.}
date: {report.date}
updated: {report.date}
period_start: "{report.period_start}"
period_end: "{report.period_end}"
author: "Dennis Kim (김호광 / HoKwang Kim)"
github: "gameworkerkim"
lang: ko
tags:
  - "Weekly-Brief"
  - "Korea-Impact"
  - "{group}"
keywords:
  - "{키워드 1}"
  - "{키워드 2}"
  # 6~10개까지 같은 형식으로 채운다
group: weekly
featured: false
featured_rank: 99
schema_type: TechArticle
tlp: CLEAR
classification: "TLP:CLEAR"
license: "CC BY-NC-SA 4.0"
draft: true
robots: index,follow
---

# 한국 사이버 위협 주간 브리핑 | {이번 주 핵심 판단}

{report.id} · {시작 ~ 종료 직전 KST} · v1.0 · TLP:CLEAR
{{LANG_LINKS}}

## 이번 주 판단

> {핵심 변화} · {한국 조직에 미치는 영향} · {우선 결정}

## 무엇이 달라졌나

{집계한 일간 호수와 고유 사건 수, 집계 기준을 1~2문장으로. 비교 가능 여부를 밝힌다.}

| 사건 | 최초 판단 | 마감 시점 판단 | 달라진 근거 | 남은 조치 |
|---|---|---|---|---|
| [{사건명}]({일간 파일 상대 링크}) | {이전 상태} | {최신 상태} | {변경일} [S01] | {조치} |

## 한국 조직이 주목할 공통점

{두 사건 이상의 근거와 공통된 업무 의존성} [S01] [S02]

{반례·한계 또는 아직 확인되지 않은 가정}

## 다음 주 대응 계획

| 담당 | 기한 KST | 해야 할 일 | 완료 증빙 |
|---|---|---|---|
| {팀} | {기한} | {행동} | {기록} |

## 관찰과 정정

- {관찰 항목} → {판단이 달라질 조건}
- {기존 호 링크와 이전 문장 → 변경 내용 및 근거. 없으면 "이번 주 정정 없음."}

## 원문 및 일간 아카이브

{이번 주 일간 링크 목록}
{원출처 목록 · 수집 한계 · 버전 이력 · AI 초안 및 번역}

[S01]: {URL}
[S02]: {URL}

[조건부 처리]
- 일간 링크는 상대 경로로 쓴다: [CTI-YYYY-MMDD-DAILY](CTI-YYYY-MMDD-DAILY_KR.md). 일간 7호를 원문 및 일간 아카이브에 모두 나열한다.
- 이번 주에 정정이 없으면 "관찰과 정정"에 "이번 주 정정 없음." 한 줄을 쓴다.
- 대응 과제가 없으면 표 대신 "이번 주 추가 대응 과제 없음." 한 문장을 쓴다.
- 사건이 5건 미만이면 표와 공통점 분석을 그 수에 맞게 줄인다. 사건이 1건이면 공통점 분석 대신 그 사건의 판단 변화만 쓴다.
- 모든 수치·귀속·버전은 dailies 또는 sources에 있는 것만 쓴다. 주간에서 새로 만든 수치·비율을 쓰지 않는다.
- frontmatter의 tags에는 Weekly-Brief, Korea-Impact와 통제 어휘(dprk, ai-supply, korea-breach, apt-global, vuln-patch, crypto-web3, cloud-saas, tool-review, other)만 쓴다.
- `draft`는 true로 둔다. 배포 단계에서 파이프라인이 false로 바꾼다.

문서 끝에 다음 한 줄을 추가한다: 공개 OSINT 기반 정보 제공 목적 · 투자·법률 자문 아님 · TLP:CLEAR.

[WEEKLY_INPUT_JSON]
{{WEEKLY_INPUT_JSON}}
