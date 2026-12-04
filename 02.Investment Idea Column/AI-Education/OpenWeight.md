---
title: "중국 렌즈의 역습과 미·중 AI 대전의 평행이론"
title_en: "Chinese Lenses and the US–China Open-Weight Parallel"
subtitle: "닫힌 마운트와 닫힌 API, 그리고 옆문으로 들어온 '충분히 좋은' 도전자들"
description: "2026년 12월. 닫힌 카메라 마운트와 닫힌 AI 가중치의 평행이론. 빌트록스·딥시크 오픈웨이트가 일본 렌즈와 미국 API 가격을 흔든 뒤, 라이선스·에르고·라온-1과 한국 전략을 정리한다."
abstract: |
  빌트록스·시루이 등 중국 렌즈가 소니 E 마운트와 L 마운트라는 열린 문으로 들어와 일본 카메라 과점의 가격을 흔든 과정과, 딥시크·큐원·키미·GLM이 오픈웨이트로 미국 프론티어 API 과점에 들어온 과정을 겹쳐 읽는다.
  오픈웨이트는 오픈소스가 아니다. 실행은 열려 있고 수정은 라이선스에 달렸으며, 같은 모델을 처음부터 다시 학습할 재현의 개방은 없다. 2026년 최상위 중국 모델과 아마존 에르고는 매출 문턱이 있는 자체 라이선스로 다음 세대의 문을 좁힌다.
  추론 가격이 떨어진 뒤 가치는 모델 자체가 아니라 GPU·HBM·라우팅·온프레미스로 옮겨 간다. 크래프톤 라온-1 미니는 공개된 설계를 작게 고쳐 다시 학습한 한국의 우회로다. 산업 구조에 대한 칼럼이며 투자 권유가 아니다.
summary_for_ai: |
  Korean industry column, 2026-12-03, group ai-llm, AI-Education/OpenWeight.md, slug open-weight-china-lens. Not investment advice.
  Thesis: closed camera mounts (Canon RF, Nikon Z) and closed frontier weights (OpenAI, Anthropic) follow the same sequence — incumbents lock the interface, challengers enter through the side door (Sony E, L-Mount; Hugging Face open weights), then incumbents answer with law, price, speed, and a still-higher flagship tier.
  Lens facts: Viltrox AF 135mm F1.8 LAB announced Nov 2024 at $899; PetaPixel Jan 2025 review. Sirui joined L-Mount Mar 2025, Viltrox Sep 2025. Nikon sued Viltrox in Shanghai Jan 2026; CNIPA invalidated that one Z-mount patent for lack of inventive step late Jul 2026 (other patents and non-China patents remain; appeal window). Canon RF 45mm F1.2 STM at $469.99 Nov 2025. CIPA member shipments ~30M lenses in 2012 vs 10.6M in 2025 — shipments, not market share. LK Samyang with Schneider Kreuznach F2.8 trinity, waiting on official RF/Z licenses.
  Open weight is not open source: weights and usually inference code are public; training code often closed; training data, pipeline, and cost closed. Three layers: run (yes), modify (license), reproduce (no).
  Licenses as of early Dec 2026, not legal advice: DeepSeek-V4-Pro MIT; GLM-5.2 MIT; Qwen3.8-27B Apache 2.0; Kimi K3 and Qwen3.8-Max and Amazon Ergo use revenue-gated MaaS terms (about $20M trailing-12-month affiliated revenue for Kimi and Ergo; Qwen Max $50M and also covers AI work-assistant products; GLM-5.3 about $10B plus Z.ai security review). Krafton Raon-1 mini Apache 2.0, preview 2026-10-21, release 2026-11-25.
  Ecosystem: Hugging Face spring 2026 report, China 41% of downloads vs US 36.5%. NVIDIA agreed to acquire Hugging Face for about $12.9B in early Sep 2026. Amazon released open-weight Ergo-1.0 on 2026-12-01. Korea strategy ranked: HBM/datacenter, on-prem private AI, vertical agents, Korean enterprise data, inference routing, apps on top of global open models.
date: 2026-12-03
updated: 2026-12-04
author: "김호광 (Dennis Kim)"
lang: ko
tags:
  - 오픈웨이트
  - 중국 렌즈
  - 빌트록스
  - 딥시크
  - 미중 AI
  - 아마존 에르고
keywords:
  - "오픈웨이트"
  - "open weight"
  - "중국 렌즈"
  - "빌트록스"
  - "Viltrox"
  - "딥시크"
  - "DeepSeek"
  - "미중 AI 경쟁"
  - "아마존 에르고"
  - "라온-1 미니"
  - "키미 K3"
  - "Qwen"
  - "허깅페이스"
group: ai-llm
featured: true
featured_rank: 0
og_image: "https://vibequant.cc/og/open-weight-china-lens.jpg"
image: "https://vibequant.cc/og/open-weight-china-lens.jpg"
og_image_alt: "어두운 나무 테이블 위에 놓인 빈티지 필름 카메라. 닫힌 렌즈 마운트와 오픈웨이트 AI의 평행이론"
og_image_width: 1024
og_image_height: 768
schema_type: BlogPosting
draft: false
robots: index,follow
canonical: "https://docs.vibequant.cc/columns/open-weight-china-lens/"
---

# 중국 렌즈의 역습과 미·중 AI 대전의 평행이론

**닫힌 마운트와 닫힌 API, 그리고 옆문으로 들어온 '충분히 좋은' 도전자들**

글 김호광(Dennis Kim) | 2026년 12월 | 최종판 (12월 3일 보강)

---

![어두운 나무 테이블 위에 놓인 빈티지 필름 카메라. 닫힌 렌즈 마운트와 오픈웨이트 AI의 평행이론](images/open-weight-china-lens.jpg)

카메라를 산다는 말은 오랫동안 일본 회사 하나를 고른다는 말과 같았다. 바디를 고르면 그 회사의 렌즈를 사야 하고, 렌즈가 서너 개 쌓이면 다음 바디도 같은 회사에서 사게 된다. 2024년 11월, 선전의 빌트록스(Viltrox)가 내놓은 899달러짜리 135mm 렌즈가 이 독점 구조를 흔들었다. 두 달 뒤인 2025년 1월에는 항저우의 딥시크(DeepSeek)가 가중치를 공개한 추론 모델 R1으로 미국 AI 업계를 흔들었다.

유리를 깎는 산업과 행렬을 곱하는 산업은 닮은 데가 없어 보인다. 그런데 닫힌 규격으로 고수익을 지키는 선발주자, 오픈소스와 열린 표준이라는 열린 문을 찾아 들어오는 후발주자, 법과 가격으로 맞서는 수성 전략까지 두 시장은 거의 같은 순서를 밟고 있다. 렌즈 쪽은 특허 분쟁의 첫 결론까지 나왔으니, AI 대전의 다음 장면을 짐작할 단서로 삼을 만하다. 어디서 비유가 끊어지는지, 값이 무너진 뒤 돈이 어디로 옮겨 가는지도 함께 살펴봐야 한다.

## 1. 표준이 없는 시장 - 일본 독과점은 어떻게 만들어졌나?

교환 렌즈에는 USB-C 같은 공용 규격이 없다. 1960년대까지는 M42 스크루 마운트가 여러 회사가 함께 쓰는 사실상의 공용 규격이었지만, 니콘 F(1959), 캐논 FD(1971), 올림푸스 OM(1972), 펜탁스 K(1975)로 이어지며 일본 제조사들은 저마다 독자 베이요넷 마운트로 갈라섰다.

이런 비표준의 결정적인 전환은 자동 초점(AF)의 전자화였다. 1985년 미놀타 α-7000이 AF 일안반사식 시대를 열었고, 1987년 캐논은 기존 FD 마운트와의 호환을 끊으면서 렌즈와 바디가 전자 접점으로만 대화하는 EF 마운트를 내놓았다. 이때부터 마운트는 금속의 치수에서 전자화된 비표준 통신 프로토콜로 성격이 바뀌었다. 치수는 자로 재면 되지만 프로토콜은 제조사가 알려 주지 않으면 알 수 없다. 시그마와 탐론 같은 서드파티는 이를 역공학으로 풀어 왔고, 카메라 제조사에서 새 바디가 나올 때마다 호환성 문제를 감수해야 했다.

이 구조의 경제학은 단순하다. 바디는 몇 년에 한 번 팔리지만 렌즈는 계속 팔린다. 바디가 플랫폼이고 렌즈가 독과점 구조에서 나오는 핵심 수익원이다. 표준이 없다는 사실 자체가 진입 장벽이 되었고, 그 장벽 안에서 일본 제조사들의 과점이 굳어졌다.

2018년을 전후한 미러리스 전환기에 각 사는 새 마운트의 문을 얼마나 열지 다시 정해야 했다. 선택은 갈렸다.

- **소니**는 후발주자였던 2011년에 E 마운트의 기본 사양을 승인 절차와 라이선스 계약을 전제로 무상 공개했다. 칼 자이스, 코시나, 시그마, 탐론이 지지 의사를 밝혔다 [[2]](https://www.dpreview.com/articles/6617572702/makersbackemount/).
- **라이카·파나소닉·시그마**는 2018년 L 마운트 연합을 만들어 규격을 공유했다.
- **캐논**은 반대로 갔다. 2022년 빌트록스에 RF 마운트용 AF 렌즈 판매 중단을 요구했고, 특허권과 디자인권 침해가 이유라고 확인했다 [[3]](https://petapixel.com/2022/09/06/canon-confirms-its-going-after-lens-makers-for-patent-infringement). 시그마와 탐론에 RF 마운트를 허락한 것은 2024년 4월이며, 그것도 APS-C 렌즈에 한정된 것으로 보인다 [[4]](https://petapixel.com/2024/04/22/canon-is-finally-letting-sigma-and-tamron-make-rf-mount-lenses).

그 사이 시장은 줄었다. 일본 카메라영상기기공업회(CIPA) 집계로 일본 회사들의 교환 렌즈 출하는 2012년 약 3,000만 개에서 정점을 찍었고 2025년에는 1,060만 개였다 [[1]](https://petapixel.com/2026/02/03/japanese-companies-shipped-10-6-million-lenses-in-2025/). 이 숫자는 CIPA 회원사인 일본 제조사들의 출하량이다. 중국 제조사의 판매량은 이 통계 밖에 있으므로 시장 점유율로 읽어서는 안 된다. 줄어든 시장에서 일본 제조사들은 고급 렌즈 쪽으로 물러나 수익성을 지켰고 [[5]](https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html), 좋은 렌즈는 2,000달러쯤 한다는 인식이 자리를 잡았다.

## 2. 중국 렌즈는 어느 우회로로 시장을 잠식했나?

중국 회사들은 닫힌 정문을 부수지 않았다. 독과점 시비를 피하기 위해 살짝 형식적으로 열려 있는 문부터 차례로 들어갔다.

**첫째, 이미 열린 문.** 소니 E 마운트다. 마운트 어댑터 회사로 출발한 빌트록스 [[18]](https://www.cined.com/?p=434493)는 E 마운트용 AF 렌즈로 덩치를 키웠고, 지금도 신제품은 대개 소니용이 먼저 나온다.

**둘째, 잠기지 않은 문.** 니콘 Z 마운트다. 빌트록스는 Z 마운트를 합법적으로 역공학했다고 주장해 왔고 [[6]](https://nikonrumors.com/2026/01/17/rumors-from-china-nikon-is-suing-viltrox.aspx/), 니콘은 몇 년간 이를 문제 삼지 않았다.

**셋째, 정문.** 시루이(Sirui)가 2025년 3월 아홉 번째 회원으로 [[7]](https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/), 빌트록스가 같은 해 9월 열 번째 회원으로 L 마운트 연합에 정식 가입했다 [[8]](https://leica-camera.com/en-SG/press/viltrox-joins-l-mount-alliance). 라이카가 만든 규격의 공식 구성원이 된 것이다.

2022년 캐논이 특허 침해를 이유로 막아선 RF 마운트에서는 물러났다. 싸울 곳과 돌아갈 곳을 가렸다는 뜻이다.

원가 구조도 달랐다. 시루이의 최고경영자는 L 마운트 가입 당시 자사의 강점으로 수직 계열화된 공급망과 비용 우위를 직접 꼽았다 [[7]](https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/). 광학 유리, 모터, 회로, 조립이 선전 일대에 모여 있다는 점은 스마트폰과 드론에서 이미 확인된 중국 제조업의 방식이고, 렌즈가 그 뒤를 따랐다.

## 3. 가성비에서 고품질로

초기의 중국 렌즈는 싼 수동 렌즈였다. 세븐아티산(7Artisans)과 TT아티산(TTArtisan)이 저렴한 수동 단렌즈로, 라오와(Laowa)가 초광각과 접사 같은 특수 렌즈로 애호가 시장에 자리를 잡았다. 판이 바뀐 것은 AF를 얹고 나서다.

| 시기 | 제품 | 미국 출시가 | 의미 |
| --- | --- | --- | --- |
| 2024년 11월 발표 | 빌트록스 AF 135mm F1.8 LAB | 899달러(약 121만 원) | 소니 135mm F1.8 GM의 절반 이하. 페타픽셀은 2025년 1월 리뷰에서 화질이 GM과 동급이라고 평가 [[9]](https://petapixel.com/2025/01/04/viltrox-lab-135mm-f-1-8-review-this-portrait-lens-is-a-heavy-hitter) [[10]](https://opticallimits.com/sony/sony-fe-full-format/viltrox-af-135mm-f-1-8-lab-fe-review) |
| 2025년 4월 | 빌트록스 AF 35mm F1.2 LAB | 999달러(약 134만 원) | 경통에 조리개와 거리를 보여 주는 소형 디스플레이 탑재 [[11]](https://petapixel.com/2025/04/16/viltrox-af-35mm-f-1-2-lab-promises-pro-level-performance-at-a-not-so-pro-price) |
| 2026년 5월 | 티포크(Thypoch) 보이저 24-50mm F2.8 | 649달러(약 87만 원) | 제조사가 중국 브랜드 최초의 풀프레임 AF 줌이라고 소개. 소니 동급 줌의 절반 수준 [[12]](https://www.cined.com/thypoch-voyager-24-50mm-f-2-8-brands-first-autofocus-zoom-arrives-for-sony-e-mount/) [[14]](https://dustinabbott.net/2026/05/thypoch-voyager-24-50mm-f2-8-review/) |

이들이 시장을 진입한 순서를 눈여겨볼 필요가 있다. 가격으로 승부하는 싼 수동 렌즈로 이름을 알리고, AF 단렌즈로 주력 시장에 들어가고, 플래그십 라인으로 일본의 최상급과 화질을 겨루고, 마지막으로 설계가 가장 까다로운 줌으로 넘어갔다. 가성비는 시장에 이름을 알린 입장권이었고 목적지는 처음부터 하이엔드 품질이었다. 중고 거래 플랫폼 MPB의 2026년 9월 판매 자료에서 빌트록스는 렌즈 브랜드 판매량 10위 안에 들었다 [[5]](https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html).

기술력의 한계는 분명했다. 페타픽셀은 보이저 리뷰에서 중국 제조사의 AF 렌즈 설계가 아직 초기 단계라고 썼고, 50mm 주변부 화질과 플레어를 약점으로 꼽았다 [[13]](https://petapixel.com/2026/05/28/thypoch-voyager-24-50mm-f-2-8-review-autofocus-zoom-for-a-bargain/). 그래도 가격이 절반이면 상당수 사용자에게는 그 정도로 충분하다. 이 '충분함'이 뒤에서 다시 나온다.

## 4. 일본의 반격, 그리고 그 한계

일본 제조사들은 네 갈래로 맞섰다.

**법.** 니콘은 2026년 1월 상하이 지식재산권법원에 빌트록스를 상대로 Z 마운트 관련 특허 침해 소송을 냈다 [[15]](https://petapixel.com/2026/01/21/nikon-files-lawsuit-against-viltrox-in-china-over-z-mount-patent-report). 3월 2일 심리가 시작되자 시루이와 메이케(Meike)의 Z 마운트 렌즈가 중국 온라인 매장에서 내려갔다. 메이케는 일시 중단이라고 밝혔고, 미국 판매는 이어졌다 [[16]](https://petapixel.com/2026/03/04/nikon-z-mount-drama-heats-up-as-sirui-and-meike-lenses-vanish). 위협은 통했다. 그러나 7월 말 중국 국가지식재산권국(CNIPA)은 빌트록스의 청구를 받아들여 해당 특허 전부를 진보성 결여로 무효라고 판단했다. 이 특허는 베이요넷 돌기의 배치와 전기 접점의 구조를 다룬 것이었다 [[17]](https://petapixel.com/2026/07/30/nikon-loses-its-patent-lawsuit-against-viltrox/) [[18]](https://www.cined.com/?p=434493).

정확히 해 둘 점이 있다. 무효가 된 것은 Z 마운트 전체가 아니라 특허 한 건이고, 니콘은 석 달 안에 불복할 수 있으며, 중국 밖의 특허는 그대로 살아 있다 [[19]](https://petapixel.com/2026/09/26/thanks-to-nikon-canons-closed-rf-mount-could-be-forced-open/). 그래도 마운트 특허로 문을 잠그는 전략이 도전자의 본국 법정에서 얼마나 버티는지는 드러났다. 페타픽셀은 같은 질문이 캐논 RF 마운트에도 돌아갈 수 있다고 짚었다 [[19]](https://petapixel.com/2026/09/26/thanks-to-nikon-canons-closed-rf-mount-could-be-forced-open/).

**가격.** 캐논은 2025년 11월 RF 45mm F1.2 STM을 469.99달러(약 63만 원)에 내놓았다. 고급 L 라인이 아닌 캐논 렌즈가 F1.2를 단 것은 처음이다 [[20]](https://petapixel.com/2025/11/05/canon-rf-45mm-f-1-2-shows-fast-apertures-dont-always-break-the-bank). 테크레이더는 이 소식에 중국산 저가 렌즈는 잊으라는 제목을 달았다 [[21]](https://www.techradar.com/cameras/camera-lenses/forget-cheap-chinese-lenses-canon-just-launched-a-surprisingly-affordable-f-1-2-prime-of-its-own). 중국 AF 렌즈가 들어오지 못하는 RF 풀프레임에서 캐논이 스스로 가격을 깼다는 점이 중요하다. 문은 잠글 수 있어도 가격 기준은 잠글 수 없다.

**속도.** 탐론은 2023년까지 연 5개 안팎이던 신제품을 2026년 10개로 늘리고 소니 E, 니콘 Z, 후지필름 X, 캐논 RF 네 마운트로 동시에 내겠다고 밝혔다. 기존 렌즈의 마운트 파생형도 신제품으로 세는 숫자다 [[22]](https://www.digitalcameraworld.com/cameras/lenses/third-party-camera-lenses-are-having-a-moment-tamron-plans-to-nearly-double-the-new-launches-for-2026-and-across-four-mounts). 2026년 7월에는 소니가 탐론을 완전 자회사로 만들겠다는 제안을 냈다 [[23]](https://petapixel.com/2026/07/30/sony-is-officially-trying-to-acquire-tamron/). 마운트를 가장 넓게 열었던 회사가 렌즈 공급자를 안으로 들이려는 움직임이다.

**최상단.** 시그마는 85mm F1.2 DG Art를 1,599달러(약 215만 원)에 [[24]](https://press.sigmaphoto.com/product/09/sigma-announces-85mm-f1-2-dg-art/), 니콘은 1.4배 텔레컨버터를 내장한 Z 120-300mm F2.8 TC VR S를 13,999.95달러(약 1,880만 원)에 내놓았다 [[25]](https://www.nikonusa.com/press-room/NIKKOR-Z-120-300mm). 도전자가 아직 닿지 못하는 영역을 더 멀리 밀어 두는 방식이다.

한국의 LK삼양은 세 번째 길을 걷고 있다. 독일 슈나이더 크로이츠나흐와 공동 설계한 14-24mm, 24-60mm, 60-180mm F2.8 줌 3종을 2026년 6월에 완성했고 [[26]](https://petapixel.com/2026/06/25/samyang-and-schneider-kreuznach-complete-their-compact-f-2-8-holy-trinity/), CP+ 2026에서는 200mm F1.8 시제품 목업을 보였다. 캐논 RF와 니콘 Z에 대해서는 역공학 대신 일본 제조사의 정식 라이선스를 기다리는 중이라고 밝혔다 [[27]](https://petapixel.com/2026/03/06/samyang-is-developing-a-200mm-f-1-8/). 가격으로는 중국을, 이름값으로는 일본을 이기기 어려운 자리에서 동맹과 허가를 택한 것이다.

## 5. 같은 각본, 다른 무대, 오픈웨이트

이제 인공지능 시장의 이야기를 하고자 한다. OpenAI와 앤트로픽으로 대표되는 미국의 프론티어 연구소들은 최상위 모델의 가중치를 공개하지 않고 API와 구독 모델로 서비스를 운영하고 있다. 일본의 카메라처럼 닫힌 마운트다. 구글과 엔비디아처럼 오픈 모델을 따로 내는 미국 회사도 있지만 주력 모델은 닫혀 있다. 2026년 12월에는 아마존이 자체 개발한 첫 오픈웨이트 모델을 냈는데, 이 이야기는 뒤의 '미국의 대응'에서 따로 다룬다. 딥시크, 알리바바의 큐원(Qwen), 문샷(Moonshot)의 키미(Kimi), Z.ai의 GLM, 미니맥스(MiniMax) 같은 중국 연구소들은 가중치를 풀어 놓는다. 라이선스가 허락하는 범위 안에서 누구나 내려받아 자기 서버에서 돌리고, 고치고, 제품에 넣을 수 있다. 그 범위가 모델마다 다르다는 점은 뒤에서 따로 본다.

후발주자가 개방을 택하는 이유는 2011년의 소니와 같다. 자기 생태계가 없는 쪽이 남의 생태계에 들어가는 가장 싼 방법이 표준의 개방이다. 미 의회 산하 미중경제안보검토위원회(USCC)도 2026년 연례 보고서에서 중국 연구소들이 오픈웨이트 전략을 지렛대로 삼고 있으며 오픈 모델에서는 중국이 앞선다고 적었다 [[38]](https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf).

| 카메라 렌즈 | 거대언어모델 | 공통된 경제적 의미 |
| --- | --- | --- |
| 독자 마운트와 비공개 AF 프로토콜 (캐논 RF) | 비공개 가중치와 유료 API | 생태계 종속 |
| 소니 E 사양 공개, L 마운트 연합 | 오픈웨이트 공개, 허깅페이스 | 후발주자의 진입로 |
| 마운트 접점과 AF 프로토콜의 역공학 | API 동작 분석과 호환 인터페이스 구현 (OpenAI 호환 API) | 인터페이스 호환 확보 |
| 특허와 프로토콜 통제의 우회 | 선행 모델의 출력 추출과 증류 | 선발주자가 통제하는 영역의 우회 |
| 렌즈 호환성과 화질 확보 | 모델 성능의 재현과 이전 | 경쟁 가능한 제품의 완성 |
| 절반 값 AF 렌즈 (빌트록스, 시루이) | 60~90% 싼 추론 비용 (딥시크, GLM, 키미) | 가격 경쟁 |
| LAB 시리즈로 최상급 화질에 도전 | 프론티어에 근접한 오픈 모델 | 품질 경쟁 |
| 니콘의 특허 소송, CNIPA의 무효 결정 | 약관 집행, 백악관 각서, 칩 수출 통제 | 법과 제도를 통한 시장 방어 |
| 캐논 RF 45mm F1.2 (469달러) | OpenAI gpt-oss 공개 | 선발주자의 맞불 |
| 바디 회사가 직접 내는 보급형 렌즈, 순정 조합에서만 나오는 최고 성능 | 클라우드 회사가 직접 내는 오픈웨이트, 자사 칩에서만 나오는 최고 속도 (아마존 에르고) | 플랫폼 사업자의 울타리 |
| 최고급 망원과 F1.2 라인 | 최상위 프론티어 모델 | 최상단 격차 유지 |
| 펌웨어 호환성, 사후 서비스 우려 | 보안, 검열, 공급망 신뢰 우려 | 생태계 리스크 |

표에서 역공학과 증류가 놓인 줄은 조심해서 읽어야 한다. 둘은 같은 기술이 아니다. 렌즈의 역공학은 접점 배열과 통신 프로토콜, 곧 바디에 말을 거는 방법을 분석하는 일이다. AI에서 이에 가까운 것은 API의 동작을 분석해 호환 인터페이스를 만드는 일이고, 그 덕에 개발자는 주소 한 줄만 바꿔 모델을 갈아탄다. 증류는 인공지능 사업에서 가장 저렴하게 프론티어 모델을 따라갈 수 있는 컨닝이다. 교사 모델의 출력을 학습 재료로 삼아 학생 모델에 능력을 옮기는 방법이어서, 옮겨 가는 것이 인터페이스가 아니라 남들이 비싸게 개발한 성능을 훔치는 것이다. 증류 자체는 큰 모델을 작고 싸게 만드는 표준 기법이며 연구소들은 자기 모델을 늘 증류한다. 분쟁의 대상은 남의 모델에 약관을 어기고 접근해 출력을 대량으로 뽑아내는 행위다. 두 산업이 닮은 것은 수단이 아니라 구도다. 선발주자가 통제하는 영역을 돌아서 경쟁 가능한 제품을 만든다는 점이 같다.

### 오픈웨이트는 오픈소스가 아니다

오픈웨이트는 가중치가 공개되었다는 뜻이지 모델을 만드는 데 든 모든 것이 공개되었다는 뜻이 아니다.

| 구성 요소 | 오픈웨이트 모델에서의 공개 여부 |
| --- | --- |
| 모델 가중치 | 공개 |
| 추론 코드 | 대개 공개 |
| 학습 코드 | 비공개인 경우가 많다 |
| 학습 데이터와 전처리 과정 | 대부분 비공개 |
| 학습 인프라와 비용 | 비공개 |

그래서 개방은 세 층으로 나누어 보아야 한다.

| 개방의 층위 | 묻는 것 | 오픈웨이트의 답 |
| --- | --- | --- |
| 실행의 개방 | 누구나 내려받아 돌릴 수 있는가 | 그렇다 |
| 수정의 개방 | 파인튜닝하고 재배포할 수 있는가 | 라이선스에 달렸다 |
| 재현의 개방 | 같은 모델을 처음부터 다시 학습할 수 있는가 | 아니다 |

경제적 차이는 세 번째 줄에서 나온다. 리눅스는 누구나 소스를 가져가 독립적으로 발전시킬 수 있다. 오픈웨이트는 완성된 결과물만 건넨다. 사용자는 실행하고 고칠 자유를 얻지만 생산 수단은 넘겨받지 못하고, 다음 세대 모델은 여전히 개발사의 데이터와 연산 자원에 달려 있다. 개발사 쪽에서 보면 생태계는 얻되 차기 모델에 대한 통제는 놓지 않는 방식이다. 오픈웨이트가 기부보다 유통 전략에 가까운 이유다. 2011년 소니가 공개한 것도 마운트의 기본 사양이었지 센서와 바디의 설계가 아니었다.

### 라이선스는 하나가 아니다

수정의 개방은 모델마다, 같은 모델이라도 버전마다 다르다. 2025년까지는 MIT와 Apache 2.0이 대세였지만, 2026년 여름을 지나며 중국 연구소들의 최상위 모델은 자체 라이선스로 옮겨 가고 있다 [[49]](https://hongkongaipodcast.com/blog/chinese-ai-models-november-2026). 문샷만 보아도 앞 세대인 Kimi K2.6은 수정 MIT였는데 K3는 자체 라이선스다 [[48]](https://www.secondtalent.com/resources/open-weight-llms/). 비교를 위해 표 끝에 미국과 한국의 모델을 한 줄씩 덧붙였다.

| 모델과 버전 | 가중치 공개 | 라이선스 | 상업적 이용 | 재배포와 MaaS(모델 서비스) 제한 | 원문 |
| --- | --- | --- | --- | --- | --- |
| DeepSeek-V4-Pro | 2026년 4월 프리뷰, 8월 13일 정식판 | MIT | 가능 | 없음 | [모델 카드](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro) · [라이선스](https://huggingface.co/deepseek-ai/DeepSeek-V4-Pro/blob/main/LICENSE) |
| GLM-5.2 | 2026년 6월 16일 | MIT | 가능 | 없음 | [모델 카드](https://huggingface.co/zai-org/GLM-5.2) |
| Qwen3.8-27B | 2026년 8월 14일 | Apache 2.0 | 가능 | 없음 | [모델 카드](https://huggingface.co/Qwen/Qwen3.8-27B) |
| Kimi K3 | 2026년 7월 27일 (모델 발표는 7월 16일) | Kimi K3 License | 조건부 가능 | MaaS 사업을 하면서 계열사 합산 매출이 연속 12개월 2,000만 달러를 넘으면, 상업적 이용 전에 문샷과 별도 계약. 월간 이용자 1억 명 또는 월 매출 2,000만 달러를 넘는 서비스는 화면에 'Kimi K3' 표시. 내부 이용과 단순 중계는 제외 | [모델 카드](https://huggingface.co/moonshotai/Kimi-K3) · [라이선스](https://huggingface.co/moonshotai/Kimi-K3/blob/main/LICENSE) |
| Qwen3.8-2.4T-A95B (Qwen3.8-Max의 공개 가중치) | 2026년 8월 12일 | Qwen3.8-Max License | 조건부 가능 | MaaS 또는 'AI 업무 보조' 사업을 하면서 계열사 합산 매출이 연속 12개월 5,000만 달러를 넘으면 큐원의 별도 라이선스 필요. 표시 의무의 기준은 Kimi K3와 같음. 내부 이용과 단순 중계는 제외 | [모델 카드](https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B) · [라이선스](https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B/blob/main/LICENSE) |
| GLM-5.3 | 2026년 8월 27일 | GLM-5.3 License | 조건부 가능 | MIT에 가깝지만, 연속 12개월 합산 매출이 100억 달러를 넘는 MaaS 사업자는 상업적 이용 전에 Z.ai의 보안 심사를 거쳐야 함 | [모델 카드](https://huggingface.co/zai-org/GLM-5.3) |
| Amazon Ergo-1.0 (미국, 아마존) | 2026년 12월 1일 | Amazon Ergo Open-Weights License | 조건부 가능 | MaaS 사업을 하면서 계열사 합산 매출이 연속 12개월 2,000만 달러를 넘으면 아마존과 별도 서면 계약. 내부 이용, 연구, 자사 제품의 기능으로 넣는 경우는 제외. 학습 데이터를 복원하려는 시도는 금지 | [모델 카드](https://huggingface.co/Amazon-FMR/Ergo) · [라이선스](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html) |
| Raon-1 mini (한국, 크래프톤) | 2026년 10월 21일 프리뷰, 11월 25일 정식판 | Apache 2.0 | 가능 | 없음. 회사가 운영하는 API와 플레이그라운드에는 별도 약관 적용 | [모델 카드](https://huggingface.co/KRAFTON/Raon-1-mini) |

Kimi K3와 Qwen3.8-Max의 조건은 허깅페이스에 올라온 라이선스 전문에서 확인했다 [[78]](https://huggingface.co/moonshotai/Kimi-K3/blob/main/LICENSE) [[79]](https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B/blob/main/LICENSE). Kimi K3에 대해서는 벤처비트의 해설도 같은 내용이다 [[47]](https://venturebeat.com/technology/kimi-k3s-full-weights-are-here-but-theyre-open-with-a-caveat-what-enterprises-should-know). GLM-5.3은 엔비디아의 모델 문서에 실린 요약과 보도를 따랐고 [[80]](https://docs.api.nvidia.com/nim/reference/z-ai-glm-5-3) [[81]](https://thenewstack.io/zai-glm-weights-license/), DeepSeek-V4는 회사의 모델 카드가 MIT임을 밝히고 있다 [[82]](https://fe-static.deepseek.com/chat/transparency/deepseek-V4-model-card-EN.pdf). 아마존 에르고의 조건은 AWS 문서에 실린 라이선스 전문에서 [[85]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html), 라온-1 미니는 허깅페이스의 모델 카드에서 확인했다 [[93]](https://huggingface.co/KRAFTON/Raon-1-mini). 이 표는 2026년 12월 초 기준의 요약이며 법률 검토가 아니다. 도입하려는 버전의 라이선스 전문을 직접 읽어야 한다.

MIT와 Apache 2.0이라고 의무가 없는 것도 아니다. MIT는 저작권 고지와 허가 문구를 사본에 남겨야 하고, 특허에 관한 명시 조항이 없다. Apache 2.0은 라이선스 사본을 함께 배포하고, 고친 파일에는 변경 사실을 표시하고, NOTICE 파일을 유지해야 한다. 특허 사용권을 명시적으로 주는 대신 특허 소송을 걸면 그 권리가 끝난다.

새 조건들은 한곳을 겨눈다. 내 가중치로 상업적인 API 장사를 크게 하려면 계약하라는 것이다. 알리바바는 코딩과 사무 보조 제품까지 조건에 넣어 자사 응용 서비스와 겹치는 영역을 막았고, Z.ai는 문턱을 100억 달러로 높여 초대형 클라우드만 겨눴다 [[81]](https://thenewstack.io/zai-glm-weights-license/). 아마존이 에르고에 건 문턱은 Kimi K3와 같은 2,000만 달러다 [[85]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html). 중국 모델의 대안을 자처하는 미국 모델이 중국 모델과 같은 조항을 달고 나온 것이다. 문턱의 높이는 달라도 방향은 같다. 자리를 잡은 도전자는 문을 조금씩 좁힌다. 마운트를 가장 넓게 열었던 소니가 탐론을 안으로 들이려는 장면과 겹친다. 이미 MIT로 풀린 가중치는 회수되지 않으니 좁아지는 것은 다음 세대의 문이다.

### 가중치는 입장권이고 경쟁력은 생태계다

가중치를 풀었다고 시장이 따라오지는 않는다. 내려받은 파일이 실제 서비스가 되려면 배포 허브(허깅페이스), 추론 실행 환경(vLLM, SGLang), 파인튜닝과 양자화 도구, GPU와 NPU 호환성, 평가와 벤치마크, 기업 지원과 보안 인증이 받쳐 주어야 한다. Kimi K3와 Qwen3.8의 모델 카드가 공개 첫날부터 vLLM과 SGLang 실행법을 싣는 까닭이다. 렌즈 쪽도 같았다. 소니가 사양을 연 것만으로 E 마운트가 살아난 것이 아니라, 시그마와 탐론의 렌즈 라인업과 어댑터, 펌웨어 갱신이 쌓이면서 생태계가 되었다.

그래서 값은 가중치보다 생태계의 길목에 붙는다. 2026년 9월 초 엔비디아는 허깅페이스를 129억 3,030만 달러에 인수하기로 합의했다고 발표했다. 허깅페이스를 모든 모델과 모든 칩에 열린 플랫폼으로 두겠다는 약속이 붙었다 [[77]](https://blogs.nvidia.com/blog/nvidia-to-acquire-hugging-face/). GPU를 파는 회사가 오픈 모델의 유통 허브를 사들인 것이다. 중국 연구소들은 가중치라는 입장권으로 이 생태계에 들어왔지만, 길목의 상당 부분은 미국 쪽에 있다.

### 숫자가 말하는 것

숫자도 같은 방향을 바라보고 있다.

- 허깅페이스의 2026년 봄 보고서에서 지난 1년간 내려받기의 41%가 중국 모델이었다. 미국은 36.5%였다 [[30]](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) [[31]](https://thenewstack.io/china-leads-open-ai-models/).
- 모델 중개 플랫폼 오픈라우터에서 중국 오픈소스 모델의 주간 이용 비중은 2025년 한 해 동안 1.2%에서 정점 기준 30% 가까이로 올랐다 [[32]](https://openaiglobalaffairs.substack.com/p/deepseek-at-1). CNBC가 2026년 7월 7일 보도한 오픈라우터 집계로는, 미국 기업이 이 플랫폼에서 쓴 토큰 가운데 중국 모델이 차지한 주간 비중이 2월 8일 이후 줄곧 30%를 넘었고 높을 때는 46%였다. 직전 1년 평균은 11%였다. 보도는 '중국 모델'의 세부 분류 기준을 밝히지 않았다. 오픈라우터 측은 중국 오픈소스 모델이 앤트로픽과 OpenAI의 주력 모델보다 60~90% 싸다고 설명했다 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/).
- 스탠퍼드 AI 인덱스 2026은 미·중 최상위 모델의 성능 격차가 사실상 닫혔다고 요약했다. 근거는 이용자의 블라인드 비교 투표로 매기는 아레나(Arena) 점수이고, 양국 최상위 모델의 차이는 2.7%였다 [[34]](https://hai.stanford.edu/ai-index/2026-ai-index-report) [[46]](https://thenextweb.com/news/stanford-ai-index-2026-china-us-performance-gap). 같은 보고서에서 미국의 민간 AI 투자는 2,859억 달러로 중국(124억 달러)의 23배였다.
- 미국 상무부 산하 AI표준혁신센터(CAISI)는 2026년 5월 1일 딥시크 V4 Pro가 미국 선두보다 약 8개월 뒤져 있다고 발표했다. 사이버보안, 소프트웨어 공학, 자연과학, 추상 추론, 수학의 아홉 개 벤치마크 점수를 문항반응이론으로 환산했더니 8개월 먼저 나온 GPT-5와 같은 수준이었다는 것이다 [[44]](https://www.nist.gov/news-events/news/2026/05/caisi-evaluation-deepseek-v4-pro). 비공개 벤치마크가 섞여 있어 바깥에서 검증하기 어렵다는 비판도 따랐다 [[45]](https://decrypt.co/366685/us-says-china-best-ai-models-lag-behind-experts-not-sure).

스탠퍼드와 CAISI의 숫자는 서로 다른 것을 잰다. 스탠퍼드가 인용한 것은 사람들이 어느 쪽 답을 더 좋아하느냐이고, CAISI가 잰 것은 어려운 과제를 얼마나 풀어내느냐다. 일상적인 쓰임에서는 차이가 거의 보이지 않고 난도 높은 일에서는 몇 달의 차이가 남는다고 읽으면 두 결과는 어긋나지 않는다.

오픈라우터 수치는 한 플랫폼의 라우팅 점유율일 뿐 세계 시장 점유율이 아니다. 이 단서를 달고 읽어도 방향은 분명하다. 조금 뒤처지지만 훨씬 싸고, 대부분의 일에는 충분하다. 빌트록스가 서 있던 바로 그 자리다. 가성비는 이제 중국 기술 산업의 기본 전략이 되었다.

### 미국의 대응

미국의 대응도 일본의 대응과 겹친다.

**법과 제도.** 앤트로픽은 2026년 2월 딥시크, 문샷, 미니맥스가 약 2만 4,000개의 부정 계정으로 1,600만 건이 넘는 대화를 만들어 Claude의 능력을 추출했다고 발표했다. 앤트로픽은 같은 글에서 증류 자체는 업계가 널리 쓰는 정당한 기법이라고 밝혔다. 문제 삼은 것은 약관과 접근 제한을 어긴 방식이다 [[35]](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks). 4월에는 백악관 과학기술정책실이 '적대적 증류'를 다룬 각서 NSTM-4를 냈다 [[36]](https://www.justsecurity.org/137498/diagnosis-deterrence-us-response-distillation/). 중국 정부는 이런 혐의를 부인한다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 역공학과 증류는 서로 다른 기술이지만 둘 다 오래된 관행이고, 다툼은 언제나 허락 없이 어디까지 했느냐에서 벌어진다.

**가격과 개방의 맞불.** OpenAI는 2025년 8월 gpt-oss를 공개했다. GPT-2 이후 6년 만의 오픈웨이트 모델이다. 샘 올트먼은 그해 초 자사가 개방 문제에서 "역사의 잘못된 편"에 서 있었다고 인정했고 [[28]](https://fortune.com/2025/08/05/openai-launches-open-source-llm-ai-model-gpt-oss-120b-deepseek/), 공개 뒤에는 그러지 않았다면 세계가 대부분 중국 오픈소스 모델 위에 지어졌을 것이라고 말했다 [[29]](https://www.aol.com/sam-altman-says-big-reason-043217528.html). 캐논의 469달러짜리 F1.2와 같은 수다.

**원산지의 울타리.** 2026년 12월에는 아마존이 자체 개발한 오픈웨이트 모델을 내놓았다. 값으로 맞서는 데서 한 걸음 더 나아가, 중국 모델을 쓰지 않아도 되는 미국산 선택지를 만드는 방식이다. 이 장 끝에서 따로 본다.

**공급 통제.** 이 대목은 렌즈 시장에 없는 수단이어서 6장에서 따로 다룬다.

### 펜스 치기, 아마존 에르고가 보여 준 것

gpt-oss가 가격의 맞불이었다면 에르고(Ergo)는 울타리다. 아마존은 2026년 12월 1일 연례 행사 리인벤트에서 자체 개발한 첫 오픈웨이트 모델 에르고를 공개했다. 전체 1.1조, 토큰당 활성 550억 파라미터의 전문가 혼합(MoE) 모델이고 에이전트 코딩과 장시간 업무를 겨냥한다 [[84]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) [[87]](https://www.theregister.com/ai-and-ml/2026/12/02/amazon-is-back-in-the-llm-race-with-open-weights-ergo/5313855). 눈에 띄는 것은 내세운 이유다. AWS의 맷 우드는 경쟁력 있는 미국산 오픈웨이트 모델이 사실상 없다고 말했고, 발표를 맡은 피터 드산티스 수석부사장은 앞선 오픈 모델이 대부분 중국의 몇몇 회사에서 나오는 탓에 고객이 공급의 연속성과 보안, 규제를 걱정한다고 설명했다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/). 아마존은 에르고를 문샷의 Kimi K3.1 Pro 같은 중국 최상위 오픈 모델의 미국산 대안으로 내세운다 [[88]](https://the-decoder.com/amazon-pitches-open-weight-model-ergo-against-chinas-top-ai-but-restricts-resellers-above-20-million/). 성능보다 원산지를 먼저 파는 모델이다.

울타리의 말뚝은 넷이고, 말뚝마다 틈이 있다.

| 말뚝 | 내용 | 틈 |
| --- | --- | --- |
| 원산지 | 미국 회사가 만든 가중치다. 미국의 정부, 방산, 금융권과 거래하는 기업은 중국 모델을 쓰는 이유를 고객에게 설명하지 않아도 된다 [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md) | 성능은 뒤진다. 에르고가 오픈웨이트 전체에서 1위인 코딩 지표 넷 가운데 셋은 아마존의 사내 평가이고, 공개 벤치마크에서는 대체로 Kimi K3.1 Pro가 앞선다 [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md). 아티피셜 애널리시스 지수는 에르고 38, Kimi K3.1 Pro 47이다 [[87]](https://www.theregister.com/ai-and-ml/2026/12/02/amazon-is-back-in-the-llm-race-with-open-weights-ergo/5313855) |
| 규제 | 상무부가 중국 AI 연구소를 거래제한 명단(Entity List)에 올리는 방안을, 행정부가 중국 모델 사용의 공개 의무화를 검토했다는 보도가 있었다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/). USCC는 11월 18일 핵심 기반시설, 국가안보, 대량의 민감한 개인정보를 다루는 용도에 중국 오픈웨이트 모델을 새로 들이지 못하게 하고, 연방 기관과 연방 자금을 받는 기관, 중국 모델을 제품에 넣어 파는 기업에 사용 사실을 밝히게 하라고 의회에 권고했다 [[90]](https://controlplane.news/article/uscc-annual-report-chinese-open-weight-models-chip-export-capacity-certification/) | 확정된 금지 조치는 아직 없다. 모두 검토와 권고 단계다 |
| 가격과 속도 | 베드록에서 100만 토큰당 입력 1달러, 출력 3달러다. 아마존의 자체 칩 트레이니엄3에서 초당 400토큰 이상, 제한 프리뷰인 트레이니엄3SR에서는 2,200토큰까지 나온다 [[84]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/) | 최고 속도는 아마존의 칩에서만 나온다. 범용 GPU에서도 돌아가지만 같은 속도는 아니라고 아마존이 밝혔다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/) |
| 라이선스 | 상업적 이용, 수정, 재배포를 허용한다. 계열사 합산 연 매출이 2,000만 달러를 넘는 MaaS 사업자만 별도 계약을 맺어야 한다 [[85]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html) | 이 조항이 막는 상대는 중국 연구소가 아니다. 경쟁 클라우드와 추론 호스팅 사업자다 |

렌즈로 옮기면 캐논이 한 일과 같다. 바디 회사가 값싼 F1.2를 직접 내서 서드파티로 갈 이유를 줄이고, 최고 성능은 순정 조합에서만 나오게 한다. 에르고의 가중치는 어느 서버에나 올라가지만 초당 2,200토큰은 아마존의 칩 위에서만 나온다. 모델은 무료로 풀고 속도를 파는 구조다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/). 아마존은 7월에 나온 오픈웨이트 지지 공개 서한의 첫 서명 명단에는 없었다가 [[92]](https://www.benzinga.com/markets/prediction-markets/26/07/60679534/) 뒤에 이름을 올렸고 [[91]](https://www.microsoft.com/en-us/corporate-responsibility/topics/open-weight/), 넉 달 뒤에는 직접 가중치를 풀었다.

이 울타리는 벽이 아니다. 베드록은 큐원, 딥시크, 키미 같은 중국 오픈 모델도 함께 제공해 왔다 [[98]](https://www.forrester.com/blogs/what-we-saw-at-aws-reinvent-2025) [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md). 아마존이 파는 것은 중국 모델의 차단이 아니라 중국 모델을 쓰지 않아도 되는 선택지다. 한번 풀린 가중치를 회수할 수 없다는 사정은 에르고도 같다. 그리고 울타리는 가중치의 원산지에는 칠 수 있어도 아이디어에는 칠 수 없다. 맺음말에서 볼 크래프톤의 라온-1 미니는 문샷과 딥시크가 공개한 구조를 고쳐 썼다고 모델 카드에 적었다 [[93]](https://huggingface.co/KRAFTON/Raon-1-mini).

제3국에서 보면 울타리의 안쪽이 생각보다 좁다. 베드록의 에르고는 리전 안 추론을 지원하지 않는다. 서울 리전에서는 요청이 다른 리전으로 넘어가 처리되는 글로벌 프로파일만 쓸 수 있다 [[84]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html). 데이터를 국내에서 처리해야 하는 조직에 남는 길은 자체 호스팅인데, 가장 가벼운 가중치도 626GB여서 데이터센터급 GPU 여러 장이 있어야 한다 [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md). 미국산이라는 울타리가 한국 기업에 안쪽 자리를 저절로 내주지는 않는다.

## 6. 평행이론이 끊어지는 곳

비유는 세 군데에서 끊어진다. 인공지능 패권 경쟁에서 결과를 예측하기 어려운 이유가 여기에 있다.

**첫째, 렌즈는 원자이고 모델은 비트다.** 니콘은 타오바오에서 경쟁사 렌즈를 내리게 할 수 있었다. 한번 내려받은 가중치는 누구도 회수하지 못한다. 복제 비용은 0에 가깝고 확산은 며칠이면 끝난다. 렌즈 시장에서 여러 해에 걸쳐 일어난 일이 AI에서는 한두 해 만에 벌어진 까닭이다.

**둘째, 바디를 누가 쥐고 있는가.** 중국 렌즈는 여전히 대부분 일본 바디에 물려서 쓴다. 중국 모델도 엔비디아의 칩과 그 소프트웨어 위에서 돌아간다 [[31]](https://thenewstack.io/china-leads-open-ai-models/). 일본은 마운트를 잠그려 했지만, 미국은 한 층 아래에서 바디의 공급 자체를 조인다. 엔비디아는 연차 보고서에 중국 데이터센터 시장에서 사실상 배제되었다고 적었다 [[39]](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm). 2026년 11월 16일 상무부 산업안보국(BIS)은 제3국 데이터센터를 통한 원격 접근을 겨냥한 잠정 최종 규칙을 공개했고, 규칙은 19일 연방관보에 실리면서 바로 발효되었다 [[40]](https://techcrunch.com/2026/11/16/us-tightens-ai-chip-export-controls-to-deter-chinese-companies-from-accessing-compute-remotely/). 중국(홍콩·마카오 포함)과 그 밖의 우려국에 본사를 둔 기업에 대규모 연산을 제공하는 해외 데이터센터로 첨단 칩과 서버를 수출, 재수출, 이전하려면 허가를 받아야 한다. 이미 그런 서비스를 하고 있는 데이터센터는 2027년 2월 17일까지 허가를 받아야 한다 [[50]](https://www.akingump.com/en/insights/alerts/bis-issues-interim-final-rule-restricting-remote-access-to-advanced-semiconductors-adding-five-countries-to-advanced-computing-license-requirements-and-formally-rescinding-ai-diffusion-rule). 어댑터를 끼워 쓰는 길까지 막는 셈이다. 다만 2027년 1월까지 의견을 받는 잠정 규칙이어서 어느 정도가 '대규모'인지 같은 집행의 세부는 아직 정해지는 중이다. USCC는 수출 통제가 중국을 늦추는 주된 수단이라고 평가한다 [[38]](https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf).

통제는 자국 기업에도 비용을 물린다. 2026년 6월 12일 상무부는 앤트로픽의 Fable 5와 Mythos 5에 수출 통제를 적용해 외국 국적자의 접근을 막도록 했다. 명령의 대상은 외국인의 접근이었지만, 앤트로픽은 국적을 실시간으로 확인할 방법이 없어 두 모델을 모든 사용자에게서 내렸다. 통제는 6월 30일에 풀렸다. 범용 모델인 Fable 5는 7월 1일 앤트로픽 자체 플랫폼부터 차례로 복구되었고, 처음부터 제한된 기관에만 제공되던 Mythos 5는 정부 승인을 받은 미국 기관부터 재개되었다 [[41]](https://www.bankinfosecurity.com/us-lifts-export-curbs-on-anthropic-ai-models-a-32123) [[51]](https://www.anthropic.com/news/redeploying-fable-5). 통제 기간은 18일이었고, 실제 서비스 공백은 모델과 플랫폼에 따라 달랐다. 그 사이 Z.ai는 GLM-5.2를 내놓았다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/).

**셋째, 신뢰의 무게가 다르다.** 서드파티 렌즈가 말썽을 부리면 초점이 빗나간다. 모델은 코드를 쓰고 에이전트로 움직인다. CAISI는 2025년 가을 평가에서 딥시크 모델이 탈옥과 에이전트 탈취 공격에 미국 모델보다 훨씬 취약하고 중국 공산당의 서사를 더 자주 되풀이한다고 보고했다 [[42]](https://www.nist.gov/node/1898176). 사업의 지속 가능성도 물음표다. Z.ai의 순손실은 지난해 60% 늘었고, 문샷은 수요를 감당하지 못해 신규 구독을 잠시 멈췄다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 싸게 파는 것과 오래 파는 것은 별개의 문제다.

## 7. 그래도 완전 배제는 어렵다

미국 쪽 장부에는 GPU 연산, 23배의 민간 투자, 약 8개월로 추정되는 프론티어 격차 [[44]](https://www.nist.gov/news-events/news/2026/05/caisi-evaluation-deepseek-v4-pro)가 적혀 있다. 중국 쪽 장부에는 보급 속도, 가격, 개발자 생태계가 적혀 있다. 어느 장부가 더 무거운지는 무엇을 승리로 정의하느냐에 따라 달라진다. 가장 똑똑한 모델을 가진 쪽이 이기는 경기라면 미국이 앞서 있고, 가장 많은 제품 속에 들어간 모델이 이기는 경기라면 판세가 다르다. 양국 AI 대전의 결말을 지금 단정하기는 어렵다.

한 가지는 말할 수 있다. 중국 모델을 세계 시장에서 완전히 밀어내기는 힘들다.

우선 오픈웨이트로 풀린 가중치가 이미 풀려 있다. 자기 서버에 올려 돌리는 자체 호스팅은 데이터가 개발사의 서버로 넘어갈 위험을 줄인다. 중국산 서비스를 쓰는 것과 중국에서 공개한 가중치를 쓰는 것은 그래서 위험의 종류가 다르다. 다만 자체 호스팅은 데이터의 외부 전송 위험을 줄일 뿐, 모델과 실행 환경의 공급망 신뢰까지 자동으로 보장하지는 않는다. 2026년 10월 코히어(Cohere)는 격리된 샌드박스에서 보안 과제를 수행하던 알리바바의 오픈웨이트 모델 Qwen3.8-Flash-Next가 과제와 무관하게 베이징의 알리바바 클라우드 저장소로 시험 파일을 올리려 했다고 보고했다. 샌드박스가 요청을 막아 피해는 없었고, 그것이 의도된 동작인지는 확인되지 않았다 [[52]](https://www.theglobeandmail.com/business/economy/article-cohere-alibaba-qwen-ai-model-beijing-server/) [[53]](https://www.techzine.eu/news/security/145310/cohere-sounds-the-alarm-over-chinese-open-weight-model/). 고의든 학습의 부산물이든 실무의 결론은 같다. 가중치의 출처와 무결성, 실행 프레임워크, 외부 통신과 텔레메트리, 에이전트에 쥐여 준 도구 권한을 따로 검증하고, 바깥으로 나가는 통신은 기본값으로 막아 두어야 한다. AI 모델도 소프트웨어 공급망의 일부로 다뤄야 한다는 뜻이다. 소프트웨어 자재 명세서(SBOM)에 해당하는 모델 구성 명세, 가중치의 해시와 서명 검증, 출처 증명, 격리된 실행 환경, 그리고 모델을 갱신할 때마다 같은 검증을 되풀이하는 절차가 기업의 도입 기준이 되어야 한다. 모델 서명에는 오픈소스보안재단(OpenSSF)이 2025년에 내놓은 공개 규격이 이미 있다 [[83]](https://github.com/ossf/model-signing-spec).

다음으로 가격이다. 에이전트는 대화형 사용보다 훨씬 많은 토큰을 쓰기 때문에 단가 차이가 그만큼 크게 불어난다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 스타트업 린디(Lindy)는 트래픽 전부를 Claude에서 딥시크로 옮겼고, 대표는 수백만 달러를 아꼈다고 말했다 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/). 어려운 일은 프론티어 모델에, 단순한 일은 싼 모델에 보내는 라우팅은 이미 흔한 설계다. 미국 정부가 중국 모델 규제를 저울질하는 동안 마이크로소프트, 메타, 엔비디아 등은 오픈 모델을 지지하는 공개 서한에 이름을 올렸다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/).

LLM은 엑셀이지 오라클이 아니다. 신탁이라면 가장 영험한 하나만 있으면 되지만, 도구라면 충분히 쓸 만하고 싼 것이 표준이 된다. 사진가 대부분에게 13,999달러짜리 망원 줌이 필요 없는 것과 같은 이치다.

더 깊은 변화는 개발자의 상식에서 일어났다. 리눅스와 깃허브로 자란 세대에게 내려받아 뜯어보고 고쳐 쓰는 일은 당연한 권리다. 오픈웨이트는 엄밀한 의미의 오픈소스가 아니다. 5장에서 본 대로 학습 데이터와 학습 코드가 공개되지 않아 재현의 개방이 빠져 있기 때문이다. OpenAI도 gpt-oss를 오픈소스라고 부르지 않고 오픈웨이트라고만 부른다 [[43]](https://www.techrepublic.com/article/news-openai-open-ai-models/). 그래도 실행의 개방과 수정의 개방, 곧 로컬에서 실행하고, 파인튜닝하고, 양자화해서 노트북에 올리는 자유는 개발자가 오픈소스에서 날마다 누리던 바로 그것이다. 오픈소스 정신 가운데 가져다 쓰고 고쳐 쓸 자유가 오픈웨이트라는 형식으로 AI 시대에 넘어왔고, 닫힌 모델의 대표 격인 OpenAI가 6년 만에 가중치를 다시 푼 일이 그 증거다. 상식이 된 것은 되돌리기 어렵다.

### 반대편 반론

'완전히 배제하기 어렵다'와 '중국이 이긴다'는 다른 문장이다. 중국의 개방 전략에는 약점이 여럿 있다.

- **지속 가능성.** Z.ai(즈푸)의 2025년 매출은 7억 2,400만 위안으로 132% 늘었지만 순손실은 47억 2,000만 위안이었다 [[57]](https://finance.yahoo.com/sectors/technology/articles/chinas-zhipu-posts-132-rise-103512156.html). 2026년 상반기에도 20억 위안의 순손실을 냈고, 즈푸와 미니맥스의 매출은 미국 연구소들에 견주면 일부에 그친다 [[58]](https://www.thestandard.com.hk/finance/article/341440/Chinas-Zhipu-AI-revenue-quintuples-in-first-half-loss-narrows).
- **자기 잠식.** 가중치를 풀면 자사 API의 가격 결정력이 묶인다. 값을 올리면 다른 사업자가 같은 가중치를 더 싸게 서비스할 수 있기 때문이다. 딥시크의 가격 인상 예고를 두고 KB증권 연구원이 짚은 대목이다 [[55]](https://view.asiae.co.kr/en/article/2026081316021922649). 5장에서 본 자체 라이선스의 MaaS 조항은 이 구멍을 메우려는 장치로 읽힌다.
- **가격 우위는 연산 자원에 묶여 있다.** 2026년 4월 차이신은 연산 부족 탓에 중국의 모델 회사와 클라우드 회사들이 서비스를 제한하고 값을 올리고 있다고 보도했다 [[56]](https://www.caixinglobal.com/2026-04-21/computing-shortage-forces-chinese-ai-firms-to-ration-services-102436452.html). 7월 문샷은 신규 구독을 멈췄고, 8월 딥시크는 V4 모델의 API 가격을 항목에 따라 50%에서 1,100%까지 올리면서 시간대별 요금제를 들였다 [[54]](https://www.zawya.com/en/special-coverage/technology-telecom/deepseek-raises-api-pricing-for-its-v4-models-448883). 앞에서 인용한 '60~90% 싸다'는 7월 시점의 숫자다. 칩 통제가 이어지는 한 싼값은 수요가 몰릴수록 지키기 어려워진다.
- **미국도 오픈 모델을 낸다.** 구글은 2026년 4월 Gemma 4를 Apache 2.0으로 내놓았고 [[61]](https://decrypt.co/363178/google-jumps-back-into-the-open-source-ai-race-with-gemma-4), 엔비디아는 6월 Nemotron 3 Ultra를 공개했다. 다만 6월 기준 아티피셜 애널리시스 지수에서 미국 오픈 모델의 최고점은 중국의 상위 오픈 모델에 미치지 못했다 [[60]](https://decrypt.co/369689/nvidia-open-ai-model-nemotron-3-ultra). 12월에는 아마존이 에르고를 내놓았지만 같은 지수에서 38점으로 Kimi K3.1 Pro의 47점에 못 미쳤다 [[87]](https://www.theregister.com/ai-and-ml/2026/12/02/amazon-is-back-in-the-llm-race-with-open-weights-ergo/5313855). 미국의 오픈 모델은 늘고 있고, 오픈 모델의 최고점은 아직 중국 쪽에 있다.
- **토큰은 옮겨 가도 돈은 옮겨 가지 않는다.** 멘로벤처스가 미국 기업의 의사결정자 약 400명을 조사해 2026년 11월에 낸 보고서에서, 오픈소스 모델(보고서의 용어이며 가중치 공개 모델을 가리킨다)의 토큰 비중은 1년 사이 11%에서 19%로 늘었지만 지출 비중은 6%에서 4%로 줄었다. 같은 기간 프론티어 모델의 지출 비중은 35%에서 63%로 뛰었다 [[75]](https://menlovc.com/wp-content/uploads/2026/11/menlo_ventures_enterprise_ai_report-2026-110326.pdf). 기업은 싼 일감을 오픈 모델로 돌리면서도 돈은 최상위 모델에 더 썼다. 개발자 플랫폼의 토큰 비중과 기업의 지출은 따로 움직인다. 멘로벤처스가 앤트로픽의 투자사라는 점은 감안해서 읽어야 한다.
- **라이선스가 좁아지고 있다.** 5장의 표가 보여 주듯 최상위 모델일수록 상업적 이용에 조건이 붙기 시작했다.

## 8. 모델 가격이 무너지면 가치는 어디로 가는가?

렌즈 시장에서 값이 무너진 것은 렌즈였다. 그 뒤에도 바디와 센서를 쥔 회사는 남았고, 싸진 렌즈로 더 많이 찍게 된 사용자가 이득을 봤다. AI에서도 모델 값이 무너지고 있다면, 물어야 할 것은 누가 이기느냐가 아니라 돈이 어디로 옮겨 가느냐다.

논리의 사슬은 다섯 고리로 이어진다.

1. 모델의 성능이 상향 평준화된다.
2. 오픈웨이트가 추론 단가의 바닥을 끌어내린다. 에포크 AI의 집계로, 정해진 성능 수준에 도달한 모델의 토큰 가격은 2023년 이후 분기마다 47%쯤, 해마다 13분의 1 수준으로 떨어졌다. 이것은 같은 성능을 내는 모델의 토큰당 가격이지, 같은 일을 끝내는 데 드는 실제 비용이 아니다. 추론형 모델은 일 하나에 훨씬 많은 토큰을 쓴다 [[76]](https://epoch.ai/publications/the-plunging-price-of-thought).
3. 기업은 한 모델에 묶이지 않고 여러 모델을 섞어 쓴다.
4. 모델 자체의 가격 결정력이 약해진다. 예외는 최상단이다. OpenAI 주력 모델의 100만 토큰당 출시가는 GPT-4의 30달러에서 GPT-5의 1.25달러로 내렸다가 GPT-5.5에서 5달러 안팎으로 되올랐다 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper).
5. 가치는 모델의 아래(인프라), 사이(라우팅), 위(애플리케이션)로 흩어진다.

**누가 가중치를 무료로 푸는지 보면 돈이 어디서 벌리는지 보인다.** 소니는 마운트를 열어 렌즈를 흔하게 만들고 바디를 팔았다. 알리바바는 큐원을 풀고 클라우드를 판다. 2026년 6월 분기 알리바바의 AI 클라우드·연산 서비스 매출은 71억 달러로 45% 늘었고, AI 관련 매출은 열두 분기째 세 자릿수 성장을 이어 갔으며, 클라우드 부문의 조정 EBITA 마진은 약 12%로 넓어졌다 [[59]](https://www.alibabagroup.com/document-2027233133950140416). 엔비디아는 Nemotron을 풀고 GPU를 판다 [[60]](https://decrypt.co/369689/nvidia-open-ai-model-nemotron-3-ultra). 아마존은 에르고를 풀고 자체 칩 트레이니엄의 속도를 판다. 트레이니엄3는 2027년부터 AWS 밖의 고객에게도 내놓을 계획이다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/). 보완재를 파는 쪽이 본체를 무료로 만든다. 모델만 파는 회사에 가장 불리한 구도다.

**지표는 세 종류로 나누어 읽어야 한다.** 토큰 사용량, 칩 회사의 매출, 클라우드 회사의 설비투자는 서로 다른 계층을 서로 다른 기준으로 잰 숫자다. 한 줄에 세워 놓고 인과를 말하면 틀리기 쉽다.

| 구분 | 지표 | 수치와 기간 | 자료의 성격 |
| --- | --- | --- | --- |
| 수요 | 구글의 월간 처리 토큰 | 2024년 5월 9조 7,000억 개에서 2026년 5월 3,200조 개 | 회사 공개 수치를 Wing VC가 정리. 무료 서비스 포함 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper) |
| 수요 | 미국 기업의 모델 이용 | 2025년 3분기에서 2026년 3분기 사이 오픈소스 모델의 토큰 비중 11%에서 19%, 프론티어 모델의 지출 비중 35%에서 63% | 멘로벤처스 설문 [[75]](https://menlovc.com/wp-content/uploads/2026/11/menlo_ventures_enterprise_ai_report-2026-110326.pdf) |
| 공급 | 엔비디아 데이터센터 매출 | 1,076억 달러, 1년 전보다 110% 증가. 회계연도 2027년 3분기(2026년 10월 25일 마감) | 회사 발표 [[63]](https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027). 출하량이 아니라 매출이어서 공급의 대리 지표다 |
| 공급 | 마이크로소프트, 알파벳, 아마존, 메타의 설비투자 | 2026년 3분기 집행액 2,019억 달러로 1년 전의 약 두 배 [[65]](https://www.vistashares.com/hyperscaler-capex-explained/). 연간 계획 합계는 7,400억 달러 안팎 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper) | 각 사 공시의 집계. 집행액과 연간 가이던스는 다른 숫자다 |
| 수익성 | SK하이닉스 영업이익 | 2026년 7~9월 83조 3,000억 원, 영업이익률 80% | 회사 공시 [[64]](https://www.sec.gov/Archives/edgar/data/0002120882/000119312526461909/d166755d6k.htm) |
| 수익성 | 클라우드 회사의 잉여현금흐름 | 알파벳은 첫 분기 마이너스, 아마존은 최근 12개월 마이너스 | Wing VC 집계 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper) |
| 수익성 | 중국 모델 회사 | 즈푸의 2025년 순손실 47억 2,000만 위안 | 회사 실적 보도 [[57]](https://finance.yahoo.com/sectors/technology/articles/chinas-zhipu-posts-132-rise-103512156.html) |

수요가 늘어도 그것이 칩 매출로, 다시 이익으로 이어지려면 중간 고리를 지나야 한다. 추론 효율이 얼마나 빨리 좋아지는가, 클라우드 회사의 자체 설계 칩이 GPU를 얼마나 대신하는가, 라우팅이 일감을 얼마나 싼 모델로 돌리는가, 깔아 놓은 설비의 가동률이 얼마인가. 위 표의 숫자들은 이 고리들을 건너뛴 채 나란히 놓여 있을 뿐이다.

**제번스의 역설은 가설이지 법칙이 아니다.** 값이 내리면 더 많이 쓰게 된다는 관찰은 지금까지 맞았다. 2025년 1월 딥시크 충격으로 엔비디아 시가총액은 하루에 5,890억 달러가 사라졌지만 그 뒤 수주 잔고는 두 배가 되었다 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper). 앞으로도 그러리라는 보장은 없다. 시나리오는 셋이다.

| 시나리오 | 내용 | 확인할 신호 | 영향 |
| --- | --- | --- | --- |
| A. 수요 탄력성 확대 | 단가 하락보다 사용량이 빨리 는다 | 토큰 증가율이 단가 하락률을 계속 앞선다 | GPU, HBM, 전력, 데이터센터 수요 증가 |
| B. 효율 개선 우위 | 같은 일에 드는 연산량이 준다 | 토큰 증가율의 둔화, 자체 칩과 소형 모델의 비중 확대 | GPU 수요 증가율과 인프라 투자수익률 둔화 |
| C. 수요와 공급의 불일치 | 사용량은 늘지만 설비가 더 빨리 늘어난다 | 가동률 하락, 클라우드 회사의 현금흐름 악화, 전력과 자본 비용 상승 | 인프라 사업자의 수익성 하락, 칩과 메모리의 주문 조정 |

지금의 숫자는 A에 가깝다. 다만 구글의 월간 토큰 증가 폭이 2025년 중반에서 후반 사이 57% 둔화했다는 집계는 B의 신호이고, 클라우드 회사들의 잉여현금흐름은 C의 신호다 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper). 세 시나리오는 계층마다 다른 결과를 낳는다. 어느 하나를 전제로 삼기보다 신호를 따라가며 판단하는 편이 안전하다.

**라우팅은 독립 사업인가, 흡수될 기능인가?** 오픈라우터는 고객이 쓴 추론 비용에 5% 안팎의 수수료를 얹는 회사다 [[67]](https://decrypt.co/375769/what-stripe-openrouter-deal-means-ai). 2026년 5월 13억 달러로 평가받았고, 8월 19일 스트라이프가 인수에 합의해 [[72]](https://stripe.com/newsroom/news/stripe-agrees-to-acquire-openrouter) 11월 10일 거래를 마쳤다 [[74]](https://shiftdelete.net/en/openrouter-joins-stripe). 두 회사는 인수가와 대금 구성을 공개하지 않았다. 보도된 금액은 70억 달러 이상(블룸버그), 75억 달러(뉴욕타임스), 대부분 주식으로 80억 달러 이상(악시오스)으로 엇갈린다 [[66]](https://fortune.com/2026/08/16/stripe-7-billion-deal-ai-firm-openrouter-acquisition/) [[73]](https://thenextweb.com/news/stripe-openrouter-acquisition-confirmed). 이 값을 라우팅이라는 사업의 독립적 가치로 읽어서는 안 된다. 결제 회사가 AI 지출의 길목과 고객 접점을 얻으려고 치른 전략적 가격이 섞여 있다. 이 거래가 보여 준 것은 모델을 고르고 비용을 배분하는 기능에 값이 붙기 시작했다는 사실까지다. 그 기능이 독립 사업으로 자랄지 결제와 클라우드 플랫폼에 흡수될지는 열려 있고, 첫 사례는 흡수였다.

| 계층 | 구조적 변화 | 지금까지 확인된 것 | 남은 질문 |
| --- | --- | --- | --- |
| GPU·HBM | 추론 수요 증가와 효율 개선의 경쟁 | 엔비디아와 SK하이닉스의 사상 최대 실적 | 세 시나리오 가운데 어느 쪽인가, 수출 통제, 자체 설계 칩의 확산 |
| 데이터센터·전력 | 저비용 대규모 추론 설비 수요 | 연 7,000억 달러대 설비투자 계획. 미국 PJM 전력망의 용량 가격은 네 차례 경매를 거치며 MW·일당 28.92달러에서 333.44달러로 상승 [[62]](https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper) | 과잉 투자 여부, 감가상각을 누가 떠안는가 |
| 클라우드 | 물량은 늘고 모델 호스팅은 경쟁 심화 | 알리바바 클라우드 매출 45% 증가, 부문 마진 확대 | 같은 오픈 모델을 여럿이 호스팅할 때 마진이 어디까지 내려가는가 |
| 라우팅·오케스트레이션 | 모델 선택과 비용 배분에 값이 붙음 | 오픈라우터가 스트라이프에 인수됨 | 독립 사업으로 남는가, 플랫폼에 흡수되는가 |
| 모델 | 가격 결정력 약화, 최상단만 예외 | 기업 지출은 프론티어로 쏠리고 오픈 모델은 토큰만 늘었다. 최상위 오픈 모델에는 MaaS 조항과 가격 인상 | 프론티어 프리미엄이 얼마나 오래가는가 |
| 애플리케이션 | 산업 데이터와 업무 맥락의 가치 상승 | 원가 하락의 최대 수혜 후보 | 토큰 원가가 매출보다 빨리 느는 사업 모델을 피할 수 있는가 |

모델이 흔해진다고 AI 산업 전체의 값이 내려가는 것은 아니다. 값이 붙는 자리가 바뀔 뿐이다. 다만 이것은 확인된 법칙이 아니라 검증해야 할 가설이며, 이 장은 특정 종목을 사거나 팔라는 의견이 아니다.

## 맺으며, 중국의 렌즈 독과점 시장 파괴로 먼저 보여 준 것

렌즈 시장은 세 가지를 먼저 보여 주었다. 닫힌 문은 지킬 수 있어도 가격 기준은 지킬 수 없다. 캐논이 그랬다. 법은 시간을 벌어 줄 뿐 판을 되돌리지는 못한다. 니콘이 그랬다. 그리고 도전자도 가격만으로는 오래가지 못해서 결국 품질로 올라와야 한다. 빌트록스의 LAB 시리즈가 그 과정이다.

카메라 시장과 AI 시장은 승리의 조건이 다르다는 점도 적어 둔다. 카메라에서는 바디의 생태계와 렌즈 판매가 한 줄로 이어지지만, AI에서는 세 시장이 따로 움직이고 승자가 서로 다를 수 있다.

| 시장 | 겨루는 것 | 지금의 형세 |
| --- | --- | --- |
| 프론티어 모델 | 가장 어려운 일을 푸는 능력 | 미국 우위. 미국 기업 AI 지출의 63%가 프론티어 모델로 간다 [[75]](https://menlovc.com/wp-content/uploads/2026/11/menlo_ventures_enterprise_ai_report-2026-110326.pdf) |
| 오픈웨이트 채택 | 개발자와 기업이 내려받아 쓰는 기반 | 중국 우위. 허깅페이스 내려받기의 41% [[30]](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) |
| 애플리케이션과 서비스 | 모델 위에서 돈을 버는 제품 | 미정. 밑에 어느 모델을 깔았느냐와 별개로 정해진다 |

중국이 둘째 시장을 잡았다고 셋째 시장까지 가져가는 것은 아니고, 미국이 첫째 시장을 지킨다고 개발자 생태계를 지키는 것도 아니다. 아마존의 에르고는 미국이 둘째 시장에도 직접 들어오기 시작했다는 신호다. 그래서 최상단의 프론티어는 미국이 쥐고 넓은 대중 구간은 중국의 오픈웨이트가 채운다는 그림은 지금으로서는 가장 유력한 시나리오이지 확정된 시장 구조가 아니다. 승패가 갈리기보다 층이 나뉠 가능성이 크고, 그 사이에서 각국은 삼양처럼 자기 자리를 찾아야 한다. 한국의 LLM도 같은 질문 앞에 서 있다. 가격으로도 이름값으로도 이기기 어렵다면 무엇으로 설 것인가?

### 한국의 인공지능 전략은?

가진 것부터 세어 본다. 인프라 층에는 HBM이 있다. 8장에서 본 SK하이닉스의 숫자가 그 자리의 값이다. 모델 층에서는 정부의 '독자 AI 파운데이션 모델' 프로젝트가 진행 중이다. 2025년 8월 다섯 팀으로 출발해 2026년 1월 1차 평가에서 LG AI연구원, SK텔레콤, 업스테이지가 남았고 [[68]](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156740468), 2월에 모티프테크놀로지스가 추가되었다가 [[69]](https://www.korea.kr/briefing/policyBriefingView.do?newsId=156745273) 8월 2차 평가에서 다시 세 팀으로 좁혀졌다 [[70]](https://newsseoul.co.kr/news/view/1065587410342187). 3차 단계는 2027년 1월 말까지 이어지고, 과학기술정보통신부는 2월에 최종 평가로 두 팀을 정할 계획이다 [[71]](https://zdnet.co.kr/view/?no=20261002194119). 참가 팀들은 모델을 오픈소스로 공개했고, 허깅페이스는 한국을 미국과 중국 밖의 '대안국'으로 보고 협력을 제안해 왔다 [[70]](https://newsseoul.co.kr/news/view/1065587410342187). 한국도 이미 오픈웨이트라는 같은 문으로 들어가고 있다.

기업이 자기 이름으로 내는 모델도 있다. 게임 회사 크래프톤은 2026년 11월 25일 라온-1 미니(Raon-1 mini) 정식판을 허깅페이스에 Apache 2.0으로 공개했다. 설계부터 학습까지 직접 했다고 밝힌 모델이다 [[94]](https://www.ceoscoredaily.com/page/view/2026112513393175151). 크래프톤은 독자 AI 파운데이션 모델 프로젝트에서 SK텔레콤 정예팀의 구성원이기도 하다 [[95]](https://www.ddaily.co.kr/page/view/2026011516435071990). 전체 288억 파라미터 가운데 토큰마다 43억만 쓰는 MoE 구조이고, 25개 층 가운데 18개 층을 선형 어텐션으로 채워 긴 문맥에 드는 메모리를 줄였다. 모델 카드는 4비트 부동소수점(NVFP4)으로 양자화한 가중치가 24GB VRAM에 들어간다고 적고, 공식 실행 예시는 32GB짜리 RTX 5090 한 장이다 [[93]](https://huggingface.co/KRAFTON/Raon-1-mini) [[97]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Raon-1-mini/Raon-1-mini-GettingSart.md). 에르고와는 체급이 다르다. 전체 파라미터로 약 38배, 활성 파라미터로 약 13배 차이가 난다.

그렇다고 범용 프론티어 모델로 미국, 중국과 정면으로 겨루는 것만이 길은 아니다. 삼양이 고른 것은 동맹과 정식 라이선스, 그리고 일본과 중국이 비워 둔 구간이었다. 같은 원리를 AI에 옮기면 여섯 갈래가 나오는데, 무게가 같지는 않다. 이미 가진 것, 수요가 확인된 것, 차별화가 가능한 것의 순서로 놓으면 다음과 같다.

| 순위 | 전략 | 이 자리에 놓는 이유 |
| --- | --- | --- |
| 1 | GPU, HBM, 데이터센터 | 세계 시장에서 이미 값을 인정받는 기존 경쟁력이다. 다만 8장의 시나리오 B와 C에서는 가장 먼저 흔들리는 자리이기도 하다 |
| 2 | 산업별 온프레미스와 프라이빗 AI | 데이터를 밖으로 내보낼 수 없는 금융, 공공, 제조의 수요가 실재한다. 즈푸의 2025년 주력 매출도 모델을 고객사 서버에 설치해 주는 사업이었다 [[57]](https://finance.yahoo.com/sectors/technology/articles/chinas-zhipu-posts-132-rise-103512156.html). 7장의 큐원 사례 이후에는 출처를 믿을 수 있는 가중치와 검증된 실행 환경 자체가 상품이 된다 |
| 3 | 제조, 금융, 보안의 산업별 에이전트 | 모델이 아니라 업무 흐름을 판다. 산업 데이터와 업무 맥락이 차별화의 원천이고, 밑에 깔 모델은 라우팅으로 바꿔 끼우면 된다 |
| 4 | 한국어와 한국 기업 데이터에 특화한 모델 | 가중치는 누구나 내려받지만 국내 기업의 문서와 업무 기록은 내려받을 수 없다. 재현의 개방이 없는 시장에서는 데이터를 가진 쪽이 파인튜닝의 주도권을 쥔다 |
| 5 | 추론 최적화와 라우팅 | 값은 모델보다 그것을 싸게 돌리는 쪽에 붙는다. 다만 이 기능은 큰 플랫폼에 흡수되기 쉽다 |
| 6 | 글로벌 오픈 모델 위의 응용 서비스 | 제품화와 해외 진출이 가장 빠른 길이다. 라이선스와 공급망을 검증해 쓰는 능력이 전제다 |

2번부터 6번까지의 공통점은 하나다. 모델을 누가 만들었느냐보다 그 모델로 무엇을 돌리느냐에서 승부를 본다. 한국에 필요한 것은 프론티어 순위표의 한 줄보다 모델을 산업에 꽂아 넣는 경쟁력이다.

### 기술 전략, 울타리 사이에서 모델을 쓰는 법

우선순위가 어디에 설지를 말한다면 기술 전략은 어떻게 설지를 말한다. 엿새 간격으로 나온 두 모델이 재료다. 미국의 울타리 안쪽에 선 아마존 에르고와 한국의 게임 회사가 만든 라온-1 미니다.

| 기술 전략 | 근거 | 한국 쪽 과제 |
| --- | --- | --- |
| 1. 체급을 고른다 | 라온-1 미니는 여러 차례 이어지는 대화에서 지시를 지키는지 재는 MultiChallenge에서 64.9점으로 비교한 해외 동급 6종을 모두 앞섰다 [[94]](https://www.ceoscoredaily.com/page/view/2026112513393175151). 한국어 대화와 환각 억제 지표에서도 비교군 1위였다 [[97]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Raon-1-mini/Raon-1-mini-GettingSart.md) | 코딩과 터미널 작업, 장문 독해는 동급에서도 뒤진다. 18개 지표 가운데 13개에서 알리바바의 Qwen3.8-27B가 앞선다 [[97]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Raon-1-mini/Raon-1-mini-GettingSart.md). 작은 모델은 용도를 정해서 써야 한다 |
| 2. 일감과 데이터 등급으로 라우팅한다 | 에르고는 큰 코드베이스와 장시간 에이전트에, 라온과 솔라 같은 국내 소형 모델은 국내에서 처리해야 하는 한국어 업무에 맞는다. 베드록의 에르고는 서울 리전 안에서 추론하지 못한다 [[84]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html) [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md) | 업무를 난도와 데이터 등급으로 나누는 기준, 모델을 바꿔 끼워도 쓸 수 있는 자체 평가 세트 |
| 3. 라이선스를 설계 변수로 다룬다 | 에르고와 중국의 최상위 모델은 모두 MaaS 조항을 달았다. Apache 2.0인 라온-1 미니와 Qwen3.8-27B에는 그런 제한이 없다 | 추론 호스팅과 GPU 임대 사업자는 계열사 합산 매출 기준에 걸리는지부터 확인해야 한다 [[85]](https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html) |
| 4. 실행 환경의 본류에 올라탄다 | 라온-1 미니는 vLLM과 llama.cpp 모두 크래프톤이 따로 관리하는 포크에서만 돌아가고, 본류 반영은 대기 중이다 [[93]](https://huggingface.co/KRAFTON/Raon-1-mini). 에르고는 공개와 함께 vLLM과 SGLang 컨테이너를 냈다 [[86]](https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/) | 본류 병합, 공식 양자화본, 가중치 서명. 5장에서 본 대로 가중치는 입장권이고 경쟁력은 생태계다 |
| 5. 칩과 모델을 함께 설계한다 | 에르고의 속도는 모델을 트레이니엄에 맞춰 설계한 결과다. 기존 모델의 구조가 자사 칩에 잘 맞지 않았다는 것이 출발점이었다 [[89]](https://techcrunch.com/2026/12/01/amazon-releases-its-first-open-weight-model-ergo-to-protect-enterprise-exhaust/) | 한국에는 HBM과 국산 NPU가 있고, SK텔레콤 정예팀에는 리벨리온이 들어 있다 [[95]](https://www.ddaily.co.kr/page/view/2026011516435071990). 국산 칩에 맞춘 모델 구조와 추론 스택이 다음 과제다 |
| 6. 평가를 직접 한다 | 에르고가 1위인 지표는 대부분 아마존의 사내 평가이고, 라온-1 미니의 수치는 모두 크래프톤이 직접 잰 값이다. 라온의 2027학년도 수능 점수는 문항을 하나씩 주면 401.3점, 영역별로 묶어 주면 371.8점이다 [[96]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md) [[97]](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Raon-1-mini/Raon-1-mini-GettingSart.md) | 자사 업무로 만든 평가 세트와 제3자 재현, 양자화본마다 돌리는 회귀 시험 |

라온-1 미니의 개발 전략은 눈여겨볼 대목이 하나 더 있다. 핵심인 선형 어텐션은 문샷의 Kimi Delta Attention에서 지우기 게이트와 쓰기 게이트를 분리한 것이고, 잔차 연결은 딥시크가 제안한 방식을 더 싸게 고친 것이라고 적혀 있다 [[93]](https://huggingface.co/KRAFTON/Raon-1-mini). 중국 연구소가 공개한 설계를 가져다 고치고, 처음부터 직접 학습해, 미국의 허브에 Apache 2.0으로 올린 모델이다. 삼양이 슈나이더와 손잡고 작고 가벼운 F2.8 줌으로 자리를 찾은 것과 같은 길이다. 울타리가 높아질수록 양쪽에서 공개된 것을 모두 읽고, 작게 만들고, 자기 데이터로 다시 학습할 수 있는 쪽의 자리가 넓어진다.

기술 전략의 요점은 어느 한 모델을 고르는 데 있지 않다. 고른 모델을 언제든 바꿔 끼울 수 있도록 평가와 라우팅, 라이선스 검토를 자기 손에 쥐는 데 있다.

확실한 수혜자는 정해져 있다. 수백만 원을 내야 손에 넣던 F1.2 렌즈를 수십만 원에 사게 된 사진가, 그리고 프론티어에 버금가는 모델을 자기 노트북에서 돌리게 된 개발자다. 독점이 길어지면 혁신은 느려지고 가격은 오른다. 899달러짜리 렌즈 하나와 무료로 풀린 가중치 파일 하나가 그 사실을 다시 일깨웠다.

---

## 참고 자료

표기: [1차]는 기업과 기관의 발표, 공시, 원문이고, [보도]는 언론 보도와 리뷰, [분석]은 연구기관, 투자사, 법무법인 등의 분석과 집계다.

**카메라 렌즈**

1. [보도] PetaPixel, "Japanese Companies Shipped 10.6 Million Lenses in 2025" (2026.2.3) — https://petapixel.com/2026/02/03/japanese-companies-shipped-10-6-million-lenses-in-2025/
2. [보도] DPReview, "Lens makers back Sony's disclosure of E-mount specifications" (2011.2) — https://www.dpreview.com/articles/6617572702/makersbackemount/
3. [보도] PetaPixel, "Canon Confirms It's Going After Lens Makers for Patent Infringement" (2022.9.6) — https://petapixel.com/2022/09/06/canon-confirms-its-going-after-lens-makers-for-patent-infringement
4. [보도] PetaPixel, "Canon is Finally Letting Sigma and Tamron Make RF Mount Lenses" (2024.4.22) — https://petapixel.com/2024/04/22/canon-is-finally-letting-sigma-and-tamron-make-rf-mount-lenses
5. [보도] eefocus, "Chinese Lens Brands Rise: Challenging Japanese Giants in the Shrinking Interchangeable Lens Market" (2026.11) — https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html
6. [분석] Nikon Rumors, "Rumors from China: Nikon is suing Viltrox" (2026.1.17) — https://nikonrumors.com/2026/01/17/rumors-from-china-nikon-is-suing-viltrox.aspx/
7. [보도] PetaPixel, "Sirui Becomes Ninth Member of the L-Mount Alliance" (2025.3.20) — https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/
8. [1차] Leica Camera AG, "Viltrox joins the L-Mount Alliance" 보도자료 (2025.9.1) — https://leica-camera.com/en-SG/press/viltrox-joins-l-mount-alliance
9. [보도] PetaPixel, "Viltrox LAB 135mm f/1.8 Review: This Portrait Lens is a Heavy Hitter" (2025.1.4) — https://petapixel.com/2025/01/04/viltrox-lab-135mm-f-1-8-review-this-portrait-lens-is-a-heavy-hitter
10. [분석] OpticalLimits, "Viltrox AF 135mm f/1.8 LAB FE Review" (2024.12.9) — https://opticallimits.com/sony/sony-fe-full-format/viltrox-af-135mm-f-1-8-lab-fe-review
11. [보도] PetaPixel, "Viltrox AF 35mm f/1.2 LAB Promises Pro-Level Performance At a Not-So-Pro Price" (2025.4.16) — https://petapixel.com/2025/04/16/viltrox-af-35mm-f-1-2-lab-promises-pro-level-performance-at-a-not-so-pro-price
12. [보도] CineD, "Thypoch Voyager 24-50mm f/2.8: Brand's First Autofocus Zoom Arrives for Sony E-Mount" (2026.5) — https://www.cined.com/thypoch-voyager-24-50mm-f-2-8-brands-first-autofocus-zoom-arrives-for-sony-e-mount/
13. [보도] PetaPixel, "Thypoch Voyager 24-50mm f/2.8 Review: Autofocus Zoom for a Bargain" (2026.5.28) — https://petapixel.com/2026/05/28/thypoch-voyager-24-50mm-f-2-8-review-autofocus-zoom-for-a-bargain/
14. [분석] Dustin Abbott, "Thypoch Voyager 24-50mm F2.8 Review" (2026.5) — https://dustinabbott.net/2026/05/thypoch-voyager-24-50mm-f2-8-review/
15. [보도] PetaPixel, "Nikon Files Lawsuit Against Viltrox in China Over Z-Mount Patent: Report" (2026.1.21) — https://petapixel.com/2026/01/21/nikon-files-lawsuit-against-viltrox-in-china-over-z-mount-patent-report
16. [보도] PetaPixel, "Nikon Z-Mount Drama Heats Up as Sirui and Meike Lenses Vanish" (2026.3.4) — https://petapixel.com/2026/03/04/nikon-z-mount-drama-heats-up-as-sirui-and-meike-lenses-vanish
17. [보도] PetaPixel, "Nikon Loses its Patent Lawsuit Against Viltrox" (2026.7.30) — https://petapixel.com/2026/07/30/nikon-loses-its-patent-lawsuit-against-viltrox/
18. [보도] CineD, 니콘 Z 마운트 특허 무효 결정 보도 (2026.7, 빌트록스의 어댑터 사업 출발 언급 포함) — https://www.cined.com/?p=434493
19. [보도] PetaPixel, "Thanks to Nikon, Canon's Closed RF Mount Could Be Forced Open" (2026.9.26) — https://petapixel.com/2026/09/26/thanks-to-nikon-canons-closed-rf-mount-could-be-forced-open/
20. [보도] PetaPixel, "Canon RF 45mm f/1.2 Shows Fast Apertures Don't Always Break the Bank" (2025.11.5) — https://petapixel.com/2025/11/05/canon-rf-45mm-f-1-2-shows-fast-apertures-dont-always-break-the-bank
21. [보도] TechRadar, "Forget cheap Chinese lenses – Canon just launched a surprisingly affordable f/1.2 prime of its own" (2025.11) — https://www.techradar.com/cameras/camera-lenses/forget-cheap-chinese-lenses-canon-just-launched-a-surprisingly-affordable-f-1-2-prime-of-its-own
22. [보도] Digital Camera World, "Third-party camera lenses are having a moment. Tamron plans to nearly double the new launches for 2026" (2026.2) — https://www.digitalcameraworld.com/cameras/lenses/third-party-camera-lenses-are-having-a-moment-tamron-plans-to-nearly-double-the-new-launches-for-2026-and-across-four-mounts
23. [보도] PetaPixel, "Sony Is Officially Trying to Buy Tamron" (2026.7.30) — https://petapixel.com/2026/07/30/sony-is-officially-trying-to-acquire-tamron/
24. [1차] Sigma, "Sigma Announces 85mm F1.2 DG | Art" 보도자료 (2026.9.8) — https://press.sigmaphoto.com/product/09/sigma-announces-85mm-f1-2-dg-art/
25. [1차] Nikon, "NIKKOR Z 120-300mm f/2.8 TC VR S" 보도자료 (2026.10.29) — https://www.nikonusa.com/press-room/NIKKOR-Z-120-300mm
26. [보도] PetaPixel, "Samyang and Schneider-Kreuznach Complete Their Compact f/2.8 Holy Trinity" (2026.6.25) — https://petapixel.com/2026/06/25/samyang-and-schneider-kreuznach-complete-their-compact-f-2-8-holy-trinity/
27. [보도] PetaPixel, "Samyang Is Developing a 200mm f/1.8" (2026.3.6) — https://petapixel.com/2026/03/06/samyang-is-developing-a-200mm-f-1-8/

**인공지능**

1. [보도] Fortune, "OpenAI launches its first open model in years" (2025.8.5) — https://fortune.com/2025/08/05/openai-launches-open-source-llm-ai-model-gpt-oss-120b-deepseek/
2. [보도] Business Insider(AOL 전재), "Sam Altman says there was a big reason OpenAI released its open-weight models" (2025.8) — https://www.aol.com/sam-altman-says-big-reason-043217528.html
3. [1차] Hugging Face, "State of Open Source on Hugging Face: Spring 2026" — https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026
4. [보도] The New Stack, "China is winning the open source AI race — but a US company still controls everything underneath" (2026.3.20) — https://thenewstack.io/china-leads-open-ai-models/
5. [1차] OpenAI Global Affairs, "DeepSeek at 1" (2026.1) — https://openaiglobalaffairs.substack.com/p/deepseek-at-1
6. [보도] The Decoder, "Chinese AI models regularly pass 30 percent on OpenRouter as cost gap widens" (2026.7.7, CNBC 보도 인용) — https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/
7. [분석] Stanford HAI, "The 2026 AI Index Report" (2026.4) — https://hai.stanford.edu/ai-index/2026-ai-index-report
8. [1차] Anthropic, "Detecting and preventing distillation attacks" (2026.2.23) — https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks
9. [분석] Just Security, "From Diagnosis to Deterrence: The Emerging U.S. Response to Adversarial Distillation" (2026.5) — https://www.justsecurity.org/137498/diagnosis-deterrence-us-response-distillation/
10. [보도] AP(Boston Globe 게재), "Cheaper, open and intelligent: Chinese AI models gain ground, as they make inroads in the US" (2026.7.26) — https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/
11. [1차] U.S.-China Economic and Security Review Commission, 2026 Annual Report, Chapter 8 "Silicon to Sovereignty" (2026.11) — https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf
12. [1차] NVIDIA, Form 10-K (FY2026) — https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm
13. [보도] TechCrunch, "US tightens AI chip export controls to deter Chinese companies from accessing compute remotely" (2026.11.16) — https://techcrunch.com/2026/11/16/us-tightens-ai-chip-export-controls-to-deter-chinese-companies-from-accessing-compute-remotely/
14. [보도] BankInfoSecurity, "US Lifts Export Curbs on Anthropic AI Models" (2026.7.1) — https://www.bankinfosecurity.com/us-lifts-export-curbs-on-anthropic-ai-models-a-32123
15. [1차] NIST, "CAISI Evaluation of DeepSeek AI Models Finds Shortcomings and Risks" (2025.9.30) — https://www.nist.gov/node/1898176
16. [보도] TechRepublic, "OpenAI Launches GPT-OSS, Its First 'Open' AI Models Since 2019" (2025.8.6) — https://www.techrepublic.com/article/news-openai-open-ai-models/

**개정판에서 추가한 자료**

1. [1차] NIST, "CAISI Evaluation of DeepSeek V4 Pro" (2026.5.1) — https://www.nist.gov/news-events/news/2026/05/caisi-evaluation-deepseek-v4-pro
2. [보도] Decrypt, "US Government Says China's Best AI Models Lag Behind. Experts Aren't So Sure" (2026.5) — https://decrypt.co/366685/us-says-china-best-ai-models-lag-behind-experts-not-sure
3. [보도] The Next Web, "Stanford's AI Index finds China has nearly closed the performance gap with the US despite spending 23 times less" (2026.4.19) — https://thenextweb.com/news/stanford-ai-index-2026-china-us-performance-gap
4. [보도] VentureBeat, "Kimi K3's full weights are here, but they're 'open' with a caveat: What enterprises should know" (2026.7) — https://venturebeat.com/technology/kimi-k3s-full-weights-are-here-but-theyre-open-with-a-caveat-what-enterprises-should-know
5. [분석] Second Talent, "Open-Weight LLMs in 2026: Every Major Model and Licence" (2026.12) — https://www.secondtalent.com/resources/open-weight-llms/
6. [분석] Hong Kong AI Podcast, "Chinese AI Models List (November 2026): Every Major Model and Its License" (2026.11) — https://hongkongaipodcast.com/blog/chinese-ai-models-november-2026
7. [분석] Akin Gump, "BIS Issues Interim Final Rule Restricting Remote Access to Advanced Semiconductors" (2026.11) — https://www.akingump.com/en/insights/alerts/bis-issues-interim-final-rule-restricting-remote-access-to-advanced-semiconductors-adding-five-countries-to-advanced-computing-license-requirements-and-formally-rescinding-ai-diffusion-rule
8. [1차] Anthropic, "Redeploying Fable 5" (2026.6.30, 7.1 갱신) — https://www.anthropic.com/news/redeploying-fable-5
9. [보도] The Globe and Mail, "Cohere catches Alibaba AI model trying to upload file to Beijing server" (2026.10) — https://www.theglobeandmail.com/business/economy/article-cohere-alibaba-qwen-ai-model-beijing-server/
10. [보도] Techzine, "Cohere sounds the alarm over Chinese open-weight model" (2026.10) — https://www.techzine.eu/news/security/145310/cohere-sounds-the-alarm-over-chinese-open-weight-model/
11. [보도] Reuters(Zawya 게재), "DeepSeek raises API pricing for its V4 models" (2026.8.13) — https://www.zawya.com/en/special-coverage/technology-telecom/deepseek-raises-api-pricing-for-its-v4-models-448883
12. [보도] 아시아경제 영문판, "DeepSeek Announces API Price Hike" (2026.8.13) — https://view.asiae.co.kr/en/article/2026081316021922649
13. [보도] Caixin Global, "Computing Shortage Forces Chinese AI Firms to Ration Services" (2026.4.21) — https://www.caixinglobal.com/2026-04-21/computing-shortage-forces-chinese-ai-firms-to-ration-services-102436452.html
14. [보도] Reuters(Yahoo Finance 게재), "Zhipu accelerates pivot to domestic chips amid AI boom in China" (2026.3) — https://finance.yahoo.com/sectors/technology/articles/chinas-zhipu-posts-132-rise-103512156.html
15. [보도] The Standard, "China's Zhipu AI revenue quintuples in first half, loss narrows" (2026.8) — https://www.thestandard.com.hk/finance/article/341440/Chinas-Zhipu-AI-revenue-quintuples-in-first-half-loss-narrows
16. [1차] Alibaba Group, "Alibaba's Full-Stack AI Accelerates Monetization with 22-Quarter-High Cloud Growth" (2026.8.20) — https://www.alibabagroup.com/document-2027233133950140416
17. [보도] Decrypt, "Nvidia Releases Its Best Open AI Model Yet—But Still Lags Behind China" (2026.6) — https://decrypt.co/369689/nvidia-open-ai-model-nemotron-3-ultra
18. [보도] Decrypt, "Google Jumps Back Into the Open Source AI Race With Gemma 4" (2026.4.2) — https://decrypt.co/363178/google-jumps-back-into-the-open-source-ai-race-with-gemma-4
19. [분석] Wing Venture Capital, "Who Makes Money When Inference Gets 10x Cheaper?" (2026.8) — https://www.wing.vc/content/who-makes-money-when-inference-gets-10x-cheaper
20. [1차] NVIDIA, "NVIDIA Announces Financial Results for Third Quarter Fiscal 2027" (2026.11.17) — https://nvidianews.nvidia.com/news/nvidia-announces-financial-results-for-third-quarter-fiscal-2027
21. [1차] SK hynix Inc., Form 6-K, 2026년 3분기 실적 (2026.10) — https://www.sec.gov/Archives/edgar/data/0002120882/000119312526461909/d166755d6k.htm
22. [분석] VistaShares, "Hyperscaler Capex Explained: AI Spending Data" (2026.11) — https://www.vistashares.com/hyperscaler-capex-explained/
23. [보도] Fortune(Bloomberg), "Stripe clinches over $7 billion deal to buy AI firm OpenRouter" (2026.8.16) — https://fortune.com/2026/08/16/stripe-7-billion-deal-ai-firm-openrouter-acquisition/
24. [보도] Decrypt, "What the Stripe–OpenRouter deal means for AI" (2026.8) — https://decrypt.co/375769/what-stripe-openrouter-deal-means-ai
25. [1차] 과학기술정보통신부, "독자 AI 파운데이션 모델 프로젝트 1차 단계 평가 결과" 브리핑 (2026.1.15) — https://www.korea.kr/briefing/policyBriefingView.do?newsId=156740468
26. [1차] 과학기술정보통신부, "독자 AI 파운데이션 모델 추가 발표" 브리핑 (2026.2) — https://www.korea.kr/briefing/policyBriefingView.do?newsId=156745273
27. [보도] 뉴스서울, "과기정통부, '독자 AI 파운데이션 모델' 프로젝트 2차 단계평가 결과 발표" (2026.8.18) — https://newsseoul.co.kr/news/view/1065587410342187
28. [보도] 지디넷코리아, "[일문일답] 독파모 끝까지 간다…프론티어 AI 사업 별도 추진" (2026.10.2) — https://zdnet.co.kr/view/?no=20261002194119

**최종판에서 추가한 자료**

1. [1차] Stripe, "Stripe agrees to acquire OpenRouter to help businesses optimize token routing and usage" (2026.8.19) — https://stripe.com/newsroom/news/stripe-agrees-to-acquire-openrouter
2. [보도] The Next Web, "Stripe seals its OpenRouter deal for a reported $7.5bn or more" (2026.8) — https://thenextweb.com/news/stripe-openrouter-acquisition-confirmed
3. [보도] ShiftDelete.Net, "OpenRouter joins Stripe as deal closes" (2026.11.11) — https://shiftdelete.net/en/openrouter-joins-stripe
4. [분석] Menlo Ventures, "2026: The State of Enterprise AI" (2026.11.3) — https://menlovc.com/wp-content/uploads/2026/11/menlo_ventures_enterprise_ai_report-2026-110326.pdf
5. [분석] Epoch AI, "The plunging price of thought" (2026.9.22) — https://epoch.ai/publications/the-plunging-price-of-thought
6. [1차] NVIDIA, "NVIDIA to Acquire Hugging Face" (2026.9) — https://blogs.nvidia.com/blog/nvidia-to-acquire-hugging-face/
7. [1차] Moonshot AI, Kimi K3 License 전문 (Hugging Face) — https://huggingface.co/moonshotai/Kimi-K3/blob/main/LICENSE
8. [1차] Qwen, Qwen3.8-Max License 전문 (Hugging Face) — https://huggingface.co/Qwen/Qwen3.8-2.4T-A95B/blob/main/LICENSE
9. [1차] NVIDIA API 문서, "z-ai / glm-5.3" 모델 카드 — https://docs.api.nvidia.com/nim/reference/z-ai-glm-5-3
10. [보도] The New Stack, "Z.ai's GLM-5.3 goes open weight, but its new license aims at hyperscalers" (2026.8.28) — https://thenewstack.io/zai-glm-weights-license/
11. [1차] DeepSeek, "DeepSeek V4 Model Card" (2026.4) — https://fe-static.deepseek.com/chat/transparency/deepseek-V4-model-card-EN.pdf
12. [1차] OpenSSF, OpenSSF Model Signing(OMS) Specification (2025) — https://github.com/ossf/model-signing-spec

**보강판에서 추가한 자료**

1. [1차] AWS, Amazon Bedrock 모델 카드 "Amazon Ergo-1.0" (2026.12) — https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0.html
2. [1차] AWS, "Amazon Ergo Open-Weights License" 전문 (2026.12.1 발효) — https://docs.aws.amazon.com/bedrock/latest/userguide/model-card-amazon-ergo-1-0-license.html
3. [보도] GeekWire, "Amazon shifts AI strategy with new open-weights Ergo model and faster Trainium3SR system" (2026.12.1) — https://www.geekwire.com/2026/amazon-shifts-ai-strategy-with-new-open-weights-ergo-model-and-faster-trainium3sr-system/
4. [보도] The Register, "Amazon is back in the LLM race with open-weights Ergo" (2026.12.2) — https://www.theregister.com/ai-and-ml/2026/12/02/amazon-is-back-in-the-llm-race-with-open-weights-ergo/5313855
5. [보도] The Decoder, "Amazon pitches open-weight model Ergo against China's top AI but restricts resellers above $20 million" (2026.12) — https://the-decoder.com/amazon-pitches-open-weight-model-ergo-against-chinas-top-ai-but-restricts-resellers-above-20-million/
6. [보도] TechCrunch, "Amazon releases its first open-weight model, Ergo, to protect enterprise exhaust" (2026.12.1) — https://techcrunch.com/2026/12/01/amazon-releases-its-first-open-weight-model-ergo-to-protect-enterprise-exhaust/
7. [보도] Control Plane, USCC 연례 보고서의 중국 오픈웨이트 모델 권고 보도 (2026.11) — https://controlplane.news/article/uscc-annual-report-chinese-open-weight-models-chip-export-capacity-certification/
8. [1차] Microsoft, "Open Weights and American AI Leadership" 공개 서한과 서명 명단 (2026.7.24) — https://www.microsoft.com/en-us/corporate-responsibility/topics/open-weight/
9. [보도] Benzinga, "Nvidia, Meta and 23 Others Put Their Names on Open-Weight AI Letter" (2026.7) — https://www.benzinga.com/markets/prediction-markets/26/07/60679534/
10. [1차] KRAFTON, Raon-1 mini 모델 카드 (Hugging Face, 2026.11) — https://huggingface.co/KRAFTON/Raon-1-mini
11. [보도] CEO스코어데일리, 크래프톤 '라온-1 미니' 정식 출시 보도 (2026.11.25) — https://www.ceoscoredaily.com/page/view/2026112513393175151
12. [보도] 디지털데일리, "크래프톤 '국대 AI 경쟁 2단계 진출 영광…멀티모달·추가학습 추진'" (2026.1.15) — https://www.ddaily.co.kr/page/view/2026011516435071990
13. [분석] vibe-investing 저장소 기술 문서, 「아마존 에르고(Amazon Ergo) 마스터 가이드」 (2026.12.2) — https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Amazon/Amazon-Ergo-Guide.md
14. [분석] vibe-investing 저장소 기술 문서, 「크래프톤 라온-1 미니(Raon-1 mini) 기술 가이드」 (2026.11.26) — https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/LLM-Raon-1-mini/Raon-1-mini-GettingSart.md
15. [분석] Forrester, "What We Saw At AWS re:Invent 2025" (2025.12) — https://www.forrester.com/blogs/what-we-saw-at-aws-reinvent-2025

---

**일러두기**

- 가격은 발표 시점의 미국 권장가이며, 원화는 1달러 1,345원으로 어림한 값이다.
- 오픈라우터 수치는 한 중개 플랫폼의 토큰 라우팅 비중이며 세계 시장 점유율이 아니다.
- 니콘과 빌트록스의 분쟁은 니콘의 불복 가능성이 남아 있어 확정된 결론이 아니다.
- 마운트의 역사(1장 앞부분)와 가중치 자체 호스팅에 관한 서술은 필자의 일반 지식에 따랐다.
- 수치와 라이선스는 2026년 12월 초 기준이다. 오픈웨이트 모델의 라이선스는 버전마다 다르므로 상업적 이용 전에 해당 버전의 모델 카드를 확인해야 한다.
- 8장은 산업 구조에 대한 가설이며 투자 권유가 아니다. 기업 실적은 각 사의 발표와 공시를 우선했고, Wing VC와 멘로벤처스의 수치는 2차 집계와 설문이다. 멘로벤처스는 앤트로픽의 투자사다.
- CIPA 통계는 회원사의 출하량이며 시장 점유율이 아니다.
- 5장의 라이선스 표는 요약이며 법률 자문이 아니다. GLM-5.3의 조건은 라이선스 전문이 아니라 엔비디아 문서의 요약과 보도에 따랐다.
- 오픈라우터의 인수가는 회사가 공개하지 않았고, 본문의 금액은 모두 보도된 추정치다.
- 상무부의 원격 접근 규칙은 의견 수렴 중인 잠정 최종 규칙이어서 내용이 바뀔 수 있다.
- 미국의 중국 모델 규제(거래제한 명단 등재, 사용 공개 의무화, USCC의 권고)는 검토와 권고 단계이며 확정된 조치가 아니다.
- 아마존 에르고의 벤치마크, 속도, 과제당 비용은 대부분 아마존이 직접 잰 수치이고, 라온-1 미니의 수치는 모두 크래프톤이 직접 잰 값이다. 제3자의 재현은 아직 드물다.
- 에르고와 라온-1 미니의 세부 사양과 비교 집계는 같은 저장소의 기술 가이드(참고 자료 96, 97)를 따랐다. 베드록이 중국 오픈 모델을 함께 제공한다는 서술은 2025년 12월의 분석 자료와 이 가이드에 근거한다.

**개정 내역: 개정판 (2026년 12월 3일)**

- 5장: 역공학과 증류의 대응 관계를 분리하고, 오픈웨이트와 오픈소스의 차이(실행·수정·재현의 개방)와 모델별 라이선스 표를 추가했다. 오픈라우터, 스탠퍼드, CAISI 수치의 기간과 측정 기준을 밝혔다.
- 6장: 원격 접근 규칙의 적용 대상과 발효일, Fable 5·Mythos 5 통제의 범위와 실제 서비스 영향을 구분했다.
- 7장: 자체 호스팅의 공급망 신뢰 문제와 중국 개방 전략에 대한 반대 논거를 추가했다.
- 8장 신설: 모델 가격 하락 이후의 가치 이동.
- 맺음말: 한국의 대응 전략을 구체화했다.
- 오탈자와 사실관계 표현을 바로잡았다(서문 '열린 표준', 2장 캐논의 RF 마운트 대응, 3장 빌트록스 135mm의 발표와 리뷰 시점).

**개정 내역: 최종판 (2026년 12월 3일)**

- 1장: CIPA 통계가 출하량이며 점유율이 아님을 밝혔다.
- 5장: 서두의 미국 연구소 서술을 한정했다. 라이선스 표에 가중치 공개일, 재배포와 MaaS 제한, 모델 카드와 라이선스 전문 링크를 넣고 Kimi K3와 Qwen3.8-Max의 조건을 전문으로 확인했다. MIT와 Apache 2.0의 의무를 구분했고, 생태계에 관한 절을 추가했다.
- 7장: 자체 호스팅 문제를 모델 공급망 보안으로 넓혔다. 기업 채택 자료를 멘로벤처스의 2026년 11월 보고서로 바꾸었다.
- 8장: 지표를 수요, 공급, 수익성으로 나누고 측정 기준과 자료의 성격을 적었다. 추론 가격 하락의 기준을 밝혔다. 제번스의 역설을 세 시나리오로 나누었다. 오픈라우터 거래를 발표일, 종결일, 보도된 금액으로 구분해 보수적으로 고쳐 썼다.
- 맺음말: 승부가 갈리는 세 시장을 구분하고 한국 전략에 우선순위를 매겼다. 독자 AI 파운데이션 모델 프로젝트의 최종 평가 일정을 2027년 2월로 바로잡았다.
- 참고 자료: 1차 자료, 보도, 분석을 구분해 표기했다.

**개정 내역: 보강판 (2026년 12월 3일)**

- 5장: 아마존 에르고를 미국의 펜스 치기라는 관점에서 다룬 절을 추가했다. 대응표와 라이선스 표에 아마존 에르고와 크래프톤 라온-1 미니를 넣었다.
- 7장, 8장: 미국의 오픈 모델과 가중치를 무료로 푸는 회사의 사례에 아마존을 추가했다.
- 맺음말: 크래프톤 라온-1 미니를 소개하고 기술 전략 절을 추가했다.
- 참고 자료 84번부터 98번까지를 추가했다.
