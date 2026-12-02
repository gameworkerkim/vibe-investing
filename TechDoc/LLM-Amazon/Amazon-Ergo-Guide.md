# 아마존 에르고(Amazon Ergo) 마스터 가이드

분석, 비교, Getting Started 통합본

- 기준일: 2026-12-02 (에르고 공개 다음 날)
- 대상 독자: 에르고 도입을 검토하는 개발 리더, 인프라·보안 담당자
- 작성 근거: AWS Bedrock 공식 모델 카드와 코딩 도구 가이드, Hugging Face 모델 카드, 주요 매체 보도, 첨부 초안. 수치의 출처는 문서 끝 "출처"에 정리했다.

---

## 목차

1. 핵심 요약
2. 인포그래픽: 코딩 성능과 주요 특징 비교
3. 에르고란 무엇인가
4. 아키텍처와 사양
5. 벤치마크 성능
6. 가격과 속도: 다른 모델 대비 장점
7. 오픈웨이트 라이선스와 사용 시 주의점
8. AWS 연동성
9. 중국산 오픈웨이트와의 차별점
10. 한국 모델과의 비교: 업스테이지 솔라, 크래프톤 라온
11. Getting Started
12. 도입 판단 가이드
13. 첨부 초안 대비 정정 사항
14. 출처

---

## 1. 핵심 요약

- 에르고는 Amazon Frontier Model Research(FMR)가 2026년 12월 1일 AWS re:Invent에서 공개한 아마존의 첫 자체 개발 오픈웨이트 모델이다. 용도는 에이전트 코딩과 장기 실행 업무로 좁혀져 있다.
- 구조는 전체 1.1조 파라미터, 토큰당 활성 550억 파라미터의 MoE이고, 컨텍스트 100만 토큰, 최대 출력 12만 8천 토큰이다. 텍스트 전용이며 추론을 끌 수 없다.
- 가격은 Bedrock 기준 입력 $1, 출력 $3, 캐시 읽기 $0.03(100만 토큰당)이다. Claude Opus 5.5($4 / $20)의 입력 4분의 1, 출력 약 7분의 1 수준이다.
- 속도는 Trainium3에서 초당 400토큰 이상, Trainium3SR을 쓰는 Turbo 모드에서 초당 2,200토큰(제한 프리뷰, 가격 미발표)이다.
- 성능은 "미국 오픈웨이트 중 1위"가 정확한 표현이다. 전체 오픈웨이트로 넓히면 공개 벤치마크 대부분에서 Kimi K3.1 Pro가 앞서고, 최신 폐쇄형 모델(Opus 5.5, GPT-6 Astra)에는 아마존 내부 평가에서 15~20점 뒤진다.
- 라이선스는 상업 이용, 미세조정, 재배포를 허용한다. 예외는 하나로, 계열사 합산 연매출 $2,000만을 넘는 사업자가 에르고를 API·호스팅 형태(MaaS)로 외부에 팔려면 아마존과 별도 서면 계약이 필요하다.
- 국내 도입의 최대 주의점은 리전이다. Bedrock의 에르고는 리전 내 추론을 지원하지 않는다. 서울 리전에서는 Global 교차 리전 프로파일만 쓸 수 있어, 데이터 국내 처리 의무가 있는 조직은 Bedrock 경로를 그대로 쓰기 어렵다.
- 한국 모델과는 체급과 용도가 다르다. 에르고는 대형 코딩 에이전트용, 솔라 오픈 2와 라온-1 미니는 적은 GPU로 국내에서 직접 돌릴 수 있는 한국어 중심 모델이다.

---

## 2. 인포그래픽: 코딩 성능과 주요 특징 비교

![Amazon Ergo 코딩 성능과 주요 특징 비교 인포그래픽](./amazon-ergo-infographic.png)

읽는 법

- 코딩 벤치마크 수치는 아마존 모델 카드 기준이며 대부분 아마존이 직접 측정했다. 독립 리더보드 수치는 5장 표에 별도 표시했다.
- 가격 막대에서 솔라 프로 4가 가장 싸지만 체급이 다른 모델이다. 같은 일을 시켰을 때의 작업당 비용은 별개 문제다.
- 특징 비교 표는 우열이 아니라 용도 구분용이다.

---

## 3. 에르고란 무엇인가?

### 3.1 출시 개요

| 항목 | 내용 |
|---|---|
| 공개일 | 2026-12-01, AWS re:Invent 2026 (라스베이거스) |
| 개발 조직 | Amazon Frontier Model Research (FMR) |
| 발표자 | Peter DeSantis 수석부사장 (AI 모델·칩·양자 조직 총괄) |
| 성격 | 아마존 최초의 자체 개발 오픈웨이트 모델. 기존 Nova 계열은 Bedrock API 전용이었다 |
| 주 용도 | 에이전트 코딩, 다단계 장기 실행 업무 자동화 |
| 제공 경로 | Amazon Bedrock, Kiro, Amazon SageMaker AI(미세조정·호스팅), Hugging Face(`Amazon-FMR/Ergo`) |
| Bedrock 표기 | Amazon Ergo-1.0 |

### 3.2 아마존이 내세운 출시 이유

1. 미국산 오픈웨이트 공백. 고성능 오픈웨이트 시장은 Moonshot AI, DeepSeek, Z.ai, 알리바바 등 중국 연구소가 주도해 왔다. 아마존 측은 고객이 공급 연속성, 보안, 새 규제를 걱정한다고 설명했다.
2. 규제 환경. 미국 상무부가 중국 AI 연구소를 Entity List에 올리는 방안을 검토했다는 보도가 있었고, 11월에는 미국 기업의 중국 모델 사용 공개를 의무화하는 방안이 검토 중이라는 보도와 미중경제안보검토위원회의 제한 권고가 이어졌다. 아직 확정된 금지 조치는 없다.
3. 프롬프트와 데이터 통제. 폐쇄형 API에 보내는 프롬프트와 데이터를 기업이 통제할 수 없다는 우려에 대해, 자체 인프라 구동과 자체 데이터 미세조정이 가능한 모델로 답한다는 구도다.
4. 사업 모델. 모델은 무료로 풀고 속도를 판다. 최고 속도는 아마존 자체 칩에서만 나온다.

### 3.3 개발 과정에서 공개된 사실

- 학습 인프라를 처음부터 11개월 만에 구축했다고 밝혔다.
- 사전학습은 AWS GPU 클러스터에서, 사후학습은 Trainium을 포함한 여러 가속기에서 진행했다.
- 칩 팀과 모델 팀이 한 조직 아래에서 공동 설계했다. 기존 모델 구조가 자체 칩에 잘 맞지 않는다는 점이 자체 모델 개발의 계기였다고 한다.
- 베이스 모델의 연산 효율은 Kimi K2 Base 대비 코드 19.6배, 문서 5.9배라고 주장한다.
- 아마존은 더 큰 모델을 계속 학습하겠다고 밝혔다.

---

## 4. 아키텍처와 사양

| 항목 | 값 |
|---|---|
| 구조 | Mixture-of-Experts 트랜스포머 |
| 전체 파라미터 | 1.1조 (1.1T) |
| 토큰당 활성 파라미터 | 550억 (55B) |
| 전문가 구성 | 라우팅 전문가 256개 중 토큰당 8개 활성, 공유 전문가 1개 |
| 컨텍스트 윈도우 | 1M 토큰 |
| 최대 출력 | 128K (131,072) 토큰 |
| 입출력 | 텍스트 입력, 텍스트 출력 |
| 추론 | 항상 추론. 강도는 low, medium, high, xhigh, max 중 선택 |
| 지식 기준 시점 | Bedrock 모델 카드는 2026년 5월, Hugging Face 모델 카드는 2026년 6월로 표기 |
| 가중치 용량 | MXFP4 626GB, MXFP8 1.17TB, BF16 2.22TB |

모델 카드가 스스로 밝힌 한계

- 이미지, 스크린샷, 다이어그램을 읽지 못한다.
- 추론을 끌 수 없어 단순 작업에서도 출력 토큰이 더 든다.
- 첫 시도 정확도는 최상위 폐쇄형 모델에 못 미친다. 에이전트가 변경 사항을 스스로 테스트하고 검증하게 하라는 권고가 붙어 있다.
- 일반 지식과 과학 추론은 상대적으로 약하다.
- 덜 대표된 언어, 프레임워크, 도메인에서는 성능이 고르지 않을 수 있다. 한국어 성능 수치는 공개된 것이 없다.

---

## 5. 벤치마크 성능

### 5.1 주요 수치

굵은 글씨는 해당 행의 오픈웨이트 1위다. † 표시는 독립 운영 공개 리더보드 수치이고, 나머지는 아마존 자체 측정이다. 폐쇄형 모델 열은 참조용이며 빈칸은 확인된 수치가 없다는 뜻이다.

| 벤치마크 | Ergo | Kimi K3.1 Pro | GLM 5.3 | Inkling 2 Small | Mistral Large 4 | Opus 5.5 (폐쇄) | GPT-6 Astra (폐쇄) |
|---|---|---|---|---|---|---|---|
| FMR-Bench AI SWE (내부) | **65.4** | 58.6 | 44.3 | 51.3 | 39.4 | 85.3 | 80.8 |
| FMR-Bench Ultra Long Horizon (내부) | **20.5** | 13.1 | 9.7 | 6.0 | 7.5 | | |
| FMR-Bench Code Quality (내부) | **32.1** | 28.1 | 19.7 | 26.6 | 20.4 | | |
| DeepSWE | 74.2 | **77.9** | 69.5 | 67.3 | 59.1 | 71.3 | 71.2 |
| FrontierSWE v2 | **31.5** | 29.3 | 30.2† | 25.9† | 15.8 | | |
| Terminal-Bench 4.0 | 46.2 | **63.3** | 36.9 | 12.9 | 30.1 | | |
| ProgramBench | 23.5 | **24.1** | 14.8 | 12.2 | 12.7 | | |
| Terminal-Bench Science 0.1 | 21.3 | **35.7** | 5.7† | 2.9 | 3.1 | 61.2 | 67.9 |
| FrontierML | 24.5 | **29.6**† | 19.6† | 8.8 | 12.7 | | |
| AutomationBench-AA | 70.0† | **73.3**† | 62.2† | 45.6† | 57.8† | 69.5 | 68.5 |
| GDPval-AA 1.0 | 86.2 | **89.0** | 87.4 | 88.4 | 86.7 | | |
| Briefcase-AA 1.1 (Elo) | 1615† | **1672**† | 1498† | 1527† | 1347† | | |

이전 세대 폐쇄형 모델의 FMR-Bench AI SWE 점수는 GPT-5.5가 55.3이다(에르고가 약 18% 높다는 보도와 일치). Opus 4.8의 40.8은 첨부 초안에만 있는 수치로 교차 확인하지 못했다.

### 5.2 수치를 읽는 법

- "7개 코딩 벤치마크 전부 1위"는 미국 오픈웨이트 모델 안에서의 이야기다. 전체 오픈웨이트로 보면 공개 벤치마크 9개 행 중 에르고가 1위인 것은 FrontierSWE v2 하나이고, 나머지 8개는 Kimi K3.1 Pro가 앞선다.
- 에르고가 전부 1위인 3개 행은 아마존 내부 평가다. 위성 시스템, 로보택시, AWS, 프라임 비디오, 리테일, 칩 설계 등 사내 실제 과제에서 뽑았고 학습에 쓰지 않았다는 설명이지만, 외부에서 재현할 수 없다.
- Terminal-Bench 4.0에서는 Kimi와 약 17점 차이가 난다. 터미널 중심 에이전트 작업이 많다면 직접 평가가 필요하다.
- DeepSWE와 AutomationBench-AA에서는 Opus 5.5와 GPT-6 Astra를 근소하게 앞선다. 반면 내부 평가와 과학 영역에서는 최신 폐쇄형 모델이 크게 앞선다.
- 아마존은 공개 벤치마크 1위에 집착하지 않으며, 시험 맞춤 학습을 피했다는 입장이다. 이 주장 자체도 검증 대상이다.

### 5.3 단일 프롬프트 데모 (첨부 초안 기준)

아래는 첨부 초안이 발표 자료에서 옮긴 사례다. 원문 페이지를 직접 열지 못해 단어 수와 결과 수치는 재확인하지 못했다.

| 데모 | 프롬프트 길이 | 결과 요약 |
|---|---|---|
| 체스 게임 | 31단어 | 캐슬링, 앙파상, 프로모션, 50수 규칙 등 전체 규칙과 컴퓨터 대전, 기보 구현 |
| 블랙홀 광선 추적 | 24단어 | 슈바르츠실트 시공간의 GPU 기반 렌더러 |
| 푸리에 회전 원 | 42단어 | 마우스로 그린 외곽선을 푸리에 급수로 재현 |
| 포물체 시뮬레이터 | 173단어 | 외부 라이브러리 없는 단일 파일, 자동 검증 훅 포함 |
| Ratekeeper 라이브러리 | 13단어 | 토큰 버킷, 슬라이딩 윈도, WSGI 미들웨어, CLI. 비공개 테스트 48개 통과 |
| 외상매입금 3-way match | 135단어 | 송장 62장과 PO, 수령 내역, 규정 대조. 위장 중복 송장 2건 적발, 대시보드 생성 |
| 주말 고객지원 수신함 분류 | 122단어 | 메일 60통 분류, 긴급 7건 추출, 영어·독일어·스페인어 답장 초안 |

---

## 6. 가격과 속도: 다른 모델 대비 장점

질문: 에르고를 다른 AI 모델과 비교했을 때 가격과 속도 장점은 무엇인가?

### 6.1 토큰 단가

100만 토큰당 USD, 정가 기준.

| 모델 | 구분 | 입력 | 캐시 읽기 | 출력 |
|---|---|---|---|---|
| Amazon Ergo (Bedrock Global) | 오픈웨이트 | $1.00 | $0.03 | $3.00 |
| Amazon Ergo (Bedrock US) | 오픈웨이트 | $1.10 | $0.033 | $3.30 |
| GLM 5.3 (Z.ai API) | 중국 오픈웨이트 | $1.40 | | $4.40 |
| Kimi K3.1 Pro (Moonshot API) | 중국 오픈웨이트 | $2.00 | $0.20 | $10.00 |
| Claude Opus 5.5 | 폐쇄형 | $4.00 | $0.20 | $20.00 |
| Solar Pro 4 (업스테이지 콘솔) | 한국 폐쇄형 | $0.30 | $0.06 | $1.20 |

- Opus 5.5 대비 입력은 25%, 출력은 15% 가격이다.
- Kimi K3.1 Pro 공식 API 대비 입력은 절반, 출력은 30%다.
- 캐시 읽기 $0.03은 긴 시스템 프롬프트와 코드베이스 컨텍스트를 매 턴 다시 보내는 에이전트 루프에서 효과가 크다. 다만 캐시 쓰기는 $1.25(TTL 30분)로 일반 입력보다 비싸므로, 캐시가 실제로 적중할 때만 이득이다.
- Bedrock에서 Standard, Flex, Batch 단가가 같다. 배치 할인이 따로 없다는 뜻이기도 하다.
- DeSantis는 이 가격이 출시 프로모션이 아니라고 말했다.

월 사용량 예시 (입력 1억 토큰, 출력 1천만 토큰, 캐시 미사용)

| 모델 | 계산 | 월 비용 |
|---|---|---|
| Ergo (Global) | 100 x $1 + 10 x $3 | $130 |
| Kimi K3.1 Pro | 100 x $2 + 10 x $10 | $300 |
| Opus 5.5 | 100 x $4 + 10 x $20 | $600 |

### 6.2 작업당 비용과 시간

토큰 단가보다 중요한 지표는 과제 하나를 끝내는 데 드는 돈과 시간이다.

| 비교 | 에르고 | 상대 모델 | 비고 |
|---|---|---|---|
| 내부 AI SWE 과제당 시간 | 14.3분 | Kimi K3.1 Pro 21.7분 | 소요 시간 34% 단축, 처리 속도로는 약 1.5배 |
| 내부 AI SWE 과제당 비용 | $1.41 | Kimi K3.1 Pro $1.58 | 약 10% 저렴 |
| 기조연설 주장 | 3.5배 빠름, 비용 10분의 1 | Claude Opus 5.5 | 과제와 조건 미공개 |

모두 아마존 자체 벤치마크에서 나온 아마존의 주장이다. 아마존이 말하는 "50% 더 빠르다"는 속도 배율 기준이고, 소요 시간으로 환산하면 34% 감소다.

### 6.3 속도의 원천

| 구성 | 출력 속도 | 상태 |
|---|---|---|
| Bedrock 기본 (Trainium3) | 초당 400토큰 이상 | 정식 제공 |
| Turbo (Trainium3 + Trainium3SR) | 초당 2,200토큰 | 제한 프리뷰, 가격 미발표 |

- 아마존은 기본 속도가 동급 모델의 2배 이상이라고 주장한다. 참고로 Artificial Analysis가 측정한 솔라 프로 4의 속도는 초당 95토큰 내외다.
- Trainium3SR은 Trainium3에 온칩 SRAM 기반 칩을 결합한 분리형 추론 시스템이다. Trainium3가 프롬프트를 읽고(prefill), SRAM 칩이 토큰 생성(decode)을 맡아 메모리 병목을 줄인다.
- 아마존은 다른 Bedrock 모델도 Trainium3SR에 맞춰 최적화할 계획이고, Trainium3를 2027년에 AWS 밖 고객에게도 제공할 계획이라고 밝혔다.

### 6.4 가격·속도 장점의 단서

- 최고 속도는 아마존 칩 전용이다. 일반 GPU에서도 돌아가지만 같은 속도는 나오지 않는다고 AWS 스스로 밝혔다.
- 에르고는 항상 추론하고, 추론 토큰은 출력 토큰으로 과금된다. 단순 작업 위주라면 단가 이점이 줄어든다.
- 첫 시도 정확도가 폐쇄형 최상위보다 낮으므로 재시도와 검증 턴이 늘면 할인 폭이 깎인다. 토큰 단가는 작업당 비용이 아니다.
- 자체 호스팅은 가중치는 무료지만 하드웨어가 무겁다. 비용만으로는 관리형 API를 이기기 어렵고, 자체 호스팅의 명분은 데이터 소재지와 통제권이다.

---

## 7. 오픈웨이트 라이선스와 사용 시 주의점

질문: 에르고의 오픈웨이트 라이선스와 사용 시 주의할 점은 무엇인가?

### 7.1 Amazon Ergo Open-Weights License 요약

| 구분 | 내용 |
|---|---|
| 비용 | 무료 |
| 허용 | 실행, 미세조정, 수정, 재배포, 상업 제품 탑재 |
| 조건 | 허용 사용 정책(Acceptable Use Policy, Exhibit A) 준수 |
| MaaS 조항 | 계열사 합산 총매출이 연속 12개월 기준 $2,000만을 넘는 사업자가 에르고 또는 그 수정본을 "Model as a Service"로 제공하려면 아마존과 별도 서면 계약 필요 |
| MaaS의 뜻 | 제3자가 API나 호스팅 접근으로 모델을 실행하거나 미세조정하고, 이용자가 자기 입력이나 학습 데이터를 통제하며 출력을 받는 서비스 |
| MaaS 조항 예외 | 사내 이용, 연구, 자사 제품·서비스의 기능으로 에르고를 내장하는 경우 |
| 금지 | 에르고로 학습 데이터를 복원하려는 시도 |
| 보증 | 가중치는 "있는 그대로(as is)" 제공, 보증 없음 (5조). 아마존 책임 배제 (6조) |
| 없는 조항 | 출력물을 다른 모델 학습에 쓰는 것을 막는 조항은 없다고 보도됨 |

허용 사용 정책의 주요 내용

- 중대한 결과를 낳는 의사결정에는 사람의 감독과 안전장치를 요구한다.
- EU AI법 6조의 고위험 용도를 의도한 모델이 아니라고 명시한다.
- 18세 미만 이용자를 대상으로 하지 않는다.

정리하면 오픈웨이트이지 오픈소스는 아니다. OSI 기준의 오픈소스 라이선스가 아니며, 라이선스 원문은 AWS 문서의 모델 카드 라이선스 페이지에서 확인해야 한다. 이 문서는 법률 자문이 아니다.

### 7.2 사업 유형별 해석

| 사업 형태 | MaaS 조항 적용 |
|---|---|
| 사내 개발 도구, 업무 자동화에 에르고 사용 | 해당 없음 |
| 자사 SaaS의 기능으로 에르고 내장 (고객이 모델을 직접 호출하지 않음) | 해당 없음 |
| GPU 임대만 하고 고객이 직접 에르고를 올려 씀 | 조문 해석 필요. 호스팅 접근 제공에 해당하는지 원문 확인 권장 |
| 에르고를 API로 재판매하는 추론 서비스, 그룹 매출 $2,000만 이하 | 별도 계약 불필요 |
| 같은 서비스, 그룹 매출 $2,000만 초과 | 아마존과 별도 서면 계약 필요 |

매출은 서비스 매출이 아니라 계열사를 합친 그룹 총매출 기준이라는 점을 놓치기 쉽다. 추론 호스팅이나 네오클라우드 사업을 하는 곳은 그룹 매출 구조부터 점검해야 한다.

### 7.3 Bedrock 이용과 자체 호스팅의 차이

| 항목 | Bedrock | 자체 호스팅 |
|---|---|---|
| 데이터 처리 | 제로 데이터 보관(ZDR), 운영자 접근 차단(ZOA). 단 자동 남용 탐지 대상 | 전적으로 운영 주체 책임 |
| 학습 사용 | 프롬프트와 출력을 학습에 쓰지 않음 | 해당 없음 |
| IP 면책 | AWS가 정식 출시 아마존 모델의 출력에 대해 제공 | 없음. 가중치는 무보증 |
| 안전장치 | Bedrock Guardrails 선택 적용 | 직접 구축 |
| 처리 위치 | 교차 리전 프로파일만 가능 | 원하는 곳 |
| 속도 | Trainium3에서 400+ tok/s | 하드웨어에 따라 다름 |

### 7.4 사용 시 주의점 체크리스트

리전과 데이터 소재지

- Bedrock의 에르고는 리전 내(In-Region) 추론을 지원하지 않는다. US Geo 프로파일과 Global 프로파일만 있다.
- 서울 리전(ap-northeast-2)은 Global 프로파일만 쓸 수 있다. 요청이 미국, 유럽, 아시아태평양의 다른 리전에서 처리될 수 있다.
- 금융, 공공 등 데이터 국내 처리 의무가 있는 조직은 Bedrock 경로를 쓰기 전에 법무·보안 검토가 필요하다. 대안은 국내 인프라 자체 호스팅이다.
- 실제 처리 리전은 CloudTrail의 `inferenceRegion` 필드로 확인할 수 있다. 현재 라우팅은 `GetInferenceProfile`로 조회한다.

호출과 과금

- 기본 모델 ID `amazon.ergo-1.0`은 직접 호출할 수 없다. `global.amazon.ergo-1.0` 또는 `us.amazon.ergo-1.0`을 써야 한다.
- 추론 강도 `none`은 400 오류다.
- 출력 한도를 8,192토큰 이상으로 잡아야 한다. 추론이 한도 일부를 쓰기 때문에 낮게 잡으면 빈 응답이 나온다.
- 요청마다 설정한 출력 한도 전체가 계정 할당량에서 예약된다. 필요 이상으로 크게 잡으면 스로틀링이 빨리 온다.
- Knowledge Bases, 지능형 프롬프트 라우팅, 토큰 카운트 API는 지원하지 않는다.
- 서버 측 웹 검색은 문서 간 표기가 엇갈린다. 모델 카드 기능 목록에는 있고, 코딩 도구 가이드는 미지원으로 안내한다. Codex에서는 `web_search`를 꺼야 한다.

모델 특성

- 텍스트 전용이다. UI 스크린샷이나 설계 도면을 읽히는 워크플로에는 맞지 않는다.
- 그럴듯하지만 틀린 코드를 낼 수 있다. 병합 전 리뷰와 자동 테스트를 전제로 설계해야 한다.
- 한국어를 포함한 비영어권 성능은 공개 수치가 없으므로 자체 평가가 필요하다.

자체 호스팅

- 가장 가벼운 MXFP4 빌드도 626GB이고 데이터센터급 다중 GPU가 필요하다. 노트북이나 소비자용 GPU로는 구동할 수 없다.
- 안전장치와 런타임 데이터 보호는 배포자 책임이다.

---

## 8. AWS 연동성

### 8.1 Bedrock

| 항목 | 내용 |
|---|---|
| 엔드포인트 | `bedrock-runtime` |
| 지원 API | Responses, Chat Completions(OpenAI 호환), Converse, InvokeModel |
| 추론 프로파일 | `global.amazon.ergo-1.0`, `us.amazon.ergo-1.0` |
| 인증 | Bedrock API 키(`AWS_BEARER_TOKEN_BEDROCK`) 또는 IAM 자격 증명 |
| 지원 기능 | 스트리밍, 암시적·명시적 프롬프트 캐싱, 클라이언트 측 도구 호출, 구조화 출력, 시스템 프롬프트, 호출 로그, Guardrails, 요약된 추론, 배치 추론, 애플리케이션 추론 프로파일 |
| 미지원 | Knowledge Bases, 지능형 프롬프트 라우팅, 토큰 카운트, 워터마킹 |
| 서비스 티어 | Standard, Flex, Batch (단가 동일) |
| 수명 주기 | Active. 종료 시 최소 45일 전 공지 |

OpenAI 호환 API를 지원하므로 기존 OpenAI SDK 코드의 `base_url`과 모델 이름만 바꿔 붙일 수 있다는 점이 실무상 가장 큰 편의다.

### 8.2 리전 가용성

| 리전 그룹 | In-Region | US Geo | Global |
|---|---|---|---|
| 미국 4개 리전 (us-east-1, us-east-2, us-west-1, us-west-2) | 불가 | 가능 | 가능 |
| 서울 (ap-northeast-2), 도쿄, 오사카, 싱가포르, 시드니 등 아시아태평양 | 불가 | 불가 | 가능 |
| 유럽 주요 리전, 캐나다, 상파울루, 케이프타운, 텔아비브 등 | 불가 | 불가 | 가능 |
| 홍콩 (ap-east-1), UAE, 사우디, 바레인 | 불가 | 불가 | 불가 |

유럽 전용이나 아시아 전용 Geo 프로파일은 없다.

### 8.3 그 밖의 AWS 서비스

| 서비스 | 연동 내용 |
|---|---|
| Amazon SageMaker AI | 자사 데이터로 미세조정하고 AWS 안에서 호스팅 |
| Bedrock AgentCore harness | 에르고를 하네스 기본 모델로 지정하거나 호출 단위로 전환 가능. 세션 중 전환해도 대화 컨텍스트 유지. Converse API와 교차 리전 프로파일 사용 |
| Kiro | 출시일부터 에르고 제공 |
| Trainium3 인스턴스 | SGLang이 `trn3.48xlarge`에서 에르고 서빙 지원 (sglang-neuron 플러그인, EFA 기반 prefill/decode 분리) |
| Bedrock Guardrails | 선택 적용 |
| CloudTrail | 교차 리전 호출의 실제 처리 리전 기록 |
| IAM | 추론 프로파일과 기반 모델 ARN에 `bedrock:InvokeModel`, `bedrock:InvokeModelWithResponseStream` 허용 필요 |

### 8.4 연동 구조 요약

```
[개발자 도구]                 [AWS 관리형 경로]                    [실행 하드웨어]
OpenCode / Codex CLI  ──┐
Claude Code + LiteLLM ──┼─>  Bedrock (global./us. 프로파일)  ──>  Trainium3 (400+ tok/s)
Kiro                  ──┤                                   └─>  Trainium3SR (Turbo, 프리뷰)
AgentCore harness     ──┘
자사 애플리케이션      ───>  SageMaker AI (미세조정·호스팅)

[자체 운영 경로]
Hugging Face 가중치  ──>  vLLM / SGLang  ──>  자체 GPU 클러스터 또는 trn3.48xlarge
```

---

## 9. 중국산 오픈웨이트와의 차별점

### 9.1 사양 비교

| 항목 | Amazon Ergo | Kimi K3.1 Pro | GLM 5.3 |
|---|---|---|---|
| 개발사 | Amazon FMR (미국) | Moonshot AI (중국) | Z.ai, 구 Zhipu (중국) |
| 가중치 공개 | 2026-12-01 | 2026년 11월 초 | 2026-08-28 |
| 파라미터 (전체 / 활성) | 1.1T / 55B | 2.8T / 104B | 약 744B / 40B |
| 컨텍스트 | 1M | 1M | 1M |
| 입력 | 텍스트 | 텍스트, 이미지 | 텍스트 |
| 가중치 용량 (MXFP4) | 626GB | 약 1.56TB | |
| 공식 API 가격 (입력 / 출력) | $1 / $3 | $2 / $10 | $1.40 / $4.40 |
| 라이선스 | Amazon Ergo Open-Weights License | Kimi K3.1 Pro License (MIT 계열에 조건 추가) | GLM-5.3 License |
| 라이선스 조건 | MaaS 사업자 매출 $2,000만 초과 시 별도 계약 | MaaS 매출 $2,000만 초과 또는 월 사용자 1억 명 초과 시 조건 | 매출 $100억 초과 호스팅 사업자는 보안 심사 |

### 9.2 에르고가 다른 점

1. 원산지와 규제 리스크. 미국 내 중국 모델 제한 논의(Entity List 등재 검토, 사용 공개 의무 검토, 민감 시스템 사용 제한 권고)가 진행 중이고, 반대로 중국 상무부가 첨단 모델 가중치의 해외 제공을 제한하는 방안을 협의했다는 보도도 있었다. 양방향 규제 불확실성에서 벗어나 있다는 점이 에르고의 가장 큰 차별점이다. 미국 정부, 방산, 금융권 고객과 거래하는 기업일수록 의미가 크다.
2. 관리형 서비스의 법적 보호. Bedrock 경로에서는 제로 데이터 보관, 운영자 접근 차단, 출력물 IP 면책이 붙는다. 가중치만 내려받아 쓰는 중국 모델에는 없는 층이다.
3. 칩 공동 설계로 얻은 속도. 에르고의 400~2,200 tok/s는 모델을 Trainium에 맞춰 설계한 결과다. 중국 오픈웨이트는 범용 GPU 기준으로 설계됐다.
4. 크기 대비 효율. 에르고는 Kimi K3.1 Pro의 약 40% 파라미터로 일부 코딩 지표에서 비슷한 점수를 낸다. 가중치 용량이 626GB 대 1.56TB라 자체 호스팅 시 저장과 메모리 부담이 작다.
5. AWS 생태계 통합. IAM, CloudTrail, Guardrails, AgentCore, SageMaker와 한 계정 체계에서 묶인다.
6. 안전성 평가 공개. 아마존의 Frontier Model Safety Framework에 따라 외부 기관과 사이버, CBRN, 통제 상실, 유해 조작 영역을 평가했다고 밝혔다.

### 9.3 차별점이 아닌 것, 열위인 것

- 라이선스 개방성은 우위가 아니다. Kimi K3.1 Pro도 MaaS $2,000만 조항이 사실상 같고, GLM 5.3은 문턱이 $100억으로 훨씬 높다.
- 순수 성능은 Kimi K3.1 Pro가 공개 벤치마크 대부분에서 앞선다. 특히 Terminal-Bench 4.0과 과학·ML 영역의 격차가 크다.
- Kimi K3.1 Pro는 이미지 입력을 지원하지만 에르고는 텍스트 전용이다.
- 중국 모델도 Bedrock에서 쓸 수 있다. Bedrock은 Kimi, GLM, DeepSeek 등 중국 오픈 모델을 함께 제공한다. 따라서 "AWS에서 쓸 수 있다"는 것만으로는 차별점이 되지 않고, 차별점은 원산지와 속도, 가격이다.
- 가중치가 한번 공개되면 회수할 수 없다는 오픈웨이트 공통의 위험은 에르고도 같다.

---

## 10. 한국 모델과의 비교: 업스테이지 솔라, 크래프톤 라온

### 10.1 비교 대상 정리

업스테이지는 오픈웨이트(솔라 오픈)와 상용 API(솔라 프로, 솔라 미니) 두 갈래를 운영한다. 크래프톤은 2026년 4월 AI 모델 브랜드 라온(Raon)을 출범해 음성·비전 모델을 먼저 공개했고, 11월 25일 자체 개발 LLM 라온-1 미니 정식판을 냈다.

| 항목 | Amazon Ergo | Solar Open 2 | Solar Pro 4 | Raon-1 mini |
|---|---|---|---|---|
| 개발사 | Amazon FMR | 업스테이지 | 업스테이지 | 크래프톤 |
| 공개 | 2026-12-01 | 2026-07-23 | 2026-08 | 프리뷰 10-21, 정식 11-25 |
| 가중치 | 공개 | 공개 | 비공개 | 공개 |
| 파라미터 (전체 / 활성) | 1.1T / 55B | 250B / 15B | 미공개 | 28.8B / 4.3B |
| 컨텍스트 | 1M | 1M | 524K | 262K |
| 라이선스 | Amazon Ergo Open-Weights License | Solar License (Apache 2.0 기반) | 상용 API | Apache 2.0 |
| API 가격 (입력 / 출력) | $1 / $3 | 자체 구동 중심 | $0.30 / $1.20 정가 | 한시 무료 |
| 자체 구동 최소 사양 | GB300 4장 또는 B300급 8장 | 양자화 시 H200 2장 | 해당 없음 | NVFP4 기준 24GB VRAM 1장 |
| 추론 제어 | 항상 추론, 5단계 | | | 6단계, 끄기 가능 |
| 주력 | 에이전트 코딩, 장기 실행 | 한국어 에이전트, 소버린 AI | 문서 처리, 업무 에이전트 | 한국어 대화, 경량 에이전트 |
| 개발 배경 | AWS 칩 공동 설계 | 정부 독자 AI 파운데이션 모델 프로젝트 | 상용 주력 | 설계부터 학습까지 자체 수행 |

보충

- 솔라 오픈 2는 지시 이행, 도구 호출, 에이전트 종합 평가에서 DeepSeek V4 Flash, Mistral Medium 3.5 등을 웃돌았고, 한국어 벤치마크에서 GPT-5.4 mini와 Claude Haiku 4.5보다 높았다고 업스테이지가 발표했다.
- 솔라 프로 4는 Terminal-Bench v2.1 57점, 장문 이해 AA-LCR 71점, 자체 평가 SWE-bench Verified 70.6을 내세운다. Artificial Analysis 종합 지수는 발표 당시 42점으로 소개됐으나 이후 집계 페이지에는 28점대로 표시된 사례가 있어, 인용할 때 지수 버전을 확인해야 한다.
- 업스테이지는 10월에 솔라 미니 4(350억 / 활성 30억, GPU 1장 구동)를 냈고, 11월 말 솔라 미니 4.5 프리뷰가 OpenRouter에 올라왔다.
- 라온-1 미니는 MultiChallenge 64.9, GDPVal 72.3, BrowseComp Plus 55.9로 동급 MoE 비교군 1위라고 크래프톤이 발표했다. 2027학년도 수능 평가에서 450점 만점에 401.3점으로 비교한 한국 모델 중 최고점이라고 밝혔다. 프리뷰 단계에서는 터미널 코딩이 약하다는 외부 블로그 분석이 있었다.
- 크래프톤은 규모를 키운 라온-1을 예고했다.

### 10.2 왜 점수를 나란히 놓을 수 없는가

- 공통 벤치마크가 없다. 에르고는 Terminal-Bench 4.0(46.2), 솔라 프로 4는 Terminal-Bench v2.1(57)로 버전이 다르다. 숫자만 보면 솔라가 높지만 다른 시험이다.
- GDPval도 에르고는 GDPval-AA 1.0(86.2), 라온은 자체 측정 GDPVal(72.3)로 평가 방식이 다르다.
- 체급 차이가 크다. 활성 파라미터 기준으로 에르고는 라온-1 미니의 약 13배, 솔라 오픈 2의 약 3.7배다.
- 한국 모델은 한국어 성능을 수치로 공개했지만 에르고는 한국어 수치가 없다.

### 10.3 용도별 구분

| 상황 | 더 맞는 선택 | 이유 |
|---|---|---|
| 대규모 코드베이스 리팩터링, 장시간 자율 코딩 에이전트 | Ergo | 체급, 1M 컨텍스트, 128K 출력, 속도 |
| 에이전트 루프가 빨라야 하는 대화형 개발 도구 | Ergo (특히 Turbo) | 400~2,200 tok/s |
| 데이터가 국내를 벗어나면 안 되는 금융·공공 업무 | Solar Open 2, Raon-1 mini 자체 구동 | 적은 GPU로 국내 온프레미스 가능. Ergo의 Bedrock 경로는 리전 내 추론 불가 |
| 한국어 문서 처리, HWP 등 국내 서식 | Solar Pro 4 | 문서 처리 솔루션과 결합, 한국어 특화 |
| 단일 GPU, 엣지, 사내 PC급 서버 | Raon-1 mini | 24GB VRAM에서 256K 컨텍스트 |
| 한국어 고객 응대, 게임 내 대화 | Raon-1 mini, Solar | 한국어 대화 품질 수치 공개 |
| 대량 반복 자동화에서 토큰 단가 최소화 | Solar Mini 계열, Raon-1 mini | 소형 모델 단가 |
| 미국 고객·규제 대응이 필요한 글로벌 제품의 코딩 백엔드 | Ergo | 미국산, IP 면책, AWS 통합 |

조합 전략도 현실적이다. 코드 생성과 장기 실행은 에르고에 맡기고, 한국어 문서 이해와 고객 응대, 국내 데이터가 걸린 단계는 국내 인프라의 솔라나 라온으로 처리하는 식이다.

---

## 11. Getting Started

### 11.1 경로 선택

| 경로 | 준비물 | 걸리는 시간 | 적합한 경우 |
|---|---|---|---|
| A. Bedrock API | AWS 계정, API 키 | 수 분 | 대부분의 팀 |
| B. 코딩 도구 연동 | 경로 A + OpenCode, Codex CLI, Claude Code, Kiro 중 하나 | 10~20분 | 개발자 개인 워크플로 |
| C. SageMaker AI | AWS 계정, 학습 데이터 | 수 시간 이상 | 미세조정이 필요한 경우 |
| D. 자체 호스팅 | 데이터센터급 GPU 노드 | 수 일 | 데이터 소재지 통제, 폐쇄망 |

### 11.2 경로 A: Bedrock API

1단계. 권한 설정

호출 주체(IAM 사용자·역할 또는 API 키에 연결된 사용자)에 아래 리소스에 대한 `bedrock:InvokeModel`, `bedrock:InvokeModelWithResponseStream`을 허용한다.

- 추론 프로파일 `global.amazon.ergo-1.0`, `us.amazon.ergo-1.0`
- `arn:aws:bedrock:*::foundation-model/amazon.ergo-1.0`

2단계. API 키 발급

Bedrock 콘솔의 API keys 메뉴에서 장기 키를 만들고 환경 변수로 등록한다. 단기 키는 `aws-bedrock-token-generator`로 만들 수 있고 만료 후 재발급해야 한다.

```bash
export AWS_BEARER_TOKEN_BEDROCK="발급받은_키"
```

3단계. 첫 호출 (OpenAI SDK, Chat Completions)

```python
# pip install -U openai
import os
from openai import OpenAI

REGION = "us-west-2"  # 서울은 "ap-northeast-2". 서울에서는 global 프로파일만 가능
client = OpenAI(
    base_url=f"https://bedrock-runtime.{REGION}.amazonaws.com/openai/v1",
    api_key=os.environ["AWS_BEARER_TOKEN_BEDROCK"],
)

resp = client.chat.completions.create(
    model="global.amazon.ergo-1.0",        # 기본 ID amazon.ergo-1.0 은 호출 불가
    messages=[
        {"role": "system", "content": "당신은 시니어 백엔드 엔지니어입니다."},
        {"role": "user", "content": "토큰 버킷 방식 rate limiter를 Python WSGI 미들웨어로 작성해 주세요."},
    ],
    reasoning_effort="medium",             # low | medium | high | xhigh | max. none 은 400 오류
    max_completion_tokens=8192,            # 추론이 일부를 쓰므로 8192 이상
)
print(resp.choices[0].message.content)
print(resp.usage)
```

4단계. boto3를 쓰는 경우 (Converse API)

```python
# pip install boto3
import boto3

client = boto3.client("bedrock-runtime", region_name="us-west-2")
response = client.converse(
    modelId="global.amazon.ergo-1.0",
    system=[{"text": "당신은 시니어 백엔드 엔지니어입니다."}],
    messages=[{"role": "user", "content": [{"text": "이 함수의 경계 조건 테스트를 작성해 주세요."}]}],
    inferenceConfig={"maxTokens": 8192},
)
print(response["output"]["message"]["content"])
```

InvokeModel을 쓴다면 본문은 `prompt` 문자열이 아니라 `messages` 배열과 `max_tokens`를 담은 JSON이다.

5단계. 도구 호출

OpenAI 방식 그대로다. 요청에 `tools` 배열을 넣으면 응답에 `tool_calls`가 오고, 코드에서 함수를 실행한 뒤 `role: "tool"` 메시지로 결과를 돌려보내 다시 호출한다. 검색 같은 도구는 클라이언트 쪽에서 실행하는 것을 기본으로 설계한다.

6단계. 비용 절감 설정

- 반복되는 시스템 프롬프트와 코드 컨텍스트에는 프롬프트 캐싱을 쓴다. 읽기 $0.03, 쓰기 $1.25, TTL 30분.
- 출력 한도는 필요한 만큼만 잡는다. 한도 전체가 할당량에서 예약된다.
- 쉬운 작업은 `reasoning_effort="low"`로 낮춘다.

### 11.3 경로 B: 코딩 도구 연동

공통 전제: 11.2의 권한과 API 키. 모델 ID는 추론 프로파일 ID를 쓴다.

OpenCode (Chat Completions 직접 사용)

`~/.config/opencode/opencode.json`

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "bedrock-runtime": {
      "npm": "@ai-sdk/openai-compatible",
      "name": "Amazon Bedrock",
      "options": {
        "baseURL": "https://bedrock-runtime.us-west-2.amazonaws.com/openai/v1",
        "apiKey": "{env:AWS_BEARER_TOKEN_BEDROCK}"
      },
      "models": {
        "global.amazon.ergo-1.0": {
          "name": "Ergo 1.0",
          "limit": { "context": 1048568, "output": 131072 },
          "options": { "reasoningEffort": "medium" }
        }
      }
    }
  },
  "model": "bedrock-runtime/global.amazon.ergo-1.0"
}
```

프로젝트 폴더에서 `opencode`를 실행한다. `limit.output`은 실제 필요에 맞춰 낮추는 편이 할당량에 유리하다.

Codex CLI (Responses API 직접 사용)

`~/.codex/config.toml`

```toml
model = "global.amazon.ergo-1.0"
model_provider = "bedrock-runtime"
model_reasoning_effort = "medium"
web_search = "disabled"          # 필수. 서버 측 내장 도구 미지원
model_context_window = 1048568

[model_providers.bedrock-runtime]
name = "Amazon Bedrock"
base_url = "https://bedrock-runtime.us-west-2.amazonaws.com/openai/v1"
env_key = "AWS_BEARER_TOKEN_BEDROCK"
wire_api = "responses"
```

셸 설정에 `export AWS_REGION=us-west-2`를 추가한다. Codex는 AWS CLI 프로파일의 리전을 읽지 않는다. 시작할 때 모델 메타데이터를 찾지 못했다는 경고는 무시해도 된다.

Claude Code (LiteLLM 프록시 필요)

Claude Code는 Anthropic Messages API를 쓰기 때문에 에르고에 직접 붙지 않는다. 로컬 LiteLLM 프록시가 요청을 Bedrock 호출로 변환한다.

`~/ergo-claude-code/litellm.yaml`

```yaml
model_list:
  - model_name: global.amazon.ergo-1.0
    litellm_params:
      model: openai/global.amazon.ergo-1.0
      api_base: https://bedrock-runtime.us-west-2.amazonaws.com/openai/v1
      api_key: os.environ/AWS_BEARER_TOKEN_BEDROCK
      extra_body:
        reasoning:
          effort: medium
litellm_settings:
  drop_params: true
general_settings:
  master_key: sk-ergo-local      # 로컬 자리표시자. 아래 ANTHROPIC_AUTH_TOKEN 과 일치해야 함
```

프록시 실행

```bash
uv tool run --from 'litellm[proxy]' litellm \
  --config ~/ergo-claude-code/litellm.yaml --host 127.0.0.1 --port 4000
```

실행 스크립트 `~/ergo-claude-code/claude-ergo` (실행 권한 부여)

```bash
#!/usr/bin/env bash
export ANTHROPIC_BASE_URL="http://127.0.0.1:4000"
export ANTHROPIC_AUTH_TOKEN="sk-ergo-local"
export ANTHROPIC_MODEL="global.amazon.ergo-1.0"
export ANTHROPIC_DEFAULT_OPUS_MODEL="global.amazon.ergo-1.0"
export ANTHROPIC_DEFAULT_SONNET_MODEL="global.amazon.ergo-1.0"
export ANTHROPIC_DEFAULT_HAIKU_MODEL="global.amazon.ergo-1.0"
export CLAUDE_CODE_SUBAGENT_MODEL="global.amazon.ergo-1.0"
export CLAUDE_CODE_MAX_CONTEXT_TOKENS="1048568"
unset CLAUDE_CODE_USE_BEDROCK      # 프록시 방식이므로 Bedrock 모드는 끈다
exec claude "$@"
```

- `~/.claude/settings.json`의 `env` 블록에 `CLAUDE_CODE_USE_BEDROCK`이나 `ANTHROPIC_MODEL`이 있으면 스크립트 값을 덮어쓴다. 그럴 때는 `--setting-sources project,local` 옵션으로 사용자 설정을 건너뛴다.
- AWS 공식 가이드는 메인 모델과 하위 에이전트를 모두 에르고로 돌리는 구성이다. 메인은 Claude로 두고 하위 에이전트만 에르고로 바꾸는 혼합 구성은 프록시가 두 모델을 모두 라우팅해야 하며, 공식 가이드에 없는 구성이므로 직접 검증해야 한다.

Kiro

출시일부터 에르고를 제공한다. AWS 코딩 도구 가이드에는 Kiro 설정 절차가 따로 없으므로 Kiro 문서와 모델 선택 메뉴를 확인한다.

### 11.4 경로 C: SageMaker AI 미세조정

자사 코드베이스나 도메인 데이터로 맞춤화가 필요하면 SageMaker AI에서 미세조정하고 호스팅할 수 있다. 작성 시점에 세부 절차 문서는 확인하지 못했으므로 SageMaker 콘솔과 AWS 샘플 저장소(`aws-samples/amazon-ai-samples`의 ergo 디렉터리)를 출발점으로 삼는다.

### 11.5 경로 D: 자체 호스팅

체크포인트와 최소 하드웨어

| 체크포인트 | 저장소 | 용량 | 최소 GPU |
|---|---|---|---|
| MXFP4 | `Amazon-FMR/Ergo` | 626GB | GB300 4장, 또는 Vera Rubin·B300·B200·GB200 8장, 또는 DGX Station 2대 |
| MXFP8 | `Amazon-FMR/Ergo-mxfp8` | 1.17TB | GB300·B300·GB200·B200 8장 |
| BF16 | `Amazon-FMR/Ergo-bf16` | 2.22TB | GB300·B300·GB200·B200 16장 |

추측 디코딩용 드래프트 모델 `Amazon-FMR/Ergo-dspark`(6.48GB)가 따로 있다. vLLM 레시피에는 H200 8장 단일 노드 프리셋도 있다.

가중치 내려받기

```bash
pip install -U huggingface_hub
hf download Amazon-FMR/Ergo --local-dir ./Ergo      # 게이트 없음. 디스크 626GB 이상 확보
```

vLLM

에르고는 아직 정식 태그 릴리스에 포함되지 않아 전용 이미지를 쓴다. 아래는 GB300 4장 기준 골격이고, 정확한 값은 vLLM 레시피 페이지의 프리셋을 그대로 복사하는 것이 안전하다.

```bash
docker run --gpus all --shm-size 32g -p 8000:8000 \
  -e VLLM_USE_RUST_FRONTEND=1 \
  vllm/vllm-openai:amazon-fmr-ergo \
  --model Amazon-FMR/Ergo \
  --tensor-parallel-size 4 \
  --max-model-len 1048576 \
  --enable-prefix-caching --async-scheduling --enable-expert-parallel \
  --enable-auto-tool-choice --tool-call-parser ergo --reasoning-parser ergo
```

- `ergo` 파서를 빼면 도구 호출이 원시 텍스트로 돌아온다.
- 최대 출력 131,072토큰 설정과 dspark 추측 디코딩(추측 토큰 8개) 옵션은 레시피를 따른다.
- 다중 노드에서는 `vllm-router`를 앞에 두고, 대화마다 `X-Session-ID` 헤더를 보내 프리픽스 캐시를 재사용한다.
- 클라이언트는 `base_url`을 `http://localhost:8000/v1`로, 모델 이름을 `Amazon-FMR/Ergo`로 바꾸면 된다.

SGLang

```bash
docker pull lmsysorg/sglang:ergo
python3 -m sglang.launch_server --model-path "Amazon-FMR/Ergo" --host 0.0.0.0 --port 30000
```

- 에르고 지원 빌드와 `xgrammar>=0.2.9`가 필요하다.
- GPU별 세부 플래그는 SGLang 쿡북의 Amazon Ergo 페이지를 따른다.
- AWS Trainium3(`trn3.48xlarge`)에서는 위 이미지 대신 sglang-neuron 플러그인으로 구동한다.

자체 호스팅 운영 주의

- 안전장치, 접근 통제, 로그, 런타임 데이터 보호를 모두 직접 구축해야 한다.
- 외부에 추론 서비스로 제공할 계획이면 7.2의 MaaS 조항을 먼저 검토한다.

### 11.6 첫날 자주 만나는 오류

| 증상 | 원인 | 해결 |
|---|---|---|
| 400, in-region 호출 미지원 메시지 | 기본 모델 ID 사용 | `global.` 또는 `us.` 프로파일 ID로 교체 |
| 400, reasoning_effort 관련 | `none` 지정 | `low` 이상으로 변경 |
| 빈 응답, `finish_reason: "length"` | 출력 한도 부족 | 한도 8,192 이상 |
| 403 AccessDeniedException | IAM 권한 누락 | 프로파일과 기반 모델 ARN에 권한 추가 |
| 403 UnrecognizedClientException | 키 누락 또는 만료 | `AWS_BEARER_TOKEN_BEDROCK` 재설정 |
| 429 ThrottlingException | 할당량 소진 | 출력 한도 축소, 재시도, 증설 요청 |
| Codex web_search 오류 | 서버 측 도구 미지원 | `web_search = "disabled"` |
| Codex AWS_REGION 요구 | 리전 미지정 | `base_url`과 같은 리전으로 설정 |
| Claude Code 프록시 인증 오류 | 토큰 불일치 | `ANTHROPIC_AUTH_TOKEN`과 `master_key` 일치 |

---

## 12. 도입 판단 가이드

### 12.1 에르고가 잘 맞는 경우

- 코딩 에이전트의 토큰 비용이 이미 부담인 팀. 하위 에이전트, 테스트 실행, 정적 분석처럼 양이 많고 검증 가능한 작업부터 옮기기 좋다.
- 에이전트 루프 속도가 생산성 병목인 팀.
- 중국 모델을 쓰고 있으나 고객사나 규제 때문에 원산지를 설명해야 하는 팀.
- 이미 AWS에 계정 체계와 거버넌스가 있는 조직.

### 12.2 신중해야 하는 경우

- 데이터 국내 처리 의무가 있는데 자체 호스팅 여력이 없는 조직.
- 이미지 입력이 필요한 워크플로.
- 한 번에 정확해야 하고 검증 루프를 두기 어려운 고난도 작업. 이 영역은 최신 폐쇄형 모델이 앞선다.
- 과학 계산, 연구형 ML 작업.
- 한국어 품질이 핵심인 서비스. 자체 평가 전에는 판단을 미룬다.

### 12.3 권장 검증 순서

1. Bedrock Global 프로파일로 자사 실제 과제 20~50개를 돌려 성공률, 과제당 시간, 과제당 비용을 잰다. 같은 과제를 현재 쓰는 모델과 비교한다.
2. 재시도와 검증 턴을 포함한 총비용으로 비교한다.
3. 한국어 지시와 한국어 주석이 섞인 코드베이스에서 품질을 따로 본다.
4. 데이터 분류에 따라 Bedrock으로 보낼 수 있는 작업과 없는 작업을 나눈다.
5. 외부 제공 서비스에 넣을 계획이면 라이선스 원문의 MaaS 정의를 법무와 함께 읽는다.

---

## 13. 첨부 초안 대비 정정 사항

첨부 초안의 큰 흐름과 수치 대부분은 공식 자료와 일치했다. 아래 항목은 공식 문서와 달라 이 문서에서 바로잡았다.

| 항목 | 첨부 초안 | 확인 결과 |
|---|---|---|
| Bedrock 모델 ID | `amazon.ergo-v1:0` | `amazon.ergo-1.0`. 그마저 직접 호출은 불가하고 `global.amazon.ergo-1.0` 또는 `us.amazon.ergo-1.0` 사용 |
| InvokeModel 본문 | `prompt`, `max_tokens`, `temperature` | `messages` 배열 형식. Converse나 OpenAI 호환 API 권장 |
| Claude Code 연동 | `ANTHROPIC_SUB_AGENT_MODEL="bedrock/amazon.ergo-v1:0"` 후 `claude-code` 실행 | 그런 변수는 공식 가이드에 없다. LiteLLM 프록시가 필요하고, 변수는 `CLAUDE_CODE_SUBAGENT_MODEL`, 실행 명령은 `claude` |
| "즉시 호환" | Claude Code, Kiro, Codex와 즉시 호환 | OpenCode와 Codex는 직접 연결, Claude Code는 프록시 경유 |
| 서울 리전 | 글로벌 경로를 경유할 수 있음 | 리전 내 추론 자체가 미지원. 서울은 Global 프로파일만 가능 |
| 자체 호스팅 하드웨어 | 다중 80GB GPU(H100, A100 등) | 공식 최소 사양은 GB300 4장 또는 B300·B200·GB200·Vera Rubin 8장. H200 8장 프리셋 존재. H100·A100은 목록에 없음 |
| SGLang 명령 | `--tp 8 --trust-remote-code` | 모델 카드 예시는 `--model-path`, `--host`, `--port`. 세부 플래그는 쿡북 기준 |
| 벤치마크 순위 | 글로벌 오픈웨이트 1위 또는 2위 | 문구는 맞지만, 공개 벤치마크 9개 중 8개에서 Kimi K3.1 Pro가 1위라는 맥락이 빠져 있었다. Terminal-Bench 4.0은 17점 차 |
| "50% 더 빠른 속도" | 14.3분 대 21.7분 | 소요 시간으로는 34% 단축. 속도 배율로 약 1.5배 |
| 제로 데이터 보관 | 어떠한 형태로도 저장되지 않음, 완벽히 보장 | ZDR과 ZOA는 맞다. 다만 자동 남용 탐지 대상이라는 단서가 있고, 처리 위치는 교차 리전이다 |
| 가격표 | 입력, 캐시, 출력 | 캐시 쓰기 $1.25와 US 프로파일 10% 가산 누락 |
| 누락된 제약 | | 텍스트 전용, 추론 끄기 불가, 출력 한도 8,192 이상 권장, Knowledge Bases 미지원, 자체 호스팅 시 IP 면책 없음 |
| MaaS 매출 기준 | 기업 총매출 | 계열사 합산 총매출 |

---

## 14. 출처

에르고 공식 자료

- AWS Bedrock 모델 카드, Amazon Ergo-1.0: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html
- AWS Bedrock, Ergo 코딩 도구 가이드: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-coding-tools.html
- AWS Bedrock, Ergo 라이선스 페이지: https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html
- Hugging Face 모델 카드: https://huggingface.co/Amazon-FMR/Ergo
- AWS What's New, AgentCore harness의 Ergo 지원: https://aws.amazon.com/about-aws/whats-new/2026/12/agentcore-harness-amazon-ergo/
- SGLang 쿡북, Amazon Ergo: https://docs.sglang.io/cookbook/autoregressive/Amazon/Ergo
- 아마존 발표문 (작성 시점 접속 실패로 직접 확인 못함): https://www.aboutamazon.com/amazon-ergo

에르고 보도와 분석

- GeekWire: https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/
- TechCrunch: https://techcrunch.com/2026/12/01/amazon-releases-its-first-open-weight-model-ergo-to-protect-enterprise-exhaust/
- CNBC: https://www.cnbc.com/2026/12/01/aws-ergo-open-weight-ai-model.html
- The Decoder (라이선스): https://the-decoder.com/amazon-pitches-open-weight-model-ergo-against-chinas-top-ai-but-restricts-resellers-above-20-million/
- Analytics India Magazine: https://analyticsindiamag.com/ai-news/anthropic-investor-amazon-unveils-ergo-a-11-trillion-parameter-open-weights-model
- TestingCatalog: https://www.testingcatalog.com/amazon-releases-ergo-open-weights-model-for-coding-agents/
- beri.net (교차 리전, 면책, 라이선스 조문): https://www.beri.net/article/amazon-ergo-open-weight-model-1-1t-moe-bedrock-pricing-license-20m-clause-cross-region-only-benchmarks-vs-kimi-k3-1-opus-5-5
- CellCog (벤치마크 해석): https://cellcog.ai/blog/amazon-ergo-open-weights/
- DEV Community, Ergo 사용법: https://dev.to/hassann/how-to-use-amazon-ergo-run-it-locally-and-call-the-api-gla
- VentureBeat: https://venturebeat.com/technology/amazon-debuts-open-weights-ai-model-ergo-running-at-up-to-2-200-tokens-per-second-on-its-trainium-chips
- 이데일리: https://edaily.co.kr/News/Read?mediaCodeNo=257&newsId=01207046645674584
- 이코노믹리뷰: https://www.econovill.com/news/articleView.html?idxno=759175
- 토큰포스트 (서울 리전 언급): https://www.tokenpost.kr/news/ai/447556
- 디지털투데이: https://www.digitaltoday.co.kr/news/articleView.html?idxno=719800

중국 오픈웨이트와 규제 맥락

- Kimi K3.1 Pro 사양·가격·라이선스: https://www.morphllm.com/kimi-k3-1 , https://teamorouter.com/blogs/kimi-k3-1-pro-open-weights , https://llm-stats.com/models/kimi-k3.1-pro
- GLM 5.3 라이선스 (The New Stack): https://thenewstack.io/zai-glm-weights-license/
- GLM 5.3 사양 (GIGAZINE): https://gigazine.net/gsc_news/en/20260829-glm-5-3-open/
- 중국 모델 사용 공개 의무 검토 보도: https://www.tokenpost.com/news/regulation/60345
- 미중경제안보검토위원회 권고: https://controlplane.news/article/uscc-annual-report-chinese-open-weight-models-chip-export-capacity-certification/
- 중국의 가중치 수출 통제 협의 보도: https://www.techtimes.com/articles/321270/20260722/china-weighs-locking-ai-model-weights-download-what-you-use-right-now.htm

폐쇄형 모델 가격

- Claude Opus 5.5 가격: https://thenewstack.io/claude-opus-5-5-release/ , https://platform.claude.com/docs/en/about-claude/pricing

한국 모델

- 솔라 오픈 2 (비즈워치): https://news.bizwatch.co.kr/article/mobile/2026/07/23/0002
- 솔라 오픈 2 (전자신문): https://www.etnews.com/20260723000385
- 솔라 프로 4 (이투데이): https://www.etoday.co.kr/news/view/2614482
- 솔라 프로 4 가격·벤치마크: https://hokai.io/kr/hub/models/solar-pro-4 , https://openrouter.ai/upstage/solar-pro4
- 솔라 미니 4 (ZDNet Korea): https://zdnet.co.kr/view/?no=20261001094733
- 솔라 미니 4.5, 라온-1 미니 동향: https://dev.to/aicheap/model-watch-2026-11-27-upstage-solar-45-lands-at-low-prices-ant-opens-ling-32-air-and-a-medical-6ed
- 크래프톤 라온 브랜드 출범 (이투데이): https://www.etoday.co.kr/news/view/2572031
- 라온-1 미니 정식 출시 (이투데이): https://www.etoday.co.kr/news/view/2652851
- 라온-1 미니 모델 카드: https://huggingface.co/KRAFTON/Raon-1-mini
- 라온 공식 사이트: https://raon-mini.krafton.ai/en

첨부 자료

- 사용자 제공 초안 「아마존 에르고(Amazon Ergo) AI 모델 통합 분석 및 도입 실전 가이드」. 5.3절 데모 표와 일부 이전 세대 모델 수치의 출처.
