<!--
Korea CTI Daily 문서 레이아웃 v1.0
- {{...}}는 파이프라인 또는 모델이 채운다. {{LANG_LINKS}}는 파이프라인이 공개된 언어 링크로 치환한다.
- 선택 섹션(추가 소식, 조건부 관찰)은 내용이 없으면 삭제한다.
- 본문 분량: frontmatter와 문서 끝 URL 정의를 제외하고 600~1,200자(공백 포함).
- 생성 단계에서는 draft: true. 배포 단계에서 파이프라인이 false로 바꾼다.
-->

---
id: CTI-YYYY-MMDD-DAILY
title: "한국 사이버 위협 일간 브리핑 | {{대상과 조치}}"
subtitle: "{{부제 한 문장}}"
description: "{{80~120자 완결 문장. 마침표로 끝낸다.}}"
abstract: |
  {{2~4문장. 핵심 변화·한국 영향·우선 조치.}}
summary_for_ai: |
  {{English only. 2~4 sentences. Include id, date, period, priority, confirmed changes, Korea impact status, attribution status, and limits.}}
date: {{YYYY-MM-DD}}
updated: {{YYYY-MM-DD}}
period_start: "{{YYYY-MM-DDT07:00:00+09:00}}"
period_end: "{{YYYY-MM-DDT07:00:00+09:00}}"
author: "Dennis Kim (김호광 / HoKwang Kim)"
github: "gameworkerkim"
lang: ko
tags:
  - "Daily-Brief"
  - "Korea-Impact"
  - "{{group}}"
keywords:
  - "{{키워드 1}}"
  - "{{키워드 2}}"
  - "{{키워드 3}}"
  - "{{키워드 4}}"
  - "{{키워드 5}}"
  - "{{키워드 6}}"
group: {{dprk|ai-supply|korea-breach|apt-global|vuln-patch|crypto-web3|cloud-saas|tool-review|other}}
priority: {{P1|P2|none}}
featured: false
featured_rank: 99
schema_type: TechArticle
tlp: CLEAR
classification: "TLP:CLEAR"
license: "CC BY-NC-SA 4.0"
draft: true
robots: index,follow
---

# 한국 사이버 위협 일간 브리핑 | {{대상과 조치}}

{{ID}} · {{YYYY-MM-DD HH:MM KST 기준}} · v1.0 · TLP:CLEAR
{{LANG_LINKS}}

> {{오늘 바뀐 사실과 근거}} [S01]
> {{누가 언제까지 무엇을 확인할지}}

## 오늘의 우선순위

| 우선 | 영향 대상 | 한국 관련 근거 | 담당 및 조치 |
|---|---|---|---|
| {{P1/P2}} | {{제품·업종}} | {{확인 범위}} [S01] | {{담당·기한·행동}} |

## {{핵심 사건}} · {{신규|갱신|정정|지연 반영}}

- **확인된 변화** {{사실}} [S01]
- **영향 범위** {{CVE·영향 버전·수정 버전 또는 피해 범위}} [S02]
- **한국 영향 분석** {{근거와 조건}} [S01]
- **미확인** {{결론을 유보하는 부분}}
- **대응** {{공식 권고}} [S02]
- **완료 기준** {{담당자가 남길 확인 기록}}

## 추가 소식

- **{{사건 제목}}**: {{변화}}. {{한국 접점}}. {{조치}}. [S03]

## 조건부 관찰

{{국내 도입이 확인되지 않은 이유와 판단을 바꿀 신호}}

## 출처와 변경 이력

- [S01] {{기관 · 원문 제목 · 공개일 · 갱신일}}
- [S02] {{기관 · 원문 제목 · 공개일}}
- {{기간 및 수집 한계}} · {{버전과 수정 사유}} · AI 초안 및 번역

[S01]: {{URL}}
[S02]: {{URL}}

공개 OSINT 기반 정보 제공 목적 · 투자·법률 자문 아님 · TLP:CLEAR.
