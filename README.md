# vibe investing

> 인공지능을 도구로 활용한 바이브 투자(Vibe Investing) 큐레이션 · 전략 · 칼럼 · 논문 레포

AI는 엑셀과 같은 도구일 뿐입니다. 시장의 소음에서 신호를 가려내는 관점과 저만의 솔루션을 공개합니다.
인공지능, LLM은 만능이 아니며, 모델을 읽는 인간의 통찰력이 가장 중요하다고 믿습니다.
미국 나스닥·S&P500, 가상화폐, 명품 섹터, 크립토-주식 상관관계를 리서치하며 파괴적 혁신 산업에서 알파 수익을 추구하고 있습니다.

이 레포는 Dennis 저의 산만한 성격처럼 일본의 만물상 돈키호테와 같이 산만한 가운데서 보석이 있습니다.
README는 랜덤 주기로 업데이트됩니다. 지난 하이라이트는 [CHANGELOG](CHANGELOG.md)에 모아 둡니다.

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)
[![Made with](https://img.shields.io/badge/Made%20with-Claude%20%2B%20Python-blue)](https://github.com/gameworkerkim/vibe-investing/blob/main)
[![Tencent Cloud WorkBuddy Showcase](https://img.shields.io/badge/Tencent%20Cloud-WorkBuddy%20Builder%20Showcase-00A3FF)](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh)
[![Columns](https://img.shields.io/badge/Columns-437%2B-8A2BE2)](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Readme.MD)
[![Awesome Lists](https://img.shields.io/badge/Awesome--Lists%20%C3%97%206-orange)](#내가-만든-awesome-시리즈)
[![ORCID](https://img.shields.io/badge/ORCID-0009--0002--0962--2175-A6CE39?logo=orcid&logoColor=white)](https://orcid.org/0009-0002-0962-2175)
[![Ask DeepWiki](https://img.shields.io/badge/Ask-DeepWiki-1F6FEB)](https://deepwiki.com/gameworkerkim/vibe-investing)

**한국어** · [English](https://github.com/gameworkerkim/vibe-investing/blob/main/Readme%20en.MD)

---

## Tencent Cloud WorkBuddy Builder Showcase 선정

텐센트 클라우드가 WorkBuddy 개발자 공동 구축 페이지를 열면서 처음 소개한 **5개 개발자 사례 중 하나로 이 레포의 WorkBuddy 가이드가 선정**되었습니다. 쇼케이스 페이지(중·영문)에는 GitHub 계정과 원문 링크가 실렸고, 텐센트 팀이 가이드를 바탕으로 만든 인터랙티브 데모가 함께 올라가 있습니다.

<p align="center"><a href="https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh"><img src="02.Investment%20Idea%20Column/AI-Quant/images/workbuddy-builder-showcase.webp" alt="Tencent Cloud WorkBuddy Builder Showcase — 港美股投研助手 @gameworkerkim" width="760"></a></p>

**[WorkBuddy + Futu MCP + Hy4 preview — 홍콩·미국 주식 투자 보조 에이전트 가이드](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md)** ([English](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_EN.md))
텐센트의 데스크톱 AI 에이전트 WorkBuddy에 Futu(富途) MCP 커넥터와 텐센트 Hunyuan Hy4 preview 모델을 연결해, 자연어 지시 한 줄로 홍콩·미국 관심종목 시세를 정리하고 표·리포트·CSV로 내보내는 투자 리서치 에이전트를 만드는 실전 가이드입니다.

→ 쇼케이스 보기: [中文](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=zh) · [English](https://www.tencentcloud.com/act/pro/workbuddy-builder-showcase?lang=en) · 함께 보면 좋은 문서: [텐센트 Hy3 Getting Started](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/Tencent_LLM/Tencent%20HY3%20Getting%20Started%20KR.md)

> 쇼케이스 데모의 시세는 모의 데이터입니다. 실제 계좌 연동과 주문은 각자의 OAuth 권한과 책임 아래에서만 하세요.

---

## 최근 업데이트 (2026-09 ~ 2026-12)

- **[Tencent Cloud WorkBuddy Builder Showcase 선정](#tencent-cloud-workbuddy-builder-showcase-선정)** — WorkBuddy 공식 개발자 쇼케이스 첫 5개 사례 (2026-12)
- **[칼럼 437편으로 확대](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Readme.MD)** — 9월 이후 칼럼 약 210편 추가. 인덱스를 사이트 카탈로그에서 자동 생성하도록 바꿨습니다. 웹에서 읽기: [vibequant.cc/columns](https://vibequant.cc/columns/)
- **[반도체 퀀트 프롬프트 V2](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/SEMICONDUCTOR-QUANT-PROMPTS-V2-2026-11/README.md)** — GPU·CPU·메모리·스토리지 4개 서브섹터 스코어링·국면 판정·워크포워드 백테스트, Claude 스킬·Custom GPT 확장 (2026-11)
- **[Anthropic(ANT) 상장일 퀀트 마스터 문서](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI%20Bouble/Anthropic-IPO-Quant-20261119.md)** · **[11월 나스닥·AI 반도체 급락 퀀트 리포트](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI%20Bouble/2026-11-06-US-Bigtech-AI-Semis-Quant-Report.md)** · **[젠슨 황 이후의 엔비디아](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI%20Bouble/Nvidia-After-Jensen-Huang.md)** — 11월 AI 버블 논쟁 3부작
- **[AntiFox Red Team 운영 가이드](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/AntiFox/AntiFox-Guide.md)** — AI 멀티에이전트 자율 모의침투 플랫폼 운용 가이드 v1.0-rc, PDF·EPUB 전자책 포함 (2026-11)
- **[SupplyChainTracker](https://github.com/gameworkerkim/vibe-investing/tree/main/SupplyChainTracker)** — 한국 공급사의 미국 연방정부 조달시장 진출을 돕는 조달 데이터 수집·매칭 플랫폼 (개발 중, 2026-11)
- **[OpenRDHx](https://github.com/gameworkerkim/vibe-investing/tree/main/02.Investment%20Idea%20Column/AI-IDC/OpenRDHx)** — 레거시 공랭 IDC·채굴장을 랙당 40–50kW AI 고전력 실로 전환하는 공개 설계 플랫폼 (CC BY 4.0 / CERN-OHL-W, 2026-11)
- **[TechDoc 인덱스 갱신](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README.md)** — 보안·레드팀, 온톨로지, 텐센트 생태계 섹션 신설, 문서 21건 추가

→ 6~9월 하이라이트(TokenForge, Toss × AMQS, ARDS-X, LAON VaultGuard, CASSANDRA AI, Hy3, LLM Wiki 등)는 **[CHANGELOG](CHANGELOG.md)**에 있습니다.

---

## 대표 프로젝트

| 프로젝트 | 무엇을 하나 | 바로가기 |
| --- | --- | --- |
| **Toss × AMQS 대시보드** | 토스증권 Open API로 국내 주식·ETF에 AMQS 모멘텀 룰을 적용해 매수/보유/매도 판정. 키 없으면 MOCK 모드, 국내 3년 백테스트 공개 | [Toss/](https://github.com/gameworkerkim/vibe-investing/tree/main/Toss) · [Next.js판](https://github.com/gameworkerkim/vibe-investing/tree/main/toss-dashboard) |
| **ARDS-X 레짐 분류기** | 지금 하락이 조정·과매도·구조적 하락·침체 중 무엇인지 FRED+yfinance 실데이터로 분류하는 2-축 레짐 맵 (API 키 불필요) | [소스·대시보드](https://github.com/gameworkerkim/vibe-investing/tree/main/01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ) |
| **CASSANDRA AI / DART Monitor** | DART 공시를 다중 LLM으로 분석해 CB 리픽싱·무자본 M&A 등 코스닥 이상 징후를 관계망으로 추적 | [앱](https://dart-monitor-pi.vercel.app/) · [소스](https://github.com/gameworkerkim/vibe-investing/tree/main/CASSANDRA%20AI) |
| **LAON VaultGuard** | 멀티 LLM 교차검증으로 Git 레포의 클라우드 키 노출을 사전 탐지. npm·VS Code 확장·Ollama 오프라인 | [소스](https://github.com/gameworkerkim/vibe-investing/tree/main/LAON_VaultGuard) · [npm](https://www.npmjs.com/package/laon-vaultguard) |
| **VibeQuant** | GS Quant API 스타일(`vi_quant`)을 빌린 오픈소스 퀀트 엔진 + 멀티-LLM 위원회 검증 워크플로 (Pre-Alpha) | [소스](https://github.com/gameworkerkim/vibe-investing/tree/main/VibeQuant) · [vibequant.cc](https://vibequant.cc/) |
| **TokenForge Lab** | 한국어 코딩 프롬프트를 caveman-ultra 영어로 바꿔 Claude·ChatGPT 토큰 절감량을 예측 | [Lab](https://vibequant.cc/lab/) · [소스](https://github.com/gameworkerkim/vibe-investing/blob/main/TokenForge/readme.md) |
| **AI Investor (증권당)** | 투자 대가 페르소나(버핏·달리오·우드)로 종목을 해설하는 LLM 텔레그램 봇 + 미니앱. 한·영·일·중 4개 언어, Azure Functions | [소스](https://github.com/gameworkerkim/vibe-investing/tree/main/AIInvestor) |

---

## 가장 반응이 좋았던 투자 칼럼 3선 (LinkedIn 90일 실측)

> *"차트 뒤에는 언제나 사람의 서사가 있다. 그 서사를 읽어야 자본의 논리가 보인다."*

이 레포의 칼럼은 거시 흐름·산업 변화·시장 구조를 실증 데이터로 분석합니다. 그중 LinkedIn 90일 애널리틱스에서 실제로 가장 많이 읽히고 공유된 3편을 골랐습니다.

- **[미래에셋, 왜 스페이스X 배정 주식을 취소당했나](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Elon%20Musk/SpaceX_MiraeAsset.md)** — *노출 77,766, 이 레포 90일 전체 노출의 8.3%를 단독으로 차지한 최고 성과작.* 스페이스X 나스닥 상장 첫날 +19.34%의 흥행 뒤에서, 유일한 국내 인수단 미래에셋증권은 배정 예정 물량 231만주를 단 한 주도 받지 못했다. 골드만삭스가 쥔 배정 전권, 한국 개인의 '단타' 낙인, 물량 폭증 속 수수료 경쟁 — 글로벌 IB 네트워크에서 한국 자본이 서 있는 냉정한 좌표를 해부한다.

- **[마약왕 박왕열의 스승 '김미영 팀장'은 왜 반드시 잡아야 하는가](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Voce%20Phishing/Kim-MiYoung.md)** — *노출 10,814, 참여율 0.28%. 전 국민이 아는 밈 + CTI 전문성의 결합.* "안녕하세요, 김미영 팀장입니다"라는 스팸 문자는 어떻게 검거까지 10년 걸린 국제 범죄 조직이 되었나. 사이버수사대 출신 전직 경찰이 사냥꾼에서 밀렵꾼으로 변신하는 과정과, 관할의 틈·시차를 무기로 쓴 범죄의 구조를 추적한다.

- **[추락하는 '사이버 렉카' 왕국](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Cyber%20wrecker/Cyber%20wrecker.md)** — *참여율 0.60%, 서사형 콘텐츠의 안정적 반응.* 탈덕수용소·구제역·카라큘라 — '사이버 렉카'들이 허위정보로 수억 원을 벌던 시대가 저물고 있다. 유튜버는 '언론'이 아니라는 제도적 사각지대와, 이제야 움직이기 시작한 입법의 현주소를, 개인 처벌이 아닌 '구조 차단'의 관점에서 짚는다.

→ 전체 칼럼 437편과 독자 페르소나별 추천은 **[칼럼 인덱스](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Readme.MD)** 참조.

---

## 이 레포가 향하는 곳 — 멀티-LLM 투자위원회

Vibe Investing의 다음 단계는 단일 LLM 의존에서 벗어나, **서로 다른 개성을 가진 여러 LLM을 하나의 퀀트 헤지펀드 투자위원회처럼 운용하고 교차검증하는 것**입니다.

[ARDS — Adaptive Recession-Defensive Strategy](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md) 연구에서, 동일한 프롬프트와 동일한 시장 데이터를 Claude · Gemini · ChatGPT · DeepSeek 4개 모델에 입력했을 때 다음이 관찰되었습니다.

- **거시 진단은 수렴** — 4개 모델 모두 경기 침체 경고 구간으로 합의 (Composite 표준편차 2.29%p, CV 3.7%)
- **실행은 분산** — "무엇을 얼마나 사야 하는가"의 비중 변동계수는 52%로, 진단 대비 약 14배 격차
- **각 모델이 고유한 PM 페르소나를 형성** — Claude(규율 기반 리스크 관리자), Gemini(현금 우선 매크로 리스크 오피서), ChatGPT(체계화·백테스트 중심 퀀트 전략가), DeepSeek(공격적 알파 헌터)

이 구조는 실제 멀티-매니저 헤지펀드의 투자위원회 의사결정과 유사합니다. 단일 초지능 모델이 아니라, **서로 다른 투자 철학을 가진 AI들의 committee**가 더 견고한 의사결정을 만든다는 가설을, 본 레포의 전략들로 단계적으로 실증·확장해 나갑니다. 기본 설계 철학과 5-Dimension 채점·4-Tier 유니버스·4-Phase 레짐 구조는 [ARDS readme](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md)를 참조하세요.

---

## Vibe Investing이란?

Vibe Coding이 자연어로 LLM에 코드를 짜게 하는 패러다임이라면, Vibe Investing은 자연어 지시에서 출발해 LLM이 도구를 호출하고 시장 데이터·뉴스·온체인 신호를 수집·분석한 뒤 검증 가능한 투자 의사결정을 산출하는 agentic 파이프라인입니다. 핵심은 자연어 전략 정의, 능동적 도구 호출, 멀티 에이전트 합의(Bull/Bear/Risk/PM), 그리고 사람이 검증 가능한 reasoning trail입니다.
인공지능이 신호와 소음 사이에서 신호를 찾고 인간의 인사이트를 찾아줄 수 있는 투자 방식을 의미합니다.

---

## 내가 만든 Awesome 시리즈

이 레포의 중심은 직접 큐레이션·집필한 6종의 Awesome 시리즈입니다. 단순 링크 나열이 아니라, 각 항목을 강점·약점·적합 사용자로 평가하고 공통 함정을 명시한 점이 다릅니다. 각 시리즈는 독립된 서브 페이지에서 전체 내용을 볼 수 있습니다.

| 시리즈 | 장르 | 한 줄 정리 | 전체 보기 |
| --- | --- | --- | --- |
| Awesome Claude Quant Scripts | 퀀트 전략 + 프롬프트 | 8대 퀀트 전략을 학계 원전 → Python 골격 → Claude 프롬프트 3레이어로 묶은 핵심 자산 | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD) |
| Awesome Vibe Invest — Stocks | 주식 도구 | NASDAQ/S&P500 AI 투자 도구 30+종 5축 평가 | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20vibe%20invest.MD) |
| Awesome Vibe Invest — Crypto | 크립토 도구 | 벤치마크(Alpha Arena) 중심 LLM 크립토 트레이딩 큐레이션 | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20vibe%20invest%20crypto.MD) |
| Awesome Vibe Trading Bot | 오픈소스 봇 | GitHub 오픈소스 코인 트레이딩 봇 분석 (AI 봇 확장판) | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20Vibe%20Trading%20Bot.MD) |
| Awesome AI Quant Prompt Repos | 프롬프트 레포 평가 | AI/LLM 기반 퀀트 프롬프트 GitHub 레포의 사용자 평가·신뢰성 분석 | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20AI%20Quant%20Prompt%20github%20repos%20evaluation%20kr.MD) |
| Awesome LLM Prompts for Finance & Quant | 프롬프트 라이브러리 실사 | prompts.chat 등 공개 프롬프트 라이브러리를 금융·퀀트·크립토 관점에서 실사하고 환각·아첨 편향·군집 리스크까지 해부 | [열기](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Awesome%20LLM%20Prompts.md) |

### 다른 Awesome 시리즈와의 차이

기존 "awesome-quant" 류 리스트가 대체로 라이브러리·레포의 평면적 나열에 머무는 반면, 본 시리즈는 다음 차별화를 가진다.
(1) 항목별 강점·약점·적합 사용자 평가, 
(2) 활성도·성숙도·학습곡선·한국 시장·라이선스 5축 채점, 
(3) 공통 함정 섹션, 
(4) 한국·아시아 시장 자원 별도 정리를 포함합니다. 

특히 Awesome Claude Quant Scripts는 "어떤 도구를 쓰는가"가 아니라 "어떤 전략을 어떤 이론적 기반 위에서 돌리는가"를 다루는, 이 레포에서 가장 차별적인 결과물입니다.

---

## 장르별 큐레이션

### 전략 (Trading Strategy)

`01.Trading Strategy/` 폴더에 모여 있습니다. 멀티-LLM 교차검증 전략(ARDS, AMQS, AMQS-M7), **하락 판단 레짐 분류기(ARDS-X)**, Claude 스크립트 모음(Awesome Claude Quant Scripts), **반도체 퀀트 프롬프트 V2**, 단일 섹터 전략(명품), 상관관계 전략(BTC-Nasdaq 커플링)으로 구성됩니다. AMQS 모멘텀 엔진은 별도 [Toss 대시보드](https://github.com/gameworkerkim/vibe-investing/tree/main/Toss)로 국내 주식에 이식되었습니다.

→ 인덱스: [01.Trading Strategy README](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Readme.MD) ([EN](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Readme%20EN.md))

### 칼럼 (Investment Idea Column)

**총 437편** — 투자 칼럼 307편과 외부 매체(전자신문·ZDNet Korea·게임톡·벤처스퀘어 등) 기고 130편. AI·LLM·빅테크, 한국·코리아 디스카운트, 매크로·지정학, 크립토·Web3, 퀀트·투자 전략, 반도체·스토리지, 산업·소비 등 17개 분류로 나뉩니다. 시장 구조 분석은 특정 주체를 지목하지 않는 통계적 논평 원칙을 따릅니다.

→ 인덱스: [02.Investment Idea Column README](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Readme.MD) (최근 30편 + 분류별 전체 목록) · 외부 기고 원문: [03. Media-Column](https://github.com/gameworkerkim/vibe-investing/tree/main/03.%20Media-Column) · 웹: [vibequant.cc/columns](https://vibequant.cc/columns/)

### 논문 (SSRN Papers)

SSRN에 게재한 작업 논문 5편. 대표 논문은 빗썸-바이낸스 BTC 본위 김치 프리미엄(사토시 김프) 측정이며, 암호화폐 시장 미시구조와 다국어 LLM 평가를 다룹니다. event study·variance decomposition·DCC-GARCH·Spearman 순위 상관 등 표준 계량 기법을 사용했습니다.

→ 인덱스: [Paper 논문 README](https://github.com/gameworkerkim/vibe-investing/blob/main/Paper%20%EB%85%BC%EB%AC%B8/readme.md) · ORCID [0009-0002-0962-2175](https://orcid.org/0009-0002-0962-2175)

### 직접 개발 도구 (Tools)

| 도구 | 한 줄 정리 | 상태 |
| --- | --- | --- |
| [Toss × AMQS 대시보드](https://github.com/gameworkerkim/vibe-investing/tree/main/Toss) | 토스 Open API 국내 주식·ETF에 AMQS 룰 적용 → 매수/보유/매도 판정 (Node + MOCK 모드 + 국내 3년 백테스트) | 운영 |
| [toss-dashboard](https://github.com/gameworkerkim/vibe-investing/tree/main/toss-dashboard) | 위 대시보드의 Next.js 15 + Drizzle + Neon 버전 | 개발 중 |
| [ARDS-X 레짐 분류기](https://github.com/gameworkerkim/vibe-investing/tree/main/01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ) | 조정·과매도·하락·침체 자동 분류 + 2-축 레짐 맵 대시보드 (2,914일 백테스트) | 운영 |
| [CASSANDRA AI](https://github.com/gameworkerkim/vibe-investing/tree/main/CASSANDRA%20AI) | LLM 기반 DART 공시 분석 + 관계망 시각화 + 한계기업 이상 징후 탐지. 앱: [dart-monitor-pi.vercel.app](https://dart-monitor-pi.vercel.app/) | 운영 |
| [LAON VaultGuard](https://github.com/gameworkerkim/vibe-investing/tree/main/LAON_VaultGuard) | 멀티 LLM 교차검증 Git 시크릿 감시 — npm + VS Code + Docker + Ollama 오프라인 | 운영 |
| [VibeQuant](https://github.com/gameworkerkim/vibe-investing/tree/main/VibeQuant) | GS Quant 호환 오픈소스 퀀트 엔진 + vibequant.cc 사이트 | Pre-Alpha |
| [TokenForge](https://github.com/gameworkerkim/vibe-investing/blob/main/TokenForge/readme.md) | 코딩 프롬프트 토큰 최적화 Lab ([vibequant.cc/lab](https://vibequant.cc/lab/)) | 운영 |
| [AI Investor (증권당)](https://github.com/gameworkerkim/vibe-investing/tree/main/AIInvestor) | 투자 대가 페르소나 종목 해설 LLM 텔레그램 봇 + 미니앱 (Azure Functions, 테스트 211건) | 운영 |
| [SupplyChainTracker](https://github.com/gameworkerkim/vibe-investing/tree/main/SupplyChainTracker) | 미국 연방정부 조달(SAM.gov) 데이터 수집 + 한국 공급사 매칭 플랫폼 (Cloudflare Workers + D1) | 개발 중 |
| [MyETF Builder](https://github.com/gameworkerkim/vibe-investing/tree/main/MyETF%20Project) | GICS 11섹터에서 3–10종목 개인 ETF를 설계·시뮬레이션하는 플랫폼 기획 | 기획 |
| [Kiwoom REST API SDK](https://github.com/gameworkerkim/vibe-investing/tree/main/kiwoom_sdk) | 키움증권 REST API Python·Java·TypeScript SDK + AI 트레이딩 스킬 | 개발 중 |
| [Leaf](https://github.com/gameworkerkim/vibe-investing/tree/main/Leaf_OpenEBook) | Cloudflare 무료 티어 기반 워터마크 보호 모바일 화보집 뷰어 | 운영 |
| [Harness Quant v2](https://github.com/gameworkerkim/vibe-investing/blob/main/Harness%20quant%20v2%20readme%20.MD) | 6개 시나리오 매트릭스 LLM 트레이딩 플랫폼 (백테스트 + MCP + 멀티 에이전트 토론) | 개발 중 |
| [Earnings Momentum Agent](https://github.com/gameworkerkim/vibe-investing/blob/main/Harness%20quantv2/Earnings%20momentum%20agent%20readme%20.MD) | 저점 반등 + 어닝 서프라이즈 Top 30 추천 파이프라인 (24개월 백테스트 30일 hit rate 83.3%) | 연구 |
| [Nasdaq-BTC Coupling Bot](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Investment%20Strategy%20Based%20on%20Bitcoin%20and%20Nasdaq%20Coupling/) | BTC-QQQ 30일 rolling correlation + 6 regime 분류 + 신호 생성 | 연구 |

### 기술 문서 (TechDoc)

레포 운영·재현에 필요한 기술 문서 약 95편(번역본 포함 310여 편, 다수가 한·영·중·일 4개 언어). 서버리스·무료 티어, 클라우드 비용 절감, AI/LLM(토큰 최적화·RAG·로컬 배포), 오픈웨이트 모델, AI 에이전트, **보안·레드팀**, **온톨로지**, 시계열 예측 모델, AI 코딩 어시스턴트를 다룹니다.

→ [TechDoc 인덱스](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README.md) ([EN](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README_EN.md)) · [텐센트 생태계 — Hy3 · WorkBuddy](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README.md#텐센트-생태계--hy3--workbuddy) · [보안 · 레드팀](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README.md#보안--레드팀--탐지) · [LLM Wiki](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/README.md#llm-wiki)

---

## 디렉토리 구조

```
vibe-investing/
├── README.md                          ← 본 문서 (한국어)
├── Readme en.MD                       ← English README
├── CHANGELOG.md                       ← 지난 README 하이라이트 아카이브
├── llms.txt                           ← AI 에이전트용 레포 색인
│
├── 01.Trading Strategy/               ← 전략 인덱스 (ARDS·ARDS-X·AMQS·Awesome Claude Quant Scripts·반도체 퀀트 V2 등)
├── 02.Investment Idea Column/         ← 칼럼 437편 통합 인덱스 (scripts/build_column_index.py로 자동 생성)
├── 03. Media-Column/                  ← 외부 매체 기고 130편 아카이브
├── Paper 논문/                        ← SSRN 작업 논문 5편 + 인용 스크립트
├── TechDoc/                           ← 기술 문서 (AI/LLM·보안·서버리스·텐센트 생태계 등)
│
├── Toss/ · toss-dashboard/            ← Toss × AMQS 대시보드 (Express / Next.js)
├── CASSANDRA AI/                      ← LLM 공시 분석 (앱 Git 소스는 별도 레포 cassandra-ai)
├── LAON_VaultGuard/                   ← 시크릿 감시 도구 (npm laon-vaultguard)
├── VibeQuant/                         ← 오픈소스 퀀트 엔진 + vibequant.cc 사이트 소스
├── TokenForge/                        ← 프롬프트 토큰 최적화 Lab
├── AIInvestor/                        ← 증권당 텔레그램 봇 + 미니앱 (Azure Functions)
├── SupplyChainTracker/                ← 한미 조달 플랫폼 (개발 중)
├── kiwoom_sdk/ · MyETF Project/ · Leaf_OpenEBook/
├── Harness quantv2/                   ← Earnings Momentum Agent
├── AfterMarketClose/ · mNAV(...) arbitrage/ ← 데이터 칼럼 + CSV
├── TradingLog/                        ← 트레이딩 로그
│
├── Awesome vibe invest.MD             ← 주식 도구 큐레이션
├── Awesome vibe invest crypto.MD      ← 크립토 도구 큐레이션
├── Awesome Vibe Trading Bot.MD        ← 오픈소스 봇 분석
└── Awesome AI Quant Prompt ... kr.MD  ← 프롬프트 레포 평가
```

---

## 어디서 시작할까

- **홍콩·미국 주식 리서치 에이전트를 만들어 보고 싶다면** → [WorkBuddy + Futu MCP 가이드](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/AI-Quant/WorkBuddy_KR.md) (텐센트 쇼케이스 선정작)
- **국내 주식을 바로 판정해 보고 싶다면** → [Toss × AMQS 대시보드](https://github.com/gameworkerkim/vibe-investing/tree/main/Toss) (`npm start` → MOCK 모드로 즉시 실행)
- **지금 하락이 조정인지 침체인지 알고 싶다면** → [ARDS-X 레짐 분류기](https://github.com/gameworkerkim/vibe-investing/tree/main/01.Trading%20Strategy/ARDS%20%E2%80%94%20Adaptive%20Recession-Defensive%20Strategy%20for%20AI_QQQ) (`python run.py`, API 키 불필요)
- **퀀트 전략을 직접 짜보고 싶다면** → [Awesome Claude Quant Scripts](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/Awesome%20claude%20quant%20scripts/Awesome%20claude%20quant%20scripts.MD)의 프롬프트 템플릿 복사
- **멀티-LLM 위원회 개념을 보고 싶다면** → [ARDS readme](https://github.com/gameworkerkim/vibe-investing/blob/main/01.Trading%20Strategy/ARDS%3A%20Adaptive%20Recession-Defensive%20Strategy/readme.md)
- **도구 큐레이션이 필요하다면** → 관심 시장에 맞춰 [Stocks](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20vibe%20invest.MD) 또는 [Crypto](https://github.com/gameworkerkim/vibe-investing/blob/main/Awesome%20vibe%20invest%20crypto.MD)
- **시장 통찰을 얻고 싶다면** → [칼럼 인덱스](https://github.com/gameworkerkim/vibe-investing/blob/main/02.Investment%20Idea%20Column/Readme.MD)의 최근 30편, 또는 [vibequant.cc/columns](https://vibequant.cc/columns/)
- **코스닥 시장의 이상 징후를 추적하고 싶다면** → [CASSANDRA AI](https://github.com/gameworkerkim/vibe-investing/tree/main/CASSANDRA%20AI) (`npm run dev` → 관계망 그래프 + 이상 징후 리포트)
- **레포에 실수로 키 올릴까 봐 걱정된다면** → [LAON VaultGuard](https://github.com/gameworkerkim/vibe-investing/tree/main/LAON_VaultGuard) (`npx laon-vaultguard scan .` 또는 VS Code 확장 설치)
- **본인 자금으로 자동매매 전이라면** → 각 문서의 "알려진 한계 / 공통 함정 / 위험 고지" 섹션을 반드시 먼저 읽으세요

---

## 기여하기

별 누르기, 누락된 좋은 레포 제보, 평가에 대한 반박, 영문 번역, 한국 시장 자원 추천, 본인 백테스트 결과 공유, 칼럼 주제 제안, 퀀트 전략 추가 모두 환영합니다. 이슈 또는 PR로 알려주세요. "이 평가는 틀렸다"는 반대 의견이 가장 가치 있습니다.

---

## Disclaimer

이 레포의 모든 콘텐츠는 연구·교육 목적입니다.

- 어떤 도구도 수익을 보장하지 않습니다. 백테스트 hit rate는 이상적 시나리오 기반이며 slippage·수수료·세금·지연으로 실제 수익률은 낮아집니다.
- LLM이 생성한 코드에는 사실 오류·구조적 편향·보안 취약점이 포함될 수 있습니다. 직접 검증할 능력이 없다면 다른 LLM으로 교차검증해 환각을 필터링하세요. 4-LLM ensemble도 ground truth가 아니며 사람의 최종 검토가 필요합니다.
- 미국 SEC/CFTC, 한국 금감원, EU MiCA 모두 AI 기반 자동 트레이딩에 규제 적용 가능 — 본인 자산 운용은 가능하나 타인 자금 운용은 라이선스가 필요합니다.
- 시장 구조 분석 칼럼은 특정 주체를 지목하지 않는 통계적·학술적 논평이며, 개별 사건의 법적 성격 규명은 관할 기관의 몫입니다.
- 하락 베팅·공매도·곱버스 ETF·레버리지·방어형 인버스 상품은 개인에게 치명적일 수 있으며, 장기 보유 시 100% 손실에 수렴할 수 있습니다. 관련 위험 고지를 반드시 참조하고 포트폴리오 비중을 엄격히 제한하세요.
- 투자 결과와 법적 리스크에 대한 책임은 사용자에게 있습니다.

---

## About

김호광 (Dennis Kim / HoKwang Kim) — Betalabs Inc. CEO · Microsoft Azure ex-MVP · Former CEO, CyworldZ. Web3·블록체인·AI 트레이딩·멀티 에이전트 AI 시스템 영역에서 활동합니다.

- Email: gameworker@gmail.com
- GitHub: [@gameworkerkim](https://github.com/gameworkerkim)
- ORCID: [0009-0002-0962-2175](https://orcid.org/0009-0002-0962-2175)

이 레포는 긴 시간 금융, 보안, 게임 시장에서 일하면서 얻은 인사이트로 2017년 블록체인 스타트업 창업부터 싸이월드의 몰락까지 얻은 인사이트를 바탕으로 만들어졌습니다.

---

## 라이선스

MIT License — 자유롭게 사용·수정·배포 가능하며 출처 표기만 부탁드립니다. 칼럼·논문 인용 시 "김호광 (Dennis Kim) / vibe-investing 레포" 또는 해당 SSRN DOI를 명기해 주세요.

> "이론 없는 코드는 도박이고, 코드 없는 이론은 철학이다. Claude는 그 간극을 압축하지만, 결코 검증을 대체하지 않는다."

> "강세장에서 방어는 세금이지만, 약세장에서 방어는 산소다. 그러나 이 실험의 진짜 교훈은 — 당신을 위해 숨 쉬어 줄 단일 AI는 없다는 것이다. 서로 다른 폐를 가진 네 개의 AI가 함께 숨 쉴 때, 당신은 가장 잘 숨 쉴 수 있다."
