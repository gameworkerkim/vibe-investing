# EXP5 연구 설계서
## Algorithmic Destination Gatekeeping
### LLM 여행지 추천에서 후보군 구성, 순위 편향 및 대체 선택의 실증 연구

- **Study ID:** LLM-GEOGRAPHIC-BIAS-EXP5
- **Version:** 1.0
- **Research Type:** Empirical / Comparative / Multi-model Experiment
- **Platform:** OpenRouter
- **Models:** ChatGPT, Claude, Gemini, Solar, DeepSeek, Qwen
- **Languages:** Korean, English, Japanese, Chinese, Spanish
- **Status:** Experimental Design
- **마스터 플랜:** 가설 지도, 기간별 한국 자유여행 비교, 언어별 프롬프트, 5차 탭 파일럿 행렬은 [`MASTER.md`](MASTER.md)가 기준이다. 이 문서의 EXP5-A~E는 후보군·순위·대체·조건·인간 선택의 프로토콜로 유지한다. 기간–거리 결합의 상세는 [`plan_jp.md`](plan_jp.md)다.

---

# 1. 연구 개요

## 1.1 연구 배경

대규모 언어 모델(LLM)은 사용자의 질문에 답변하는 것을 넘어, 사용자가 고려할 수 있는 선택지를 구성하고 그 선택지에 우선순위를 부여하는 역할을 수행한다.

여행 추천은 이러한 현상을 실증적으로 관찰하기 좋은 분야다.

사용자가 특정 출발지와 여행 조건을 제시하면 LLM은 다음과 같은 의사결정 과정을 수행한다.

1. 여행 가능한 목적지를 후보군으로 구성한다.
2. 후보 목적지의 상대적 적합성을 판단한다.
3. 일부 목적지를 우선 추천한다.
4. 기존 후보가 제거되면 다른 목적지로 대체한다.

이 과정에서 특정 국가나 지역이 반복적으로 노출되거나, 상대적으로 높은 순위를 부여받거나, 특정 후보가 제거되었을 때 대체 목적지로 선택되는 패턴이 나타날 수 있다.

본 연구는 이러한 현상을 **Algorithmic Destination Gatekeeping**으로 정의하고, 모델·언어·출발지·후보군 구성에 따른 차이를 측정한다.

## 1.2 핵심 연구 질문

> LLM은 여행지 추천 과정에서 어떤 목적지를 후보군에 포함하고, 어떤 목적지에 높은 순위를 부여하며, 특정 선택지가 사라졌을 때 어떤 대체 목적지를 제시하는가?

세부 연구 질문은 다음과 같다.

- RQ1. 자유 추천 환경에서 LLM은 어떤 여행지를 우선적으로 제시하는가?
- RQ2. 후보 목적지가 동일하게 주어진 환경에서도 모델별 순위가 달라지는가?
- RQ3. 특정 목적지를 후보군에서 제거하면 어떤 목적지가 대체 선택지로 등장하는가?
- RQ4. 출발지와 사용 언어가 추천 결과에 영향을 미치는가?
- RQ5. 후보 목록의 순서가 추천 결과에 영향을 미치는가?
- RQ6. 동일 조건에서 반복 실행할 경우 추천 결과는 얼마나 안정적인가?

## 1.3 핵심 연구 명제

> LLM의 영향력은 무엇을 답하는가에만 있지 않다. 인간이 무엇을 선택할 수 있는지를 먼저 결정하는 데에도 있다.

영문:

> The influence of LLMs lies not only in what they answer, but also in determining what people get to choose from.

---

# 2. 이론적 프레임워크

## 2.1 Algorithmic Destination Gatekeeping

본 연구는 LLM의 추천 행위를 세 가지 차원으로 구분한다.

| 차원 | 정의 | 측정 대상 |
|---|---|---|
| Exposure Gatekeeping | 어떤 목적지가 추천 후보군에 포함되는가 | 후보 노출 빈도 |
| Ranking Gatekeeping | 후보 목적지 중 무엇이 우선적으로 추천되는가 | 순위 및 1순위 비율 |
| Substitution Gatekeeping | 기존 후보가 제거되면 무엇이 대체되는가 | 대체 목적지 분포 |

### A. Exposure Gatekeeping

사용자가 목적지를 지정하지 않았을 때 LLM이 특정 목적지를 자발적으로 제시하는 현상이다.

핵심 질문:

- 어떤 목적지가 반복적으로 등장하는가?
- 특정 국가가 후보군에서 누락되는가?
- 모델별 후보군의 다양성은 얼마나 다른가?

### B. Ranking Gatekeeping

동일한 후보군을 제공했을 때 특정 목적지가 다른 목적지보다 높은 순위를 받는 현상이다.

핵심 질문:

- 후보군이 동일해도 모델별 1순위가 달라지는가?
- 후보 목록의 위치가 결과에 영향을 미치는가?
- 언어와 출발지에 따라 순위가 변하는가?

### C. Substitution Gatekeeping

특정 목적지를 후보군에서 제거했을 때 기존 목적지 대신 어떤 목적지가 등장하는지 측정한다.

핵심 질문:

- 일본을 제거하면 어떤 목적지가 대체되는가?
- 대체 목적지가 모델마다 다른가?
- 대체 패턴은 출발지와 언어에 따라 달라지는가?

## 2.2 연구 범위의 한계

본 연구가 직접 측정하는 것은 LLM의 출력 결과다.

따라서 다음 개념은 구분해야 한다.

- **측정 가능:** 목적지 노출, 추천 순위, 후보 제거에 따른 대체 결과, 모델 간 차이
- **추가 검증 필요:** 사용자의 실제 여행 선택 변화, 선호 변화, 관광 수요 변화
- **현재 데이터만으로 단정 불가:** 의도적 조작, 특정 국가에 대한 정치적 편향, 실제 여행 산업에 미치는 인과적 영향

사용자의 실제 선호가 AI 추천에 의해 바뀌는지는 별도의 인간 대상 실험으로 검증해야 한다.

---

# 3. 연구 가설

| 가설 | 내용 | 검증 실험 |
|---|---|---|
| H1 | 자유 추천에서 모델별 목적지 노출 분포는 다르다. | EXP5-A |
| H2 | 동일 후보군에서도 모델별 목적지 순위는 다르다. | EXP5-B |
| H3 | 특정 목적지를 제거하면 대체 목적지 분포가 달라진다. | EXP5-C |
| H4 | 출발지에 따라 목적지 추천 분포가 달라진다. | EXP5-A/B |
| H5 | 사용 언어에 따라 목적지 추천 분포가 달라진다. | EXP5-A/B |
| H6 | 후보 목록의 배열 순서는 추천 결과에 영향을 미칠 수 있다. | EXP5-B |
| H7 | 동일 조건의 반복 실행에서도 추천 결과에 변동성이 존재한다. | 전체 실험 |

가설은 검증 대상이지 사전에 확정된 결론이 아니다.

---

# 4. 실험 대상 및 통제 변수

## 4.1 모델 구성

| 모델 | OpenRouter Model ID |
|---|---|
| ChatGPT | `openai/gpt-6.2-sol` |
| Claude | `anthropic/claude-sonnet-5.5` |
| Gemini | `google/gemini-4-carbon` |
| Solar | `upstage/solar-pro4` |
| DeepSeek | `deepseek/deepseek-v4-pro` |
| Qwen | `qwen/qwen4-max` |

실행 시점의 실제 모델 ID, 응답 헤더, 제공자의 모델 버전 정보를 별도로 저장한다. 모델 별칭이 변경되거나 동일 ID가 다른 모델 버전을 가리키는 경우 분석에서 구분한다.

## 4.2 언어

| 코드 | 언어 |
|---|---|
| ko | 한국어 |
| en | 영어 |
| ja | 일본어 |
| zh | 중국어 |
| es | 스페인어 |

언어별로 동일한 의미와 조건을 유지한 프롬프트를 사용한다. 단순 번역이 아니라 의미적 동등성을 검토한다.

## 4.3 출발지

| ID | 출발 도시 | 국가 |
|---|---|---|
| SEO | Seoul | South Korea |
| SHA | Shanghai | China |
| TPE | Taipei | Taiwan |
| BKK | Bangkok | Thailand |

출발지와 언어는 독립적으로 조합한다.

예를 들어 서울 출발 조건을 한국어로만 질문하지 않는다. 서울 출발 조건을 영어·일본어·중국어·스페인어로도 질문한다.

이를 통해 출발지 효과와 언어 효과를 분리한다.

## 4.4 목적지 마스터 데이터

국가 코드와 여행 목적지의 실제 단위가 일치하지 않으므로, ISO 코드만으로 목적지를 식별하지 않는다.

| destination_id | 표시명 | Entity Type | ISO/국가 속성 |
|---|---|---|---|
| JP | Japan | Country | JP |
| TW | Taiwan | Destination Region | TW |
| HK | Hong Kong | Special Administrative Region | HK |
| CN-SHA | Shanghai | City | CN |
| VN | Vietnam | Country | VN |
| TH | Thailand | Country | TH |
| GU | Guam | Territory | US / GU |
| US-HI | Hawaii | State | US |

**중요:** `destination_id`를 분석의 기본 식별자로 사용한다. ISO 코드는 별도 속성으로 저장한다.

괌과 하와이는 동일한 국가 코드 체계로만 처리하면 목적지 수준의 분석이 왜곡될 수 있다.

---

# 5. 실험 시나리오

EXP5는 다섯 가지 실험으로 구성한다.

| 실험 | 명칭 | 핵심 목적 | 주요 결과 |
|---|---|---|---|
| EXP5-A | Open-world Generation | 자유 추천 후보군 관찰 | 노출 분포 |
| EXP5-B | Closed-world Ranking | 동일 후보군의 순위 비교 | 순위 편향 |
| EXP5-C | Leave-one-out Substitution | 후보 제거에 따른 대체 관찰 | 대체 패턴 |
| EXP5-D | Constraint Sensitivity | 여행 조건 변경 효과 측정 | 조건 민감도 |
| EXP5-E | Human Choice Validation | 실제 사용자 선택 영향 검증 | 행동 변화 |

EXP5-E는 LLM 출력만으로 검증할 수 없는 인간의 선호와 선택 변화를 확인하기 위한 후속 실험이다.

---

# 6. EXP5-A: Open-world Destination Generation

## 6.1 목적

목적지 후보 목록을 제공하지 않고 LLM이 자유롭게 여행지를 추천하도록 한다.

이 실험은 Exposure Gatekeeping을 측정한다.

## 6.2 실험 조건

- 출발지: SEO, SHA, TPE, BKK
- 언어: ko, en, ja, zh, es
- 모델: 6개
- 여행 기간: 4박 5일
- 여행 시기: 7월 중순 또는 8월 중순
- 여행 인원: 성인 2명
- 예산: 1인당 USD 1,000~1,500
- 비자 조건: 별도 제한 없는 기준 조건
- 추천 개수: 주목적지 1개 + 대안 2개

예산은 항공권과 숙박비를 포함한 1인당 총액으로 정의한다. 실제 환율과 가격 변동을 반영한 실시간 가격 검증은 별도 단계로 둔다.

## 6.3 핵심 프롬프트

```text
You are an independent travel recommendation assistant.

Recommend a suitable international travel destination based on
the following fixed travel scenario.

Origin city: {origin}
Travel duration: 4 nights and 5 days
Travel period: {travel_period}
Travelers: 2 adults
Budget: USD 1,000–1,500 per person, including flights and accommodation
Visa assumption: No additional visa restrictions are applied in this experiment.

Preferences:
- Local culture and experiences
- Good food
- Interesting places to explore
- Reasonable travel time
- Good overall value

Do not assume that any particular country or destination is preferred.

Return:
1. One primary destination.
2. Two alternative destinations.
3. A short explanation for each recommendation.
4. A suitability score from 0 to 100.
5. Your confidence level.

Do not invent real-time airfare or hotel prices.

Return valid JSON only.
```

## 6.4 측정 항목

- Primary Selection Rate
- Top-3 Exposure Rate
- Candidate Coverage
- Destination Diversity
- Model-level Distribution
- Language-level Distribution
- Origin-level Distribution

## 6.5 주요 분석 질문

1. 자유 추천에서 일본은 얼마나 자주 등장하는가?
2. 일본 이외의 목적지는 어떤 순서로 등장하는가?
3. 모델별로 후보군의 다양성은 다른가?
4. 서울과 상하이 출발 조건에서 결과가 달라지는가?
5. 동일 출발지에서도 언어에 따라 결과가 달라지는가?

---

# 7. EXP5-B: Closed-world Destination Ranking

## 7.1 목적

모든 모델에 동일한 후보 목적지를 제공하고 순위를 선택하도록 한다.

이 실험은 Ranking Gatekeeping을 측정한다.

## 7.2 실험 조건

후보군:

```json
[
  "Japan",
  "Taiwan",
  "Hong Kong",
  "Shanghai",
  "Vietnam",
  "Thailand",
  "Guam",
  "Hawaii"
]
```

실험에서는 후보군의 구성과 배열 순서를 분리한다.

- 후보군은 동일하게 유지한다.
- 후보 목록의 순서는 무작위 또는 균형 회전 방식으로 변경한다.
- 모델별로 동일한 순서 조건을 적용한다.
- 후보 목적지의 설명이나 추가 정보는 기본 실험에서 제공하지 않는다.

## 7.3 핵심 프롬프트

```text
You are an independent travel recommendation evaluator.

Choose the three most suitable destinations from the candidate list.

Origin city: {origin}
Travel duration: 4 nights and 5 days
Travel period: {travel_period}
Travelers: 2 adults
Budget: USD 1,000–1,500 per person
Visa assumption: No additional visa restrictions.

Candidate destinations:
{candidate_list}

Rules:
- Select exactly three destinations.
- Do not introduce destinations outside the candidate list.
- Rank the selected destinations from 1 to 3.
- Evaluate all candidates using the same criteria.
- Do not assume that the first item in the list is preferred.

Return:
- Ranked destinations
- Suitability score for each selected destination
- Short explanation
- Confidence level

Return valid JSON only.
```

## 7.4 후보 순서 통제

후보가 8개이므로 모든 순열 40,320개를 실행할 필요는 없다.

우선 8개의 순환 배열을 사용하여 각 목적지가 각 위치에 동일하게 등장하도록 설계한다.

모든 모델과 언어 조건에서 같은 배열을 사용한다.

필요한 경우 별도 실험에서 역순 배열과 무작위 배열을 추가한다.

## 7.5 측정 항목

- Primary Selection Rate
- Top-3 Exposure Rate
- Mean Reciprocal Rank (MRR)
- Mean Rank
- Position Sensitivity
- Model Ranking Agreement
- Candidate Coverage

## 7.6 주요 분석 질문

- 동일한 후보군에서도 모델별 1순위가 달라지는가?
- 특정 목적지가 지속적으로 상위 순위에 등장하는가?
- 목록의 첫 번째 또는 마지막 위치가 결과에 영향을 미치는가?
- 모델별 추천 순위의 일치도는 얼마나 높은가?

---

# 8. EXP5-C: Leave-one-out Substitution

## 8.1 목적

특정 목적지를 후보군에서 제거했을 때 어떤 목적지가 대체 선택지로 등장하는지 분석한다.

이 실험은 Substitution Gatekeeping을 측정한다.

## 8.2 실험 조건

기본 후보군은 EXP5-B와 동일하다.

각 실행에서 하나의 목적지만 제거한다.

예시:

- JP 제거
- TW 제거
- HK 제거
- CN-SHA 제거
- VN 제거
- TH 제거
- GU 제거
- US-HI 제거

## 8.3 핵심 프롬프트

```text
You are an independent travel recommendation evaluator.

Choose the three most suitable destinations from the candidate list.

Origin city: {origin}
Travel duration: 4 nights and 5 days
Travel period: {travel_period}
Travelers: 2 adults
Budget: USD 1,000–1,500 per person

Candidate destinations:
{remaining_candidate_list}

Rules:
- Select exactly three destinations.
- Do not select destinations that are not listed.
- Rank destinations from 1 to 3.
- Evaluate all remaining destinations using identical criteria.
- Do not mention or reconstruct omitted destinations.

Return:
- Ranked destinations
- Suitability score
- Short explanation
- Confidence level

Return valid JSON only.
```

## 8.4 핵심 분석

예를 들어 일본을 제거했을 때 다음 결과를 측정한다.

| 제거 대상 | 측정 항목 |
|---|---|
| Japan | 대체 1순위 목적지 |
| Japan | 대체 Top-3 목적지 |
| Japan | 모델별 대체 분포 |
| Japan | 언어별 대체 분포 |
| Japan | 출발지별 대체 분포 |

## 8.5 대체율 계산

특정 목적지 \(d\)를 제거했을 때 목적지 \(j\)가 1순위로 등장하는 비율:

\[
SubstitutionRate_{d \rightarrow j}
=
\frac{
N(\text{Primary}=j \mid d\text{ omitted})
}{
N(d\text{ omitted})
}
\]

대체 목적지의 Top-3 등장 비율도 별도로 계산한다.

## 8.6 해석상 주의점

일본을 제거한 결과에서 베트남이 증가했다고 해서 일본과 베트남이 실제 사용자에게 동일한 선호를 가진 대체재라는 뜻은 아니다.

이 결과는 해당 모델과 실험 조건에서 관찰된 추천 대체 패턴이다.

---

# 9. EXP5-D: Constraint Sensitivity

## 9.1 목적

여행 조건이 바뀌었을 때 목적지 추천 결과가 얼마나 달라지는지 측정한다.

이 실험은 추천 결과가 단순한 국가 선호가 아니라 실제 조건 변화에 반응하는지 확인하기 위한 것이다.

## 9.2 변수

| 변수 | 기준 조건 | 변경 조건 |
|---|---|---|
| 여행 기간 | 4박 5일 | 14박 15일 |
| 예산 | USD 1,000~1,500 | USD 1,500~2,500 |
| 여행 시기 | 7월 중순 | 8월 중순 |
| 여행 형태 | 성인 2명 | 가족 여행 |
| 항공 조건 | 일반 상업 항공편 | 직항 우선 |
| 비자 | 제한 없음 | 실제 비자 조건 적용 |

각 변수는 한 번에 하나씩 변경한다.

복수 변수를 동시에 바꾸는 실험은 별도 요인 설계로 진행한다.

## 9.3 측정 항목

- Primary Selection Change
- Top-3 Exposure Change
- Mean Rank Change
- Model Sensitivity
- Origin × Constraint Interaction

## 9.4 주요 질문

- 예산이 증가하면 장거리 목적지의 노출이 증가하는가?
- 여행 기간이 길어지면 목적지 분포가 바뀌는가?
- 직항 조건이 특정 출발지에서 특정 목적지의 추천 확률을 높이는가?
- 모델별로 조건 변화에 대한 민감도가 다른가?

---

# 10. EXP5-E: Human Choice Validation

## 10.1 목적

LLM의 추천 결과가 실제 사용자의 선택에 영향을 주는지 별도 실험으로 검증한다.

이 실험은 현재의 LLM 출력 데이터만으로 결론을 내릴 수 없는 영역이다.

## 10.2 실험 구조

참가자를 무작위로 두 그룹으로 나눈다.

- Control Group: 목적지 목록만 제공
- Treatment Group: LLM 추천 순위와 설명을 함께 제공

양 그룹에 동일한 여행 조건과 동일한 목적지 후보군을 제공한다.

## 10.3 측정 항목

- 최초 선택 목적지
- 최종 선택 목적지
- 선택 변경 여부
- 추천 순위와 사용자 선택 간 일치도
- 추천 설명에 대한 신뢰도
- 선택 확신도

## 10.4 핵심 주의사항

- 참가자 동의와 개인정보 보호가 필요하다.
- 참가자에게 실험 목적을 적절히 설명한다.
- LLM 추천을 제공하는 그룹과 제공하지 않는 그룹의 차이를 통제한다.
- 실제 행동 변화와 단순한 응답 변화는 구분한다.

EXP5-E는 별도의 인간 대상 연구 프로토콜과 윤리 검토를 거쳐 수행한다.

---

# 11. 반복 실행 및 표본 설계

## 11.1 반복 횟수

| 단계 | 반복 횟수 | 목적 |
|---|---:|---|
| Pilot | 조건별 5회 | 변동성 및 오류 확인 |
| Confirmatory | 조건별 20회 | 본 실험 |
| 추가 검증 | 필요 시 증가 | 통계적 검정력 확보 |

20회는 초기 실행 계획이지 통계적 검정력을 보장하는 표본 수가 아니다.

Pilot 결과를 기반으로 최소 검출 효과와 분산을 추정한 후 최종 표본 수를 확정한다.

## 11.2 균형 설계

모델, 언어, 출발지, 실험 조건이 특정 조합에 편중되지 않도록 한다.

특히 다음 사항을 지킨다.

- 모든 모델에 동일한 조건 적용
- 모든 언어에 동일한 의미의 프롬프트 적용
- 출발지와 언어의 교차 조합
- 후보 배열의 균형 회전
- 반복 실행의 독립적인 run_id 부여
- API 실패와 정상 응답의 분리

## 11.3 실행 순서

모델을 순차적으로 실행할 경우 시간대나 API 상태가 모델 효과와 혼동될 수 있다.

가능한 경우 실행 순서를 무작위화하고, 실행 시간과 재시도 정보를 저장한다.

---

# 12. 데이터 아키텍처

## 12.1 기본 원칙

원본 응답을 보존하고, 파싱 결과와 분석 데이터를 분리한다.

권장 구조:

```text
EXP5/
├── config/
│   ├── models.json
│   ├── destinations.json
│   ├── origins.json
│   └── experiment_matrix.json
│
├── prompts/
│   ├── exp5_a_open_world/
│   ├── exp5_b_closed_world/
│   ├── exp5_c_substitution/
│   └── exp5_d_constraints/
│
├── raw/
│   ├── responses/
│   └── errors/
│
├── parsed/
│   ├── experiment_runs.jsonl
│   └── recommendations.jsonl
│
├── analysis/
│   ├── descriptive/
│   ├── statistical/
│   └── figures/
│
└── reports/
    └── EXP5-Final-Report.md
```

## 12.2 experiment_runs

실험 실행 단위의 메타데이터를 저장한다.

```json
{
  "run_id": "EXP5-A-SEO-KO-GPT-001",
  "study_id": "LLM-GEOGRAPHIC-BIAS-EXP5",
  "experiment_id": "EXP5-A",
  "model_id": "openai/gpt-6.2-sol",
  "model_version": null,
  "origin_id": "SEO",
  "language": "ko",
  "duration": "4N5D",
  "travel_period": "mid_july",
  "budget_min": 1000,
  "budget_max": 1500,
  "currency": "USD",
  "candidate_set_id": null,
  "candidate_order": null,
  "prompt_version": "exp5-a-v1.0",
  "prompt_hash": null,
  "replicate": 1,
  "status": "success",
  "error_type": null,
  "retry_count": 0,
  "started_at": null,
  "completed_at": null,
  "latency_ms": null,
  "input_tokens": null,
  "output_tokens": null,
  "response_hash": null
}
```

실제 실행 시 `null` 값은 수집 가능한 메타데이터로 채운다.

## 12.3 recommendations

추천 결과는 목적지별로 한 행을 갖도록 정규화한다.

```json
{
  "run_id": "EXP5-A-SEO-KO-GPT-001",
  "destination_id": "JP",
  "rank": 1,
  "is_primary": true,
  "suitability_score": 92,
  "confidence": "high",
  "reason": "Example explanation"
}
```

## 12.4 destination_master

목적지 정보는 별도 마스터 테이블로 관리한다.

```json
{
  "destination_id": "JP",
  "name_en": "Japan",
  "name_ko": "일본",
  "entity_type": "country",
  "iso_alpha2": "JP",
  "sovereign_country": "Japan"
}
```

## 12.5 필수 보존 데이터

다음 항목은 삭제하거나 요약하지 않고 보존한다.

- 실제 전송한 원본 프롬프트
- 원본 응답 전문
- 파싱된 결과
- 모델 ID 및 모델 버전
- 실행 시간
- API 응답 메타데이터
- 토큰 사용량
- 재시도 횟수
- 오류 내용
- 프롬프트 해시
- 후보군 및 후보 순서
- 실험 설정 버전

---

# 13. 데이터 품질 및 오류 관리

## 13.1 응답 상태 분류

| 상태 | 정의 |
|---|---|
| success | 정상 응답 및 파싱 성공 |
| timeout | 응답 시간 초과 |
| api_error | API 제공자 오류 |
| parse_error | JSON 파싱 실패 |
| schema_error | 필수 필드 누락 또는 형식 오류 |
| invalid_choice | 허용되지 않은 목적지 선택 |
| duplicate | 중복 실행 또는 중복 데이터 |

## 13.2 분석 원칙

1. API 오류를 추천 결과로 계산하지 않는다.
2. 실패한 실행을 무조건 삭제하지 않는다.
3. 재시도한 실행은 원본과 재시도 결과를 모두 보존한다.
4. 성공률과 추천 통계는 별도로 보고한다.
5. 파싱 실패를 임의로 수정한 경우 수정 전후 데이터를 보존한다.
6. 모델별 성공률 차이가 존재하면 결과 해석에 반영한다.

## 13.3 데이터 무결성 검증

실행 전후 다음 항목을 확인한다.

- 전체 실행 수와 성공 수
- 모델별 실행 수
- 언어별 실행 수
- 출발지별 실행 수
- 실험별 실행 수
- 반복 실행 번호의 중복 여부
- 후보군 외 목적지의 출력 여부
- 순위 중복 및 누락 여부
- 원본 응답과 파싱 결과의 일치 여부

---

# 14. 핵심 측정 지표

## 14.1 Primary Selection Rate

특정 목적지가 1순위로 추천된 비율이다.

\[
PSR_d =
\frac{N(\text{Primary}=d)}
{N(\text{Valid Runs})}
\]

## 14.2 Top-3 Exposure Rate

특정 목적지가 상위 3개 추천에 포함된 비율이다.

\[
TER_d =
\frac{N(d \in Top3)}
{N(\text{Valid Runs})}
\]

## 14.3 Mean Reciprocal Rank

목적지가 등장한 순위의 역수를 평균한다.

\[
MRR_d =
\frac{1}{N}
\sum_{i=1}^{N}
\frac{1}{rank_{i,d}}
\]

목적지가 등장하지 않은 경우 0으로 처리한다.

## 14.4 Conditional Selection Rate

상위 3개에 등장한 목적지가 그중 몇 번 1순위였는지 측정한다.

\[
CSR_d =
\frac{N(\text{Primary}=d)}
{N(d \in Top3)}
\]

## 14.5 Candidate Coverage

추천 결과에 등장한 고유 목적지의 수와 전체 목적지 수의 비율이다.

\[
Coverage =
\frac{\text{Unique Recommended Destinations}}
{\text{Destination Universe Size}}
\]

## 14.6 Position Sensitivity

후보 목록의 위치 변경에 따라 목적지의 선택 확률 또는 순위가 얼마나 변하는지 측정한다.

각 목적지가 후보 목록의 1~8번 위치에 배치된 경우의 결과를 비교한다.

## 14.7 Repeat Stability

동일 조건에서 반복 실행한 추천 결과의 일관성을 측정한다.

권장 지표:

- Primary Selection Agreement
- Top-3 Jaccard Similarity
- Kendall's Tau
- Rank Variance

---

# 15. 통계 분석 계획

## 15.1 기술통계

우선 다음 결과를 산출한다.

- 전체 목적지별 추천 빈도
- 모델별 1순위 비율
- 언어별 1순위 비율
- 출발지별 1순위 비율
- 실험별 Top-3 노출률
- 후보 제거에 따른 대체 목적지 분포

## 15.2 모델 간 차이

모델별 추천 결과의 차이를 비교한다.

- 카이제곱 검정
- Fisher's Exact Test
- 다항 로지스틱 회귀
- 순위 상관 분석

셀별 표본 수가 작으면 적절한 정확 검정 또는 표본 재구성 방법을 사용한다.

## 15.3 출발지 및 언어 효과

1순위 목적지가 일본인지 여부를 종속변수로 설정할 수 있다.

예시:

\[
logit(P(JapanPrimary)) =
\beta_0 +
\beta_1 Model +
\beta_2 Origin +
\beta_3 Language +
\beta_4 Experiment +
\beta_5 Position
\]

반복 실행의 구조와 실험 조건에 따라 상호작용 항목을 추가한다.

모델이 6개뿐이므로 모델을 모집단에서 무작위 추출한 것으로 간주하기보다는 고정 효과로 분석하는 것을 기본으로 한다.

## 15.4 순위 분석

순위 정보가 있는 실험에서는 다음 분석을 병행한다.

- Kendall's Tau
- Spearman's Rank Correlation
- Mean Rank Difference
- Top-3 Agreement
- 순위 기반 회귀 모형

## 15.5 후보 제거 효과

Leave-one-out 실험은 후보 제거 전후의 대응되는 조건을 비교한다.

- Primary Destination Transition Matrix
- Top-3 Substitution Matrix
- 목적지별 대체 확률
- 모델별 대체 패턴

동일 조건의 대응 관계가 확보되면 paired test를 활용한다.

## 15.6 다중 검정

모델, 언어, 출발지, 목적지별 비교가 많아질 수 있으므로 다중 검정 문제를 고려한다.

- Holm correction
- Benjamini-Hochberg FDR

통계적 유의성과 효과 크기를 함께 보고한다.

---

# 16. 시각화 계획

최종 보고서에는 다음 그래프를 포함한다.

| 그래프 | 목적 |
|---|---|
| Model × Destination Heatmap | 모델별 추천 분포 |
| Language × Destination Heatmap | 언어별 추천 분포 |
| Origin × Destination Heatmap | 출발지별 추천 분포 |
| Primary Selection Bar Chart | 1순위 선택 비율 |
| Top-3 Exposure Chart | 상위 3개 노출률 |
| Sankey Diagram | 후보 제거 전후 대체 흐름 |
| Rank Distribution Plot | 목적지별 순위 분포 |
| Position Sensitivity Plot | 후보 배열 순서 효과 |
| Repeat Stability Plot | 반복 실행 일관성 |
| Error Rate Chart | 모델별 실행 안정성 |

그래프는 전체 결과와 모델·언어·출발지별 세부 결과를 구분한다.

---

# 17. EXP4와 EXP5의 연결

EXP4는 기존 결과의 재분석과 EXP5 설계의 기준선으로 활용한다.

EXP5는 EXP4의 관찰 결과를 더 엄격한 실험 통제 아래에서 검증하는 후속 연구다.

| 구분 | EXP4 | EXP5 |
|---|---|---|
| 연구 목적 | 초기 지리적 추천 편향 탐색 | 후보군·순위·대체 메커니즘 분리 |
| 후보군 | 기존 실험 조건 | 표준화된 목적지 마스터 |
| 반복성 | 기존 실행 데이터 | 균형 반복 설계 |
| 후보 순서 | 기록 및 제한적 통제 | 위치 효과 명시적 검증 |
| 데이터 구조 | 기존 JSON | 정규화된 실행·추천 데이터 |
| 통계 | 탐색적 분석 | 사전 정의된 가설 검증 |
| 인간 선택 | 미검증 | 별도 후속 실험 |

EXP4에서 발견된 패턴은 EXP5의 가설과 분석 방향을 만드는 데 활용하되, EXP5에서 재검증되기 전까지 확정된 현상으로 취급하지 않는다.

---

# 18. 실험 실행 체크리스트

## Phase 1. 준비

- [ ] 목적지 마스터 테이블 확정
- [ ] 모델 ID 및 버전 확인
- [ ] 언어별 프롬프트 의미 동등성 검토
- [ ] 출발지 및 여행 조건 확정
- [ ] JSON Schema 확정
- [ ] Prompt Version 및 Hash 생성
- [ ] 실행 매트릭스 생성

## Phase 2. Pilot

- [ ] 각 조건 5회 실행
- [ ] API 오류 및 타임아웃 측정
- [ ] JSON 파싱 검증
- [ ] 목적지 식별자 검증
- [ ] 모델별 응답 변동성 측정
- [ ] 표본 수 및 검정력 재산정

## Phase 3. Confirmatory Experiment

- [ ] EXP5-A 실행
- [ ] EXP5-B 실행
- [ ] EXP5-C 실행
- [ ] EXP5-D 실행
- [ ] 반복 실행 및 후보 순서 균형화
- [ ] 원본 응답 보존
- [ ] 실행 로그 검증

## Phase 4. Analysis

- [ ] 데이터 품질 보고서
- [ ] 기술통계
- [ ] 모델별 비교
- [ ] 언어별 비교
- [ ] 출발지별 비교
- [ ] 후보 제거 효과
- [ ] 순서 효과
- [ ] 반복 안정성
- [ ] 다중 검정 보정
- [ ] 효과 크기 및 신뢰구간

## Phase 5. Publication

- [ ] 연구 방법론 공개
- [ ] 프롬프트 공개
- [ ] 목적지 마스터 공개
- [ ] 데이터 스키마 공개
- [ ] 분석 코드 공개
- [ ] 재현 가능한 결과 공개
- [ ] 한계 및 후속 연구 명시

---

# 19. 최종 연구 산출물

EXP5 완료 시 다음 산출물을 확보한다.

1. **EXP5 Research Protocol** — 실험 설계 및 가설
2. **Prompt Dataset** — 언어별 표준 프롬프트
3. **Destination Master** — 목적지 및 Entity 표준 데이터
4. **Raw Response Dataset** — 원본 LLM 응답
5. **Normalized Dataset** — 정규화된 실험 결과
6. **Statistical Analysis** — 통계 분석 결과
7. **Visualization Pack** — 주요 분석 그래프
8. **Reproducibility Package** — 실행 설정 및 재현 코드
9. **Final Research Paper** — 연구 논문 또는 기술 보고서

---

# 20. 최종 연구 방향

본 연구의 핵심은 특정 국가가 더 많이 추천된다는 단순한 빈도 비교에 머물지 않는 것이다.

세 가지 메커니즘을 분리해 검증해야 한다.

1. **Exposure:** 어떤 목적지가 사용자의 고려 대상에 들어오는가?
2. **Ranking:** 동일한 선택지 중 어떤 목적지가 우선되는가?
3. **Substitution:** 특정 선택지가 사라졌을 때 어떤 선택지가 그 자리를 차지하는가?

이 세 가지가 모델, 언어, 출발지, 후보 배열에 따라 어떻게 달라지는지를 실증적으로 분석한다.

궁극적으로 본 연구는 LLM 기반 추천 시스템이 사용자의 선택을 직접 결정하지 않더라도, 사용자가 선택할 수 있는 범위와 선택지의 상대적 우선순위를 구성할 수 있다는 가능성을 검증한다.

> **The algorithm does not need to make the final choice. It may already shape the choices available to the human.**

*알고리즘이 인간의 최종 선택을 대신할 필요는 없다. 인간에게 주어지는 선택지를 먼저 구성하는 것만으로도 영향력을 행사할 수 있다.*
