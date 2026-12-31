# Vibe Investing

**퀀트의 관점에서 AI를 활용해 투자 가설을 세우고, 데이터와 코드로 그 가설이 어디서, 왜 틀리는지 검증합니다.**

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Tencent Cloud WorkBuddy Showcase](https://img.shields.io/badge/Tencent%20Cloud-WorkBuddy%20Builder%20Showcase-00A3FF)](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh)
[![Columns](https://img.shields.io/badge/Columns-437%2B-8A2BE2)](./02.Investment%20Idea%20Column/Readme.MD)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0002--0962--2175-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0009-0002-0962-2175)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-1F6FEB)](https://deepwiki.com/gameworkerkim/vibe-investing)

**한국어** · [English](./Readme%20en.MD) · [简体中文](./Readme%20cn.MD) · [日本語](./Readme%20ja.MD) · [VibeQuant](https://vibequant.cc/) · [투자 전략](./01.Trading%20Strategy/) · [논문](./Paper%20논문/) · [기술 문서](./TechDoc/) · [칼럼](./02.Investment%20Idea%20Column/Readme.MD) · [변경 기록](./CHANGELOG.md)

네 개의 AI 모델에 동일한 시장 데이터와 질문을 제시했습니다. 네 모델 모두 당시 시장을 경기 침체 경고 구간으로 진단했습니다. 그런데 무엇을 얼마나 매수해야 하는지 묻자 답이 갈렸습니다. 경기 진단 점수의 변동계수는 3.7%였지만, 투자 비중의 변동계수는 52%에 달했습니다.

시장을 바라보는 판단이 일치해도, 자본을 배분하는 방식은 약 14배의 상대적 편차를 보였습니다.

저는 이 차이에서 연구를 시작했습니다. [ARDS 실험](./01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md)에서 경기 진단 점수의 변동계수는 3.7%, 투자 비중의 변동계수는 52%였습니다.

저는 모델들이 같은 결론을 냈을 때도 각자 어떤 가정을 썼는지, 그 가정이 실제 투자 판단을 어떻게 바꾸는지 확인하고 있습니다. 이 저장소에는 그 과정에서 만든 **시장 분석 도구, 백테스트, LLM 비교 실험, 투자 칼럼**을 모았습니다.

## 어디서 시작할까요?

| 하고 싶은 일 | 첫 번째로 열어 볼 자료 |
| --- | --- |
| 설치 없이 Python으로 종목 분석하기 | [브라우저 실습실](https://play.vibequant.cc/) |
| 국내 주식과 ETF의 모멘텀 신호 살펴보기 | [Toss × AMQS](./Toss/) · API 키 없이 모의 데이터로 시작 |
| 시장 하락이 조정인지 침체인지 구분하기 | [ARDS-X 국면 분류기](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · FRED와 시세 데이터 활용 |
| 퀀트 전략을 논문부터 코드까지 따라가기 | [8개 전략의 원전·Python 예제·프롬프트](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD) |
| LLM 추천 결과를 직접 분석하기 | [한영 논문](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/) · [실험별 JSON](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) |
| 홍콩·미국 주식 리서치 에이전트 만들기 | [WorkBuddy + Futu MCP 가이드](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) · Tencent Cloud 쇼케이스 선정작 |

## 대표 연구

### 모델의 확신이 높을수록 더 잘 맞힐까?

[ARDS-X](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/)는 시장 하락을 조정, 단기 과매도, 구조적 하락, 침체로 구분합니다. 국면 판정의 신뢰도와 이후 20거래일의 시장 방향을 비교했습니다.

| 신뢰도 구간 | 관측 수 | 평균 예측 확률 | 실제 방향 적중률 |
| --- | ---: | ---: | ---: |
| 50–60% | 315 | 57.6% | 44.8% |
| 60–70% | 538 | 62.7% | 59.9% |
| 70–80% | 237 | 77.6% | 68.8% |
| 80–95% | 1,804 | 86.9% | 61.0% |

가장 자신 있게 판단한 구간에서 예측과 실제의 차이가 **25.9%p**까지 벌어졌습니다. 이 표는 방향 예측을 평가합니다. 매매 비용을 반영한 수익률은 별도로 검토해야 합니다.

[분류 규칙과 백테스트 결과 보기](./01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ/) · [투자 모델의 위험 관리](./Vibe%20Investing%20Risk%20Management.MD)

### AI가 추천하기 전에 어떤 선택지가 사라질까?

**[Algorithmic Destination Gatekeeping](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/)** · 김호광(HoKwang Kim) · 2026년 12월 프리프린트

"AI에 여행지를 물으면 왜 일본이 자주 나올까?"라는 의문에서 시작했습니다. 어떤 목적지가 후보에 오르고, 1순위가 되고, 그 후보가 빠지면 어디가 대신 선택되는지 추적했습니다. 여섯 모델에 출발 도시 4곳과 질문 언어 5개를 조합해 같은 조건을 반복해서 제시했습니다. 4차 실험의 호출 기록 3,748건에서 중복과 무효 응답을 정리해 3,500개 실험 셀을 분석했습니다.

- 4박 여행에서 일본이 1순위인 비율은 자유 추천 **55.5%**(197/355), 후보 8곳을 제시한 조건 **69.8%**(245/351)였습니다.
- 두 조건을 짝지어 비교하면 후보 목록이 있을 때 일본을 고른 쪽이 **76 대 27**(오즈비 2.44)로 많았고, 늘어난 몫은 전부 목록 밖 목적지를 골랐던 응답이 옮겨 온 것이었습니다.
- 일본을 후보에서 빼자 베트남이 **56.1%**(197/351)로 가장 많이 선택됐습니다.

측정 대상은 당시 모델이 보여 준 추천 결과입니다. 사용자의 실제 예약 행동이나 금융시장에서의 효과는 별도의 연구가 필요합니다. 인공지능의 잠재적 편향이 특정 문화, 산업, 경제 정책, 정치적 판단에 유무형으로 편향이 발생할 수 있다는 것을 확인하는 연구였습니다.

[한국어 PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_KO.pdf) · [English PDF](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Paper/Algorithmic-Destination-Gatekeeping_HoKwang-Kim_EN.pdf) · [실험 계획](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Plan/) · [원자료](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/Result/) · [분석 코드](./01.Trading%20Strategy/Research-on-LLM-Bias-Toward-Japan/analysis/)

### 투자 프롬프트를 코드로 옮기면 규칙이 그대로 작동할까?

[반도체 퀀트 V2](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/README.md)는 GPU·CPU·메모리·스토리지 기업의 점수 산정부터 투자 비중 결정까지를 Python으로 구현합니다. 시드를 고정한 합성 데이터로 미래 정보가 계산에 섞이는지, 데이터가 부족할 때 규칙이 어떻게 동작하는지 검사합니다. 이 실험으로 실제 시장의 초과수익을 판단할 수는 없습니다.

[백테스트 코드](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/backtest.py) · [단위 테스트](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/script/tests.py)

## 투자 리서치 에이전트 만들기

**Tencent Cloud WorkBuddy Builder Showcase 선정 사례** · [공식 데모](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en)

<p align="center"><a href="https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh"><img src="./02.Investment%20Idea%20Column/AI-Quant/images/workbuddy-builder-showcase.webp" alt="Tencent Cloud WorkBuddy Builder Showcase — 港美股投研助手 @gameworkerkim" width="760"></a></p>

WorkBuddy에 Futu MCP와 Hy4 preview를 연결해 홍콩·미국 관심 종목의 시세를 조회하고, 거래 시간대를 구분해 표와 CSV로 정리합니다. 텐센트가 소개한 첫 다섯 개발자 사례 중 하나입니다. 쇼케이스에서는 모의 시세를 사용합니다.

[한국어 가이드](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) · [English guide](./02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md) · [中文演示](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh) · 다음 문서: [Tencent Hy3 Getting Started](./TechDoc/Tencent_LLM/Tencent%20HY3%20Getting%20Started%20KR.md)

## 프로젝트 찾아보기

| 프로젝트 | 용도 |
| --- | --- |
| [CASSANDRA AI](./CASSANDRA%20AI/) · [DART Monitor](https://dart-monitor-pi.vercel.app/) | 코스닥 공시에서 전환사채 조건 변경과 기업 간 관계 추적 |
| [Nasdaq–BTC Coupling](./01.Trading%20Strategy/Investment%20Strategy%20Based%20on%20Bitcoin%20and%20Nasdaq%20Coupling/) | BTC와 QQQ의 30일 상관관계로 시장 국면 분석 |
| [VibeQuant](./VibeQuant/) | 여러 모델의 투자 판단을 비교하는 퀀트 엔진과 웹사이트 소스 · 초기 개발 단계 |
| [LAON VaultGuard](./LAON_VaultGuard/) | Git 저장소에서 API 키와 인증 정보 노출 탐지 |
| [TokenForge](./TokenForge/) | 코딩 프롬프트를 바꾸기 전후의 토큰 사용량 추정 |
| [Alice AI Agent](./Alice-AI-Agent/) | iMac 한 대에서 LLM 공급자별 Slack 봇 4개를 격리 운영 · 예산 하드캡 · 봇 간 위임 · 인바운드 0 |
| [AI Investor](./AIInvestor/) | 서로 다른 투자 관점으로 종목을 해설하는 다국어 텔레그램 봇 |
| [NURIWIKI](./NURIWIKI/) · [데모](https://nuriwiki.ai/demo/) | AI 초안을 사람이 A급 1건·B급 2건 출처로 검증하고 보상받는 사실 위키 · 기획서 v3.2, 레트로 디자인 샘플, 가상 데이터 데모 |

<details>
<summary>개발 중인 도구와 실험 프로젝트</summary>

- [Toss 대시보드](./toss-dashboard/) · Next.js 기반 국내외 시세 화면
- [Kiwoom SDK](./kiwoom_sdk/) · 키움증권 REST API용 Python·Java·TypeScript SDK
- [Harness Quant v2](./Harness%20quantv2/) · 실적 모멘텀과 저점 반등 조건을 조합한 종목 선별 실험
- [MyETF](./MyETF%20Project/) · 개인 포트폴리오 설계 및 시뮬레이션 기획
- [SupplyChainTracker](./SupplyChainTracker/) · 미국 연방 조달 공고와 한국 공급사 매칭
- [OpenRDHx](./02.Investment%20Idea%20Column/AI-IDC/OpenRDHx/) · 기존 데이터센터의 고밀도 AI 랙 냉각 설계
- [Leaf](./Leaf_OpenEBook/) · 워터마크를 지원하는 모바일 전자책 뷰어

</details>

## 칼럼과 기술 자료

- **투자와 산업** · [투자 칼럼 색인](./02.Investment%20Idea%20Column/Readme.MD) — 437편(투자 칼럼 307편 + 외부 매체 기고 130편), 17개 분류 · [외부 매체 기고 원문](./03.%20Media-Column/) · [웹에서 읽기](https://docs.vibequant.cc/)
- **시장 연구** · [SSRN 작업 논문 5편](./Paper%20논문/) — 대표 논문은 빗썸-바이낸스 BTC 본위 김치 프리미엄(사토시 김프) 측정
- **개발과 운영** · [TechDoc](./TechDoc/) · [Toss 인증 실패와 데이터 롤백](./TechDoc/Toss/Toss-OpenAPI-IP-Whitelist-Indie-Caution_KR.md) · [Anthropic Rattle의 형식 검증과 한계](https://tech.vibequant.cc/tech/anthropic-rattle/)
- **보안 연구** · [사이버 위협 인텔리전스 보고서](https://github.com/gameworkerkim/CYBER-THREAT-INTELLIGENCE-REPORT) · [다국어 웹 아카이브](https://cti.vibequant.cc/)

<details>
<summary>Awesome 시리즈 · 투자 도구와 프롬프트 비교</summary>

- [퀀트 전략과 Claude 스크립트](./01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/)
- [미국 주식 분석 도구](./Awesome%20vibe%20invest.MD)
- [가상자산 투자 도구](./Awesome%20vibe%20invest%20crypto.MD)
- [오픈소스 트레이딩 봇](./Awesome%20Vibe%20Trading%20Bot.MD)
- [AI 퀀트 프롬프트 저장소 평가](./Awesome%20AI%20Quant%20Prompt%20github%20repos%20evaluation%20kr.MD)
- [금융·퀀트 프롬프트 라이브러리](./01.Trading%20Strategy/Awesome%20LLM%20Prompts.md)

</details>

## 검증과 기여

같은 조건에서 다른 결과가 나왔다면 [이슈](https://github.com/gameworkerkim/vibe-investing/issues)에 알려 주세요. **사용한 커밋, 데이터 기간, 모델 버전, 기대한 값과 실제 값**을 함께 적어 주시면 비교하기 쉽습니다. API 키와 계좌 정보는 삭제해 주세요. 코드 수정과 번역은 [Pull Request](https://github.com/gameworkerkim/vibe-investing/pulls)로 받습니다.

## Disclaimer

이 저장소는 연구·교육 목적으로 공개합니다. 투자 권유나 수익 보장은 없습니다.

- 백테스트 수치는 거래 비용·체결 지연·세금을 뺀 이상적인 조건의 결과입니다. 표본 기간도 함께 확인해 주세요.
- LLM이 만든 코드와 판단에는 오류와 편향이 섞일 수 있습니다. 여러 모델의 의견이 일치해도 원자료와 계산을 직접 확인하는 과정이 필요합니다.
- 공매도·인버스·레버리지 상품은 장기 보유 시 손실이 원금에 수렴할 수 있습니다. 비중을 엄격히 제한하세요.
- 본인 자산 운용은 자유롭지만, 타인 자금 운용에는 각국 규제(미국 SEC·CFTC, 한국 금감원, EU MiCA)와 라이선스가 적용됩니다.
- 시장 구조 분석 칼럼은 특정 주체를 지목하지 않는 통계적 논평입니다. 투자 결과의 책임은 투자자 본인에게 있습니다.

## 저자와 인용

**김호광 · Dennis Kim / HoKwang Kim**  
Betalabs Inc. 대표 · 전 싸이월드제트 대표 · Microsoft Azure MVP (2015–2023)

라이선스는 [MIT](https://opensource.org/licenses/MIT)입니다. 별도 라이선스가 명시된 자료는 해당 조건을 따릅니다. 칼럼·코드는 "김호광 (Dennis Kim) / vibe-investing"으로, 논문은 제목·저자와 해당 SSRN DOI로 인용해 주세요. 재현 결과를 다룰 때는 사용한 커밋의 고정 링크를 남겨 주세요.

[저자 소개](https://vibequant.cc/about) · [ORCID](https://orcid.org/0009-0002-0962-2175) · [이메일](mailto:gameworker@gmail.com) · [AI 에이전트용 색인](./llms.txt) · [DeepWiki](https://deepwiki.com/gameworkerkim/vibe-investing)
