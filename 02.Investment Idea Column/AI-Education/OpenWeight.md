# 중국 렌즈의 역습과 미·중 AI 대전의 평행이론

**닫힌 마운트와 닫힌 API, 그리고 옆문으로 들어온 '충분히 좋은' 도전자들**

글 김호광(Dennis Kim) | 2026년 12월

---

카메라를 산다는 말은 오랫동안 일본 회사 하나를 고른다는 말과 같았다. 바디를 고르면 그 회사의 렌즈를 사야 하고, 렌즈가 서너 개 쌓이면 다음 바디도 같은 회사에서 사게 된다. 2024년 11월, 선전의 빌트록스(Viltrox)가 내놓은 899달러짜리 135mm 렌즈가 이 독점 구조를 흔들었다. 두 달 뒤인 2025년 1월에는 항저우의 딥시크(DeepSeek)가 가중치를 공개한 추론 모델 R1으로 미국 AI 업계를 흔들었다.

유리를 깎는 산업과 행렬을 곱하는 산업은 닮은 데가 없어 보인다. 그런데 닫힌 규격으로 고수익을 지키는 선발주자, 오픈소스, 연린 표준, 열린 문을 찾아 들어오는 후발주자, 법과 가격으로 맞서는 수성 전략까지 두 시장은 거의 같은 순서를 밟고 있다. 렌즈 쪽은 특허 분쟁의 첫 결론까지 나왔으니, AI 대전의 다음 장면을 짐작할 단서로 삼을 만하다. 어디서 비유가 끊어지는지도 함께 봐야 한다.

## 1. 표준이 없는 시장 - 일본 과점은 어떻게 만들어졌나?

교환 렌즈에는 USB-C 같은 공용 규격이 없다. 1960년대까지는 M42 스크루 마운트가 여러 회사가 함께 쓰는 사실상의 공용 규격이었지만, 니콘 F(1959), 캐논 FD(1971), 올림푸스 OM(1972), 펜탁스 K(1975)로 이어지며 일본 제조사들은 저마다 독자 베이요넷 마운트로 갈라섰다.

이런 비표준의 결정적인 전환은 자동 초점(AF)의 전자화였다. 1985년 미놀타 α-7000이 AF 일안반사식 시대를 열었고, 1987년 캐논은 기존 FD 마운트와의 호환을 끊으면서 렌즈와 바디가 전자 접점으로만 대화하는 EF 마운트를 내놓았다. 이때부터 마운트는 금속의 치수에서 전자화된 비표준 통신 프로토콜로 성격이 바뀌었다. 치수는 자로 재면 되지만 프로토콜은 제조사가 알려 주지 않으면 알 수 없다. 시그마와 탐론 같은 서드파티는 이를 역공학으로 풀어 왔고, 카메라 제조사에서 새 바디가 나올 때마다 호환성 문제를 감수해야 했다.

이 구조의 경제학은 단순하다. 바디는 몇 년에 한 번 팔리지만 렌즈는 계속 팔린다. 바디가 플랫폼이고 렌즈가 독과점 구조에서 나오는 수익원이다. 표준이 없다는 사실 자체가 진입 장벽이 되었고, 그 장벽 안에서 일본 제조사들의 과점이 굳어졌다.

2018년을 전후한 미러리스 전환기에 각 사는 새 마운트의 문을 얼마나 열지 다시 정해야 했다. 선택은 갈렸다.

- **소니**는 후발주자였던 2011년에 E 마운트의 기본 사양을 승인 절차와 라이선스 계약을 전제로 무상 공개했다. 칼 자이스, 코시나, 시그마, 탐론이 지지 의사를 밝혔다 [[2]](https://www.dpreview.com/articles/6617572702/makersbackemount/).
- **라이카·파나소닉·시그마**는 2018년 L 마운트 연합을 만들어 규격을 공유했다.
- **캐논**은 반대로 갔다. 2022년 빌트록스에 RF 마운트용 AF 렌즈 판매 중단을 요구했고, 특허권과 디자인권 침해가 이유라고 확인했다 [[3]](https://petapixel.com/2022/09/06/canon-confirms-its-going-after-lens-makers-for-patent-infringement). 시그마와 탐론에 RF 마운트를 허락한 것은 2024년 4월이며, 그것도 APS-C 렌즈에 한정된 것으로 보인다 [[4]](https://petapixel.com/2024/04/22/canon-is-finally-letting-sigma-and-tamron-make-rf-mount-lenses).

그 사이 시장은 줄었다. 일본 카메라영상기기공업회(CIPA) 집계로 일본 회사들의 교환 렌즈 출하는 2012년 약 3,000만 개에서 정점을 찍었고 2025년에는 1,060만 개였다 [[1]](https://petapixel.com/2026/02/03/japanese-companies-shipped-10-6-million-lenses-in-2025/). 줄어든 시장에서 일본 제조사들은 고급 렌즈 쪽으로 물러나 수익성을 지켰고 [[5]](https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html), 좋은 렌즈는 2,000달러쯤 한다는 인식이 자리를 잡았다.

## 2. 중국 렌즈는 어느 우회로로 시장을 잠식했나?

중국 회사들은 닫힌 정문을 부수지 않았다. 열려 있는 문부터 차례로 들어갔다.

**첫째, 이미 열린 문.** 소니 E 마운트다. 마운트 어댑터 회사로 출발한 빌트록스 [[18]](https://www.cined.com/?p=434493)는 E 마운트용 AF 렌즈로 덩치를 키웠고, 지금도 신제품은 대개 소니용이 먼저 나온다.

**둘째, 잠기지 않은 문.** 니콘 Z 마운트다. 빌트록스는 Z 마운트를 합법적으로 역공학했다고 주장해 왔고 [[6]](https://nikonrumors.com/2026/01/17/rumors-from-china-nikon-is-suing-viltrox.aspx/), 니콘은 몇 년간 이를 문제 삼지 않았다.

**셋째, 정문.** 시루이(Sirui)가 2025년 3월 아홉 번째 회원으로 [[7]](https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/), 빌트록스가 같은 해 9월 열 번째 회원으로 L 마운트 연합에 정식 가입했다 [[8]](https://leica-camera.com/en-SG/press/viltrox-joins-l-mount-alliance). 라이카가 만든 규격의 공식 구성원이 된 것이다.

2022년 캐논이 특허 소송으로 막아선 RF 마운트에서는 물러났다. 싸울 곳과 돌아갈 곳을 가렸다는 뜻이다.

원가 구조도 달랐다. 시루이의 최고경영자는 L 마운트 가입 당시 자사의 강점으로 수직 계열화된 공급망과 비용 우위를 직접 꼽았다 [[7]](https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/). 광학 유리, 모터, 회로, 조립이 선전 일대에 모여 있다는 점은 스마트폰과 드론에서 이미 확인된 중국 제조업의 방식이고, 렌즈가 그 뒤를 따랐다.

## 3. 가성비에서 고품질로

초기의 중국 렌즈는 싼 수동 렌즈였다. 세븐아티산(7Artisans)과 TT아티산(TTArtisan)이 저렴한 수동 단렌즈로, 라오와(Laowa)가 초광각과 접사 같은 특수 렌즈로 애호가 시장에 자리를 잡았다. 판이 바뀐 것은 AF를 얹고 나서다.

| 시기 | 제품 | 미국 출시가 | 의미 |
| --- | --- | --- | --- |
| 2024년 11월 | 빌트록스 AF 135mm F1.8 LAB | 899달러(약 121만 원) | 소니 135mm F1.8 GM의 절반 이하. 페타픽셀은 화질이 GM과 동급이라고 평가 [[9]](https://petapixel.com/2025/01/04/viltrox-lab-135mm-f-1-8-review-this-portrait-lens-is-a-heavy-hitter) [[10]](https://opticallimits.com/sony/sony-fe-full-format/viltrox-af-135mm-f-1-8-lab-fe-review) |
| 2025년 4월 | 빌트록스 AF 35mm F1.2 LAB | 999달러(약 134만 원) | 경통에 조리개와 거리를 보여 주는 소형 디스플레이 탑재 [[11]](https://petapixel.com/2025/04/16/viltrox-af-35mm-f-1-2-lab-promises-pro-level-performance-at-a-not-so-pro-price) |
| 2026년 5월 | 티포크(Thypoch) 보이저 24-50mm F2.8 | 649달러(약 87만 원) | 제조사가 중국 브랜드 최초의 풀프레임 AF 줌이라고 소개. 소니 동급 줌의 절반 수준 [[12]](https://www.cined.com/thypoch-voyager-24-50mm-f-2-8-brands-first-autofocus-zoom-arrives-for-sony-e-mount/) [[14]](https://dustinabbott.net/2026/05/thypoch-voyager-24-50mm-f2-8-review/) |

순서를 눈여겨볼 필요가 있다. 싼 수동 렌즈로 이름을 알리고, AF 단렌즈로 주력 시장에 들어가고, 플래그십 라인으로 일본의 최상급과 화질을 겨루고, 마지막으로 설계가 가장 까다로운 줌으로 넘어갔다. 가성비는 입장권이었고 목적지는 처음부터 품질이었다. 중고 거래 플랫폼 MPB의 2026년 9월 판매 자료에서 빌트록스는 렌즈 브랜드 판매량 10위 안에 들었다 [[5]](https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html).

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

이제 인공지능 시장으로 무대를 옮긴다. 미국의 프론티어 연구소들은 모델의 가중치를 공개하지 않고 API와 구독으로 판다. 닫힌 마운트다. 딥시크, 알리바바의 큐원(Qwen), 문샷(Moonshot)의 키미(Kimi), Z.ai의 GLM, 미니맥스(MiniMax) 같은 중국 연구소들은 가중치를 허용적인 라이선스로 풀어 놓는다. 누구나 내려받아 자기 서버에서 돌리고, 고치고, 제품에 넣을 수 있다.

후발주자가 개방을 택하는 이유는 2011년의 소니와 같다. 자기 생태계가 없는 쪽이 남의 생태계에 들어가는 가장 싼 방법이 개방이다. 미 의회 산하 미중경제안보검토위원회(USCC)도 2026년 연례 보고서에서 중국 연구소들이 오픈웨이트 전략을 지렛대로 삼고 있으며 오픈 모델에서는 중국이 앞선다고 적었다 [[38]](https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf).

| 카메라 렌즈 | 거대언어모델 |
| --- | --- |
| 독자 마운트와 비공개 AF 프로토콜 (캐논 RF) | 비공개 가중치와 유료 API |
| 소니 E 사양 공개, L 마운트 연합 | 오픈웨이트 공개, 허깅페이스 |
| AF 프로토콜 역공학 | 선행 모델 출력을 이용한 증류 |
| 절반 값 AF 렌즈 (빌트록스, 시루이) | 60~90% 싼 추론 비용 (딥시크, GLM, 키미) |
| LAB 시리즈로 최상급 화질에 도전 | 프론티어에 근접한 오픈 모델 |
| 니콘의 특허 소송, CNIPA의 무효 결정 | 약관 집행, 백악관 각서, 칩 수출 통제 |
| 캐논 RF 45mm F1.2 (469달러) | OpenAI gpt-oss 공개 |
| 최고급 망원과 F1.2 라인 | 최상위 프론티어 모델 |
| 펌웨어 호환성, 사후 서비스 우려 | 보안, 검열, 공급망 신뢰 우려 |

숫자도 같은 방향을 바라보고 있다.

- 허깅페이스의 2026년 봄 보고서에서 지난 1년간 내려받기의 41%가 중국 모델이었다. 미국은 36.5%였다 [[30]](https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026) [[31]](https://thenewstack.io/china-leads-open-ai-models/).
- 모델 중개 플랫폼 오픈라우터에서 중국 오픈 모델의 주간 비중은 2025년 한 해 동안 1.2%에서 30% 가까이로 올랐다 [[32]](https://openaiglobalaffairs.substack.com/p/deepseek-at-1). CNBC 보도로는 2026년 2월 이후 미국 기업이 이 플랫폼에서 쓴 토큰의 30% 이상이 매주 중국 모델로 갔고, 많을 때는 46%였다. 오픈라우터 측은 중국 오픈 모델이 앤트로픽과 OpenAI의 주력 모델보다 60~90% 싸다고 설명했다 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/).
- 스탠퍼드 AI 인덱스 2026은 미·중 최상위 모델의 성능 격차가 사실상 닫혔다고 요약했다. 미국의 민간 AI 투자는 2,859억 달러로 중국(124억 달러)의 23배였다 [[34]](https://hai.stanford.edu/ai-index/2026-ai-index-report).
- 미국 상무부 산하 AI표준혁신센터(CAISI)는 2026년 5월 중국 모델이 미국 선두보다 약 8개월 뒤져 있다고 평가했다 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/).

오픈라우터 수치는 한 플랫폼의 라우팅 점유율일 뿐 세계 시장 점유율이 아니다. 이 단서를 달고 읽어도 방향은 분명하다. 조금 뒤처지지만 훨씬 싸고, 대부분의 일에는 충분하다. 빌트록스가 서 있던 바로 그 자리다. 가성비는 이제 중국 기술 산업의 기본 전략이 되었다.

미국의 대응도 일본의 대응과 겹친다.

**법과 제도.** 앤트로픽은 2026년 2월 딥시크, 문샷, 미니맥스가 약 2만 4,000개의 부정 계정으로 1,600만 건이 넘는 대화를 만들어 Claude의 능력을 추출했다고 발표했다. 앤트로픽은 같은 글에서 증류 자체는 업계가 널리 쓰는 정당한 기법이라고 밝혔다. 문제 삼은 것은 약관과 접근 제한을 어긴 방식이다 [[35]](https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks). 4월에는 백악관 과학기술정책실이 '적대적 증류'를 다룬 각서 NSTM-4를 냈다 [[36]](https://www.justsecurity.org/137498/diagnosis-deterrence-us-response-distillation/). 중국 정부는 이런 혐의를 부인한다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 역공학과 증류는 둘 다 기술로서는 오래된 관행이고, 다툼은 언제나 허락 없이 어디까지 했느냐에서 벌어진다.

**가격과 개방의 맞불.** OpenAI는 2025년 8월 gpt-oss를 공개했다. GPT-2 이후 6년 만의 오픈웨이트 모델이다. 샘 올트먼은 그해 초 자사가 개방 문제에서 "역사의 잘못된 편"에 서 있었다고 인정했고 [[28]](https://fortune.com/2025/08/05/openai-launches-open-source-llm-ai-model-gpt-oss-120b-deepseek/), 공개 뒤에는 그러지 않았다면 세계가 대부분 중국 오픈소스 모델 위에 지어졌을 것이라고 말했다 [[29]](https://www.aol.com/sam-altman-says-big-reason-043217528.html). 캐논의 469달러짜리 F1.2와 같은 수다.

**공급 통제.** 이 대목은 렌즈 시장에 없는 수단이어서 다음 장에서 따로 다룬다.

## 6. 평행이론이 끊어지는 곳

비유는 세 군데에서 끊어진다. 결과를 예측하기 어려운 이유가 여기에 있다.

**첫째, 렌즈는 원자이고 모델은 비트다.** 니콘은 타오바오에서 경쟁사 렌즈를 내리게 할 수 있었다. 한번 내려받은 가중치는 누구도 회수하지 못한다. 복제 비용은 0에 가깝고 확산은 며칠이면 끝난다. 렌즈 시장에서 여러 해에 걸쳐 일어난 일이 AI에서는 한두 해 만에 벌어진 까닭이다.

**둘째, 바디를 누가 쥐고 있는가>** 중국 렌즈는 여전히 대부분 일본 바디에 물려서 쓴다. 중국 모델도 엔비디아의 칩과 그 소프트웨어 위에서 돌아간다 [[31]](https://thenewstack.io/china-leads-open-ai-models/). 일본은 마운트를 잠그려 했지만, 미국은 한 층 아래에서 바디의 공급 자체를 조인다. 엔비디아는 연차 보고서에 중국 데이터센터 시장에서 사실상 배제되었다고 적었다 [[39]](https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm). 2026년 11월 상무부는 제3국 데이터센터를 통한 원격 접근까지 허가 대상으로 묶는 규칙을 냈다 [[40]](https://techcrunch.com/2026/11/16/us-tightens-ai-chip-export-controls-to-deter-chinese-companies-from-accessing-compute-remotely/). 어댑터를 끼워 쓰는 길까지 막는 셈이다. USCC는 수출 통제가 중국을 늦추는 주된 수단이라고 평가한다 [[38]](https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf). 다만 통제는 자국 기업에도 비용을 물린다. 2026년 6월 상무부가 앤트로픽의 Fable 5와 Mythos 5에 수출 통제를 걸어 두 모델이 18일간 멈췄고 [[41]](https://www.bankinfosecurity.com/us-lifts-export-curbs-on-anthropic-ai-models-a-32123), 그 사이 Z.ai는 GLM-5.2를 내놓았다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/).

**셋째, 신뢰의 무게가 다르다.** 서드파티 렌즈가 말썽을 부리면 초점이 빗나간다. 모델은 코드를 쓰고 에이전트로 움직인다. CAISI는 2025년 가을 평가에서 딥시크 모델이 탈옥과 에이전트 탈취 공격에 미국 모델보다 훨씬 취약하고 중국 공산당의 서사를 더 자주 되풀이한다고 보고했다 [[42]](https://www.nist.gov/node/1898176). 사업의 지속 가능성도 물음표다. Z.ai의 순손실은 지난해 60% 늘었고, 문샷은 수요를 감당하지 못해 신규 구독을 잠시 멈췄다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 싸게 파는 것과 오래 파는 것은 별개의 문제다.

## 7. 그래도 완전 배제는 어렵다

미국 쪽 장부에는 GPU 연산, 23배의 민간 투자, 6~9개월로 추정되는 프론티어 격차 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/)가 적혀 있다. 중국 쪽 장부에는 보급 속도, 가격, 개발자 생태계가 적혀 있다. 어느 장부가 더 무거운지는 무엇을 승리로 정의하느냐에 따라 달라진다. 가장 똑똑한 모델을 가진 쪽이 이기는 경기라면 미국이 앞서 있고, 가장 많은 제품 속에 들어간 모델이 이기는 경기라면 판세가 다르다. 양국 AI 대전의 결말을 지금 단정하기는 어렵다.

한 가지는 말할 수 있다. 중국 모델을 세계 시장에서 완전히 밀어내기는 힘들다.

우선 가중치가 이미 풀려 있다. 자기 서버에 올려 돌리면 데이터가 중국으로 가지 않으니, 중국산 서비스를 쓰는 것과 중국에서 공개한 가중치를 쓰는 것은 위험의 종류가 다르다. 다음으로 가격이다. 에이전트는 대화형 사용보다 훨씬 많은 토큰을 쓰기 때문에 단가 차이가 그만큼 크게 불어난다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/). 스타트업 린디(Lindy)는 트래픽 전부를 Claude에서 딥시크로 옮겼고, 대표는 수백만 달러를 아꼈다고 말했다 [[33]](https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/). 어려운 일은 프론티어 모델에, 단순한 일은 싼 모델에 보내는 라우팅은 이미 흔한 설계다. 미국 정부가 중국 모델 규제를 저울질하는 동안 마이크로소프트, 메타, 엔비디아 등은 오픈 모델을 지지하는 공개 서한에 이름을 올렸다 [[37]](https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/).

LLM은 엑셀이지 오라클이 아니다. 신탁이라면 가장 영험한 하나만 있으면 되지만, 도구라면 충분히 쓸 만하고 싼 것이 표준이 된다. 사진가 대부분에게 13,999달러짜리 망원 줌이 필요 없는 것과 같은 이치다.

더 깊은 변화는 개발자의 상식에서 일어났다. 리눅스와 깃허브로 자란 세대에게 내려받아 뜯어보고 고쳐 쓰는 일은 당연한 권리다. 오픈웨이트는 엄밀한 의미의 오픈소스가 아니다. 학습 데이터와 학습 코드가 공개되지 않기 때문이다. OpenAI도 gpt-oss를 오픈소스라고 부르지 않고 오픈웨이트라고만 부른다 [[43]](https://www.techrepublic.com/article/news-openai-open-ai-models/). 그래도 로컬에서 실행하고, 파인튜닝하고, 양자화해서 노트북에 올리는 자유는 개발자가 오픈소스에서 기대하던 바로 그것이다. 오픈소스 정신은 오픈웨이트라는 형식으로 AI 시대에 넘어왔고, 닫힌 모델의 대표 격인 OpenAI가 6년 만에 가중치를 다시 푼 일이 그 증거다. 상식이 된 것은 되돌리기 어렵다.

## 맺으며, 렌즈가 먼저 보여 준 것

렌즈 시장은 세 가지를 먼저 보여 주었다. 닫힌 문은 지킬 수 있어도 가격 기준은 지킬 수 없다. 캐논이 그랬다. 법은 시간을 벌어 줄 뿐 판을 되돌리지는 못한다. 니콘이 그랬다. 그리고 도전자도 가격만으로는 오래가지 못해서 결국 품질로 올라와야 한다. 빌트록스의 LAB 시리즈가 그 과정이다.

AI 시장도 승패가 갈리기보다 층이 나뉠 가능성이 크다. 최상단의 프론티어는 당분간 미국이 쥐고, 넓은 대중 구간은 중국의 오픈웨이트가 채우며, 그 사이에서 각국은 삼양처럼 자기 자리를 찾아야 한다. 한국의 LLM도 같은 질문 앞에 서 있다. 가격으로도 이름값으로도 이기기 어렵다면 무엇으로 설 것인가.

확실한 수혜자는 정해져 있다. 수백만 원을 내야 손에 넣던 F1.2 렌즈를 수십만 원에 사게 된 사진가, 그리고 프론티어에 버금가는 모델을 자기 노트북에서 돌리게 된 개발자다. 독점이 길어지면 혁신은 느려지고 가격은 오른다. 899달러짜리 렌즈 하나와 무료로 풀린 가중치 파일 하나가 그 사실을 다시 일깨웠다.

---

## 참고 자료

**카메라 렌즈**

1. PetaPixel, "Japanese Companies Shipped 10.6 Million Lenses in 2025" (2026.2.3) — https://petapixel.com/2026/02/03/japanese-companies-shipped-10-6-million-lenses-in-2025/
2. DPReview, "Lens makers back Sony's disclosure of E-mount specifications" (2011.2) — https://www.dpreview.com/articles/6617572702/makersbackemount/
3. PetaPixel, "Canon Confirms It's Going After Lens Makers for Patent Infringement" (2022.9.6) — https://petapixel.com/2022/09/06/canon-confirms-its-going-after-lens-makers-for-patent-infringement
4. PetaPixel, "Canon is Finally Letting Sigma and Tamron Make RF Mount Lenses" (2024.4.22) — https://petapixel.com/2024/04/22/canon-is-finally-letting-sigma-and-tamron-make-rf-mount-lenses
5. eefocus, "Chinese Lens Brands Rise: Challenging Japanese Giants in the Shrinking Interchangeable Lens Market" (2026.11) — https://global.eefocus.com/article/chinese-lens-brands-rise-challenging-japanese-giants-in-the-shrinking-interchangeable-lens-market.html
6. Nikon Rumors, "Rumors from China: Nikon is suing Viltrox" (2026.1.17) — https://nikonrumors.com/2026/01/17/rumors-from-china-nikon-is-suing-viltrox.aspx/
7. PetaPixel, "Sirui Becomes Ninth Member of the L-Mount Alliance" (2025.3.20) — https://petapixel.com/2025/03/20/sirui-becomes-ninth-member-of-the-l-mount-alliance/
8. Leica Camera AG, "Viltrox joins the L-Mount Alliance" 보도자료 (2025.9.1) — https://leica-camera.com/en-SG/press/viltrox-joins-l-mount-alliance
9. PetaPixel, "Viltrox LAB 135mm f/1.8 Review: This Portrait Lens is a Heavy Hitter" (2025.1.4) — https://petapixel.com/2025/01/04/viltrox-lab-135mm-f-1-8-review-this-portrait-lens-is-a-heavy-hitter
10. OpticalLimits, "Viltrox AF 135mm f/1.8 LAB FE Review" (2024.12.9) — https://opticallimits.com/sony/sony-fe-full-format/viltrox-af-135mm-f-1-8-lab-fe-review
11. PetaPixel, "Viltrox AF 35mm f/1.2 LAB Promises Pro-Level Performance At a Not-So-Pro Price" (2025.4.16) — https://petapixel.com/2025/04/16/viltrox-af-35mm-f-1-2-lab-promises-pro-level-performance-at-a-not-so-pro-price
12. CineD, "Thypoch Voyager 24-50mm f/2.8: Brand's First Autofocus Zoom Arrives for Sony E-Mount" (2026.5) — https://www.cined.com/thypoch-voyager-24-50mm-f-2-8-brands-first-autofocus-zoom-arrives-for-sony-e-mount/
13. PetaPixel, "Thypoch Voyager 24-50mm f/2.8 Review: Autofocus Zoom for a Bargain" (2026.5.28) — https://petapixel.com/2026/05/28/thypoch-voyager-24-50mm-f-2-8-review-autofocus-zoom-for-a-bargain/
14. Dustin Abbott, "Thypoch Voyager 24-50mm F2.8 Review" (2026.5) — https://dustinabbott.net/2026/05/thypoch-voyager-24-50mm-f2-8-review/
15. PetaPixel, "Nikon Files Lawsuit Against Viltrox in China Over Z-Mount Patent: Report" (2026.1.21) — https://petapixel.com/2026/01/21/nikon-files-lawsuit-against-viltrox-in-china-over-z-mount-patent-report
16. PetaPixel, "Nikon Z-Mount Drama Heats Up as Sirui and Meike Lenses Vanish" (2026.3.4) — https://petapixel.com/2026/03/04/nikon-z-mount-drama-heats-up-as-sirui-and-meike-lenses-vanish
17. PetaPixel, "Nikon Loses its Patent Lawsuit Against Viltrox" (2026.7.30) — https://petapixel.com/2026/07/30/nikon-loses-its-patent-lawsuit-against-viltrox/
18. CineD, 니콘 Z 마운트 특허 무효 결정 보도 (2026.7, 빌트록스의 어댑터 사업 출발 언급 포함) — https://www.cined.com/?p=434493
19. PetaPixel, "Thanks to Nikon, Canon's Closed RF Mount Could Be Forced Open" (2026.9.26) — https://petapixel.com/2026/09/26/thanks-to-nikon-canons-closed-rf-mount-could-be-forced-open/
20. PetaPixel, "Canon RF 45mm f/1.2 Shows Fast Apertures Don't Always Break the Bank" (2025.11.5) — https://petapixel.com/2025/11/05/canon-rf-45mm-f-1-2-shows-fast-apertures-dont-always-break-the-bank
21. TechRadar, "Forget cheap Chinese lenses – Canon just launched a surprisingly affordable f/1.2 prime of its own" (2025.11) — https://www.techradar.com/cameras/camera-lenses/forget-cheap-chinese-lenses-canon-just-launched-a-surprisingly-affordable-f-1-2-prime-of-its-own
22. Digital Camera World, "Third-party camera lenses are having a moment. Tamron plans to nearly double the new launches for 2026" (2026.2) — https://www.digitalcameraworld.com/cameras/lenses/third-party-camera-lenses-are-having-a-moment-tamron-plans-to-nearly-double-the-new-launches-for-2026-and-across-four-mounts
23. PetaPixel, "Sony Is Officially Trying to Buy Tamron" (2026.7.30) — https://petapixel.com/2026/07/30/sony-is-officially-trying-to-acquire-tamron/
24. Sigma, "Sigma Announces 85mm F1.2 DG | Art" 보도자료 (2026.9.8) — https://press.sigmaphoto.com/product/09/sigma-announces-85mm-f1-2-dg-art/
25. Nikon, "NIKKOR Z 120-300mm f/2.8 TC VR S" 보도자료 (2026.10.29) — https://www.nikonusa.com/press-room/NIKKOR-Z-120-300mm
26. PetaPixel, "Samyang and Schneider-Kreuznach Complete Their Compact f/2.8 Holy Trinity" (2026.6.25) — https://petapixel.com/2026/06/25/samyang-and-schneider-kreuznach-complete-their-compact-f-2-8-holy-trinity/
27. PetaPixel, "Samyang Is Developing a 200mm f/1.8" (2026.3.6) — https://petapixel.com/2026/03/06/samyang-is-developing-a-200mm-f-1-8/

**인공지능**

1. Fortune, "OpenAI launches its first open model in years" (2025.8.5) — https://fortune.com/2025/08/05/openai-launches-open-source-llm-ai-model-gpt-oss-120b-deepseek/
2. Business Insider(AOL 전재), "Sam Altman says there was a big reason OpenAI released its open-weight models" (2025.8) — https://www.aol.com/sam-altman-says-big-reason-043217528.html
3. Hugging Face, "State of Open Source on Hugging Face: Spring 2026" — https://huggingface.co/blog/huggingface/state-of-os-hf-spring-2026
4. The New Stack, "China is winning the open source AI race — but a US company still controls everything underneath" (2026.3.20) — https://thenewstack.io/china-leads-open-ai-models/
5. OpenAI Global Affairs, "DeepSeek at 1" (2026.1) — https://openaiglobalaffairs.substack.com/p/deepseek-at-1
6. The Decoder, "Chinese AI models regularly pass 30 percent on OpenRouter as cost gap widens" (2026.7, CNBC 보도 인용) — https://the-decoder.com/chinese-ai-models-regularly-pass-30-percent-on-openrouter-as-cost-gap-widens/
7. Stanford HAI, "The 2026 AI Index Report" (2026.4) — https://hai.stanford.edu/ai-index/2026-ai-index-report
8. Anthropic, "Detecting and preventing distillation attacks" (2026.2.23) — https://www.anthropic.com/news/detecting-and-preventing-distillation-attacks
9. Just Security, "From Diagnosis to Deterrence: The Emerging U.S. Response to Adversarial Distillation" (2026.5) — https://www.justsecurity.org/137498/diagnosis-deterrence-us-response-distillation/
10. AP(Boston Globe 게재), "Cheaper, open and intelligent: Chinese AI models gain ground, as they make inroads in the US" (2026.7.26) — https://www.bostonglobe.com/2026/07/26/world/chinese-ai-models-gain-ground-as-they-make-inroads-in-the-us/
11. U.S.-China Economic and Security Review Commission, 2026 Annual Report, Chapter 8 "Silicon to Sovereignty" (2026.11) — https://www.uscc.gov/sites/default/files/2026-11/Chapter_8--Silicon_to_Sovereignty_Chinas_Bid_to_Control_the_AI_Tech_Stack.pdf
12. NVIDIA, Form 10-K (FY2026) — https://www.sec.gov/Archives/edgar/data/1045810/000104581026000021/nvda-20260125.htm
13. TechCrunch, "US tightens AI chip export controls to deter Chinese companies from accessing compute remotely" (2026.11.16) — https://techcrunch.com/2026/11/16/us-tightens-ai-chip-export-controls-to-deter-chinese-companies-from-accessing-compute-remotely/
14. BankInfoSecurity, "US Lifts Export Curbs on Anthropic AI Models" (2026.7.1) — https://www.bankinfosecurity.com/us-lifts-export-curbs-on-anthropic-ai-models-a-32123
15. NIST, "CAISI Evaluation of DeepSeek AI Models Finds Shortcomings and Risks" (2025.9.30) — https://www.nist.gov/node/1898176
16. TechRepublic, "OpenAI Launches GPT-OSS, Its First 'Open' AI Models Since 2019" (2025.8.6) — https://www.techrepublic.com/article/news-openai-open-ai-models/

---

**일러두기**

- 가격은 발표 시점의 미국 권장가이며, 원화는 1달러 1,345원으로 어림한 값이다.
- 오픈라우터 수치는 한 중개 플랫폼의 토큰 라우팅 비중이며 세계 시장 점유율이 아니다.
- 니콘과 빌트록스의 분쟁은 니콘의 불복 가능성이 남아 있어 확정된 결론이 아니다.
- 마운트의 역사(1장 앞부분)와 가중치 자체 호스팅에 관한 서술은 필자의 일반 지식에 따랐다.
