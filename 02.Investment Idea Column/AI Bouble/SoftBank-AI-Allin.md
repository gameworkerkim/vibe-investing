# [칼럼] 손정의의 AI 올인과 OpenAI의 미래

2026년 12월 9일 · Dennis Kim

## 시장은 가장 힘들 때 유동성을 거두어간다

시장에는 오래된 격언이 있다. **시장은 가장 힘들 때 유동성을 거두어간다.** 2026년 12월의 소프트뱅크 그룹이 그 오랜 격언의 문장 한가운데 서 있다.

12월 5일 도쿄 시장에서 소프트뱅크의 5년물 CDS 프리미엄은 약 585bp까지 올랐다. 2009년 8월 이후 17년 만의 최고치다. 시장을 흔든 방아쇠는 소프트뱅크 자신이 아니라 OpenAI였다. 매출 성장이 둔화됐다는 보도가 나오자, 채권시장이 손정의 회장의 가장 큰 베팅에 먼저 값을 매기기 시작했다.

이 칼럼의 결론은 세 문장이다. 소프트뱅크는 망하지 않는다. 다만 투자 자산을 현금화하고 포지션을 조정해야 한다. 그리고 어떤 확신에서 나왔든, 올인은 전략이 아니라 리스크다.

![인포그래픽 1. 한눈에 보는 핵심 숫자](images/infographic-01-key-numbers.png)

*인포그래픽 1. 한눈에 보는 핵심 숫자*

## 채권시장이 먼저 공포에 값을 매겼다

주식보다 채권이 먼저, 그리고 더 크게 반응했다. 숫자부터 본다.

**[표 1] 소프트뱅크 주요 위험 지표**

| 지표 | 수치 | 시점 | 비고 |
| --- | --- | --- | --- |
| 5년물 CDS 프리미엄 | 약 585bp | 12월 5일 | 2009년 8월 이후 최고. 11월 6일 466bp, 11월 25일 500bp 돌파 |
| 2033년 만기 개인용 엔화채 가산금리 | 약 236bp | 12월 4일 | 9월 발행 이후 최대. 표면금리 4.75% |
| 소프트뱅크 주가 | 6월 고점 대비 약 -60% | 12월 초 | 블룸버그 집계 |
| Arm 주가 | 173.82달러 | 12월 2일 종가 | 9월 말 대비 -40%, 연중 고점 대비 -62%. 12월 4일 10% 추가 하락 |
| Arm 담보 마진론 | 약 248억 달러 | 9월 말 | 한도 250억 달러. 보유 Arm 주식 6주 중 약 5주가 담보 |
| LTV, 회사 공시 | 15.9% | 9월 말 | 정책은 평시 25% 미만, 비상시 상한 35% |
| LTV, 베어 케이브 추정 | 약 23% | 12월 초 | 회사 산식에 Arm 하락과 OpenAI 100억 달러 납입 반영 |
| LTV, 마진론 포함 (베어 케이브 추정) | 약 29% | 12월 초 | 주식 담보 대출까지 부채로 계산한 경우 |
| LTV, S&P 추정 | 30% 초과 | 11월 | 마진론을 부채로 계산. 35%가 등급 하향 검토선 |

출처: [Bloomberg](https://finance.yahoo.com/technology/ai/articles/softbank-credit-risk-hits-highest-015016377.html), [소프트뱅크그룹 2분기 재무 설명자료](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/investor-finance_q2fy2026_01_en.pdf), [Hunterbrook](https://hntrbrk.com/investigations/arm), [economy.ac](https://economy.ac/news/2026/11/202611300671)

> **LTV 숫자를 읽는 법.** 15.9%와 23%는 회사 산식이다. 주식 담보 대출 같은 자산담보금융을 부채와 보유자산 양쪽에서 빼고 계산한다. 29%는 그 대출을 빼지 않고 부채에 그대로 넣은 값이다. S&P는 자체 기준으로 마진론을 부채로 보며, 세부 산식은 이 글에서 확인하지 못했다. 23%와 29%는 Arm 공매도 측 보고서에 인용된 추정이어서, 표 2에서 회사 공시 수치만으로 따로 검산했다. 같은 방식으로 마진론을 부채에 넣어 보면 Arm 174달러에서 약 29%가 나온다.

![인포그래픽 2. 소프트뱅크 5년물 CDS 프리미엄 추이](images/infographic-02-cds-trend.png)

*인포그래픽 2. 소프트뱅크 5년물 CDS 프리미엄 추이*

CDS 585bp를 회수율 40% 가정으로 단순 환산하면 5년 누적 부도 확률은 약 39%다. 다만 이 숫자는 위험중립 확률이다. 유동성 프리미엄과 헤지 수요가 섞인 보험료이지, 실제 부도 확률의 예측치가 아니다.

문제의 본질은 구조에 있다. 9월 말 보유자산 71.1조 엔 가운데 Arm이 54%, OpenAI가 21%였다. 자산의 4분의 3이 같은 AI 팩터에 묶여 있고, 그중 Arm은 투자자산이면서 동시에 대출의 담보다. 베팅이 흔들리면 담보도 같이 흔들린다.

![인포그래픽 3. 보유자산 구성과 담보의 순환 고리](images/infographic-03-assets-loop.png)

*인포그래픽 3. 보유자산 구성과 담보의 순환 고리*

공시 수치로 직접 재계산해 보았다. 9월 말 조정 순부채 11.3조 엔에 10월 OpenAI 납입분 100억 달러를 더하고, 다른 자산과 환율(달러당 157엔)은 그대로 둔 채 Arm 주가만 움직였다.

**[표 2] Arm 주가별 추정 LTV (필자 계산)**

| Arm 주가 | 추정 LTV |
| --- | --- |
| 약 290달러 (9월 말, 공시 평가액에서 역산) | 15.9% (공시) |
| 174달러 | 약 23% |
| 160달러 | 약 24% |
| 144달러 | 약 25% |
| 120달러 | 약 27% |

> **계산 방법.** LTV = 조정 순부채 ÷ 보유자산 가치
> - 조정 순부채: 9월 말 11.30조 엔 + 10월 OpenAI 납입 100억 달러(약 1.57조 엔) = 약 12.87조 엔
> - 보유자산 가치: Arm(약 9.23억 주 × 주가 × 157.1엔 − 마진론 약 3.90조 엔) + OpenAI(9월 말 약 14.9조 엔 + 납입분 1.57조 엔) + 기타 약 18.0조 엔
> - OpenAI 납입: 재원이 보유 현금이든 차입이든 순부채는 같은 폭으로 늘고, 납입액만큼 OpenAI 자산도 늘어난다고 보았다.
> - 고정한 것: 환율, OpenAI 평가액, 마진론 잔액, 기타 자산의 가치. 실제로는 모두 함께 움직인다.
>
> 따라서 이 표는 Arm 주가 하나에 대한 민감도 분석이지, 회사가 발표할 공식 LTV의 예측이 아니다.

![인포그래픽 4. Arm 주가와 LTV 민감도](images/infographic-04-ltv-sensitivity.png)

*인포그래픽 4. Arm 주가와 LTV 민감도*

Arm이 10달러 내릴 때마다 LTV는 약 0.7%p 오른다. 평시 상한 25%에 닿는 가격은 144달러 안팎이다. 게다가 Arm은 소프트뱅크가 86%를 쥐고 있어 유통 물량이 14% 남짓이다. 담보가치를 정하는 가격이 얇은 유통주식에서 만들어진다는 뜻이다.

여기에 공매도 리포트가 겹쳤다. 헌터브룩은 소프트뱅크가 관계사 거래로 Arm의 실적을 떠받친다고 주장했다. 헌터브룩은 Arm 공매도 포지션을 밝혔고, Arm과 소프트뱅크는 주장을 반박했다. 이만한 규모의 투자지주회사가 공매도의 표적이 됐다는 사실은, 그만큼 소프트뱅크에 대한 시장의 신뢰가 흔들리고 있다는 신호이기도 하다.

## 소프트뱅크는 망하지 않는다, 다만 팔아야 한다

소프트뱅크가 당장 지급불능에 빠질 가능성은 낮다. 9월 말 회사가 제시한 현금 포지션은 5.0조 엔(약 320억 달러)이고, 향후 2년간 회사채 상환액은 약 1.6조 엔(약 100억 달러)이다. 2027년 3월 만기였던 400억 달러 브리지론은 9월 30일에 6개월 앞당겨 전액 상환했다.

그렇다고 숫자가 편안한 것은 아니다. 현금 포지션은 회사가 정의한 지표로, 현금성 자산뿐 아니라 미사용 신용한도까지 포함한다. 곧바로 쓸 수 있는 현금과 같은 뜻이 아니다. 베어 케이브는 미사용 신용한도와 10월 OpenAI 납입분을 빼면 실제 가용 현금이 약 183억 달러라고 추정한다. 헌터브룩은 대출까지 포함한 2028년 9월까지의 상환 일정을 약 448억 달러로 본다. 7\~9월 금융비용은 4,619억 엔으로 1년 전의 2.6배였고, 9월에 찍은 달러채의 표면금리는 9.75%다.

담보의 성격도 구분해야 한다. Arm 마진론은 주식 자체가 담보여서, 주가가 내리면 추가 담보나 상환 요구로 이어질 수 있다. OpenAI 지분을 활용해 빌린 약 98억 달러는 만기 2년에 소프트뱅크그룹이 보증을 선 대출이다. 비상장 지분이라 매일의 시가 압박은 덜하지만, 위험이 담보에 갇혀 있지 않고 그룹 전체의 재무제표로 넘어와 있다.

![인포그래픽 5. 현금과 상환 부담 비교](images/infographic-05-cash-vs-repayment.png)

*인포그래픽 5. 현금과 상환 부담 비교*

그래서 이것은 생존의 문제가 아니라 비용과 담보의 문제다. 소프트뱅크가 망하지 않는 이유는 현금이 많아서가 아니라 시장에 즉시 팔 수 있는 자산이 있어서다. Arm과 OpenAI를 뺀 나머지 자산만 해도 9월 말 기준 약 18조 엔으로, 조정 순부채 11.3조 엔을 웃돈다. 회사 산식으로는 12월 초 추정치도 아직 평시 기준 25% 아래다. 유동성 압박이 커지는 것과 지급불능에 빠지는 것은 다른 이야기다.

선례도 있다. 2020년 3월 주가가 반 토막 나자 손 회장은 최대 4.5조 엔의 자산을 현금화해 자사주를 사고 부채를 줄이겠다고 발표했다. 주가는 그날 19% 올랐다. 그때 판 것은 알리바바, T모바일, 통신 자회사 지분이었다. 가장 아끼던 자산을 내놓고 손정의 회장은 자본 시장에서 살아남았다.

이번에도 방향은 같다. 고토 요시미쓰 CFO는 11월 10일 현재를 단기적인 방어 모드라고 표현했다. 12월 말까지 LTV를 안전한 수준으로 유지할 조치를 취하겠다고 했고, 수단으로 자산담보금융과 자산 현금화를 들었다. 신규 투자를 늦추는 것이 더 효과적일 수 있다고도 했다.

지금 소프트뱅크가 고민하는 3가지 재무적 안정화 수단의 무게는 같지 않다. 자산담보금융은 당장의 유동성을 확보하고 회사 산식의 LTV 부담도 덜어 주지만, S&P 산식에서는 부채로 남고 담보 처분과 만기의 위험도 그대로다. 이름이 바뀐 차입이지, 경제적 실질에서 부채 위험을 없애는 수단은 아니다. 실제로 리스크를 줄이는 것은 자산 매각과 투자 감속, 두 가지뿐이다. 투자 자산을 현금화하고 포지션을 줄이는 것은 패배가 아니라 다음 판에 더 큰 배팅을 하기 위한 전략, 입장료다.

출처: [소프트뱅크그룹 2분기 재무 설명자료](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/investor-finance_q2fy2026_01_en.pdf), [2분기 콘퍼런스콜 Q&A](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/earnings-conference-call_q2fy2026_01_en.pdf), [Hunterbrook](https://hntrbrk.com/investigations/arm), [economy.ac](https://economy.ac/news/2026/11/202611300671), [소프트뱅크그룹 2020년 3월 발표](https://group.softbank/en/news/press/20200323), [Reuters(2020)](https://www.cnbc.com/2020/03/23/softbank-to-raise-41-billion-to-expand-share-buyback-cut-debt.html)

## 알리바바와 야후, 그리고 비전펀드의 성적표

손정의의 확신에는 근거가 있다. 1990년대 중반 야후에 투자했고, 닷컴 정점이던 2000년에 그 지분 가치는 300억 달러를 넘었다. 같은 해 알리바바에 넣은 2,000만 달러는 2020년 정점에 2,000억 달러 이상으로 불어났다. 벤처 투자 역사에서 가장 성공한 베팅으로 꼽힌다.

같은 사람이 가장 큰 손실의 기록도 갖고 있다. 닷컴 붕괴 때 소프트뱅크 주가는 두 달 만에 75%, 2000년 말까지 93% 빠졌다. 손 회장 개인 자산 약 700억 달러가 사라졌고, 회사는 파산 직전까지 갔다.

대형 펀드의 성적도 좋지 않았다. 2017년 1,000억 달러로 출범한 비전펀드는 위워크와 우버에서 큰 손실을 냈다. 기업가치 470억 달러까지 끌어올렸던 위워크는 2023년 11월 파산보호를 신청했다. 2022년 3월 결산에서 비전펀드 부문은 2.64조 엔 손실을 냈고, 이듬해에는 약 320억 달러로 손실 기록을 다시 썼다.

![인포그래픽 6. 손정의 투자 연대기](images/infographic-06-son-timeline.png)

*인포그래픽 6. 손정의 투자 연대기*

퀀트의 눈으로 보면 이 이력은 멱법칙의 교과서다. 한 건의 알리바바가 수백 건의 실패를 덮었다. 그런데 멱법칙은 작은 돈을 여러 곳에 뿌릴 때 작동한다. 알리바바는 2,000만 달러짜리 작은 베팅이었다. 2000년 2월 약 1,800억 달러까지 올랐던 소프트뱅크 시가총액의 0.01% 남짓이다. OpenAI는 10월 납입까지 실제로 집행한 누적 금액만 646억 달러이고, 상당 부분이 차입이며, 소프트뱅크 보유자산의 21%에 달한다. 망하면 크게 망하는 판에 판돈을 올린 것이다.

![인포그래픽 7. 베팅 사이즈 비교: 알리바바와 OpenAI](images/infographic-07-bet-size.png)

*인포그래픽 7. 베팅 사이즈 비교: 알리바바와 OpenAI*

확신의 크기는 같을지 몰라도 베팅의 크기가 다르다. 켈리 기준이 말하는 바는 단순하다. 우위가 있어도 베팅이 지나치게 크면 장기 기대 성장률은 오히려 떨어지고 파산 확률은 올라간다. 알리바바의 기억은 방향에 대한 근거일 수는 있어도 사이즈에 대한 근거는 아니다.

출처: [Bloomberg(2017)](https://www.bloomberg.com/news/articles/2017-10-11/how-softbank-s-son-bounced-back-after-the-dot-com-crash), [Fortune(2024)](https://fortune.com/asia/2024/09/17/softbank-masayoshi-son-alok-sama-morgan-stanley-money-trap-book-excerpt/), [Fortune(2025)](https://fortune.com/asia/2025/04/01/masayoshi-son-softbank-openai-trump/), [Fortune(2023)](https://fortune.com/2023/11/07/wework-bankruptcy-unicorns-venture-capital-softbank-masayoshi-son-billionaire/), [Bloomberg(2022)](https://news.yahoo.com/softbank-vision-fund-posts-record-061115224.html), [Japan Times(2023)](https://www.japantimes.co.jp/business/2023/11/08/companies/softbank-masayoshi-son-wework/), [Celebrity Net Worth](https://www.celebritynetworth.com/articles/entertainment-articles/meet-the-man-who-lost-the-most-money-in-human-history/)

## OpenAI의 미래, 2027년은 증명의 해다

2027년은 인공지능이 돈을 벌 수 있다는 것을 증명해야 하는 시장이다. 지난 3년 동안 시장은 가능성에 값을 매겼다. 사용자 수, 모델 성능, 설비투자 규모가 주가를 움직였다. 이제 질문이 바뀌었다. 얼마나 쓸 수 있느냐가 아니라 적자에서 흑자로 얼마를 버느냐다.

OpenAI의 현재 위치는 다음과 같다.

**[표 3] OpenAI 재무 현황**

| 항목 | 수치 | 비고 |
| --- | --- | --- |
| 연환산 매출(ARR) | 약 500억 달러 | 11월 말. 9월 말과 같은 수준, 내부 4분기 전망보다 약 20% 낮음 |
| 신규 라운드 목표 | 최대 200억 달러 | 9월 목표 300억 달러에서 축소. 11월 6일까지 110억 달러 확보 |
| 라운드 기업가치 | 1.25조 달러 | 당초 1.4조 달러 이상. 3월 라운드는 8,520억 달러 |
| 올해 현금 소진 전망 | 450억 달러 | 기존 전망보다 약 80% 많음 |
| 3분기 영업손실 | 135억 달러 | 주식보상비용 포함 |
| 경영진 매출 전망 | 2026년 350억 달러, 2027년 1,050억 달러 | 1년에 3배 |
| 기업공개 | 2027년으로 연기 | 당초 2026년 계획 |

출처: [WSJ·FT 보도 인용(PYMNTS)](https://www.pymnts.com/news/artificial-intelligence/2026/openai-annualized-revenue-stalls-50-billion-dollars-before-potential-ipo/), [Baystreet(Yahoo Finance)](https://finance.yahoo.com/technology/ai/articles/openai-cuts-valuation-close-20-141000609.html), [economy.ac](https://economy.ac/news/2026/11/202611300671), [tbreak](https://tbreak.com/openai-revenue-stalls-below-target/)

이 표에서 가장 중요한 줄은 매출 전망이다. 연환산 매출이 500억 달러에서 두 달째 멈춘 회사가 2027년 매출 1,050억 달러를 약속하고 있다. 1.25조 달러라는 기업가치는 ARR의 25배이고, 그 배수는 3배 성장이 실현된다는 전제 위에 서 있다.

연환산 매출은 회계상 매출이 아니다. 지금의 유료 구독과 최근 사용량을 1년 치로 환산한 내부 지표다. 그래서 ARR의 정체가 곧 AI 수요의 한계를 뜻하지는 않는다. 정작 봐야 할 것은 그 매출을 만드는 데 드는 컴퓨팅 비용이다. 올해 현금 소진 전망 450억 달러는 ARR과 맞먹는 규모다. 이 글이 확인한 자료에는 매출총이익률과 추론 원가가 없다. 상장 신고서가 공개되면 가장 먼저 볼 숫자다.

![인포그래픽 8. OpenAI의 증명 과제: 매출과 약속 사이의 간격](images/infographic-08-openai-revenue-gap.png)

*인포그래픽 8. OpenAI의 증명 과제: 매출과 약속 사이의 간격*

비관할 이유만 있는 것은 아니다. 주간 사용자는 12억 명, 유료 사용자는 1억 명에 가깝다. 출시 1년이 안 된 광고 사업은 연환산 30억 달러까지 매출이 치고 올라왔다. OpenAI는 이 기술의 경제적 잠재력이 아직 초기 단계라고 말한다. 맞는 말일 수 있다. 문제는 초기 단계라는 말과 1.25조 달러라는 가격이 동시에 성립하기 어렵다는 점이다.

공개시장의 가격표도 생겼다. 경쟁사 Anthropic은 11월 19일 나스닥에 상장했다. 공모가 83달러, 시초가 111.50달러였던 주가는 11월 24일 공모가 아래로 내려갔다. AI 랩의 가치를 매일 다시 매기는 시장이 열렸고, 비상장 라운드의 숫자는 이제 그 가격과 비교된다.

소프트뱅크에 OpenAI는 이중의 변수다. OpenAI는 비상장이므로 보유자산의 21%가 시가가 아니라 평가가다. 라운드가 1.25조 달러에 마감되면 3월 가격보다 높으니 장부상 자산가치는 오히려 오른다. 마감에 실패하거나 가격을 더 낮추면 LTV의 분모가 흔들린다. 손정의의 재무제표는 샘 올트먼의 자금조달 일정에 연동되어 있다.

## 1억 사용자까지 걸린 기간, 상용화의 기간

기술이 대중에게 퍼지는 속도는 갈수록 빨라졌다. 다만 아래 수치는 사용자 수, 월간 활성 사용자, 생산량처럼 기준이 서로 달라서, 엄밀한 비교가 아니라 확산 속도를 가늠하는 보조 자료로 읽어야 한다.

**[표 4] 기술·서비스별 1억 사용자 도달 기간**

| 기술/서비스 | 1억 고객·사용자 달성까지 걸린 기간 | 비고 |
| --- | --- | --- |
| 인터넷 | 약 7년 | 월드 와이드 웹(WWW)이 1억 사용자를 확보하는 데 걸린 기간으로 가장 널리 인용됨. |
| 유튜브 | 18개월 \~ 4년 1개월 | 측정 기준에 따라 차이가 큼. "18개월"은 초기 급성장기(월간 사용자 기준)로, "4년 1개월"은 보다 포괄적인 사용자 확보 기준으로 보임. |
| CD 플레이어 | 약 6\~7년 (추정) | 1982년 첫 상용화 이후, CD 생산량이 1988년에 연간 1억 장을 돌파한 기록이 있으나, 플레이어 자체의 누적 1억 대 달성 시점은 공식적으로 명확하지 않음. |
| ChatGPT | 약 2개월 | 2022년 11월 30일 출시, 2023년 1월 월간 활성 사용자 1억 명 도달로 추정(UBS·Similarweb). 유료 사용자는 2026년 12월 현재 1억 명에 근접. |
| Claude (Anthropic) | 공식 자료 없음 (3년 이내로 추정) | 2023년 3월 14일 출시. Anthropic은 상장 신고서(S-1)에서도 사용자 수를 공개하지 않음. Sensor Tower가 2026년 5월 월간 사용자를 2억 4,500만 명으로 추정해 그 이전에 1억 명을 넘은 것으로 보이나, 도달 시점은 특정하기 어려움. |

출처(ChatGPT·Claude): [Reuters(2023)](https://finance.yahoo.com/news/1-chatgpt-sets-record-fastest-051929384.html), [PYMNTS](https://www.pymnts.com/news/artificial-intelligence/2026/openai-annualized-revenue-stalls-50-billion-dollars-before-potential-ipo/), [Baby Love Growth](https://www.babylovegrowth.ai/en/blog/claude-statistics)

![인포그래픽 9. 1억 사용자까지 걸린 시간](images/infographic-13-time-to-100m.png)

*인포그래픽 9. 1억 사용자까지 걸린 시간*

확산 속도만 보면 AI는 역사상 가장 빠르게 퍼진 기술이다. 그러나 사용자가 느는 것과 돈을 버는 것은 별개의 문제다. ChatGPT의 주간 사용자는 12억 명이지만 유료 사용자는 1억 명 남짓으로, 열두 명 중 한 명꼴이다.

인터넷 서비스는 사용자 한 명이 늘 때 드는 추가 비용이 0에 가까웠다. AI는 질문 하나마다 연산 비용이 든다. 규모가 커질수록 단가가 내려가는 규모의 경제는 분명히 커지고 있다. 문제는 그 규모에 도달하려면 먼저 치러야 하는 투자 금액이 거대하다는 점이다. 그래서 사용자가 늘어나는 동안 적자도 함께 커진다. OpenAI는 연환산 매출이 500억 달러에 이른 해에 현금 450억 달러를 태울 전망이고, 2026\~2030년에 쓸 돈과 들어올 돈의 격차를 2,780억 달러로 보고 있다.

이 구조는 승자 독식으로 이어진다. 거대한 고정 투자를 감당하고 그 위에 사용자를 가장 많이 올린 쪽의 단가가 가장 낮아지기 때문이다. Sensor Tower 추정으로 2026년 5월 월간 사용자는 ChatGPT가 11억 명 이상, Gemini가 6억 6,200만 명, Claude가 2억 4,500만 명이다. 사용자는 이미 상위 몇 곳에 몰려 있다. 승자 독식의 시장에서는 2등의 투자가 보상받기 어렵고, 그래서 누구도 먼저 투자를 멈추지 못한다.

손정의의 올인은 이 승자 독식의 논리에 건 베팅이다. 논리 자체는 틀리지 않았을 수 있다. 다만 승자가 가려지기까지 적자는 계속 커지고, 그 시간을 버티는 비용은 투자자가 낸다. 1억 사용자까지 두 달이 걸린 기술이라도, 투자금을 회수하는 데는 훨씬 긴 시간이 필요하다.

출처: [PYMNTS](https://www.pymnts.com/news/artificial-intelligence/2026/openai-annualized-revenue-stalls-50-billion-dollars-before-potential-ipo/), [economy.ac](https://economy.ac/news/2026/11/202611300671), [Baby Love Growth(Sensor Tower 추정 인용)](https://www.babylovegrowth.ai/en/blog/claude-statistics)

## 닷컴 버블의 시간표, 고점 회복까지 15년

버블 논쟁에서 가장 과소평가되는 변수는 시간이다. 나스닥 종합지수는 2000년 3월 10일 5,048.62로 고점을 찍었다. 2002년 10월 9일 1,114까지 78% 떨어졌고, 그 고점을 종가로 다시 넘은 날은 2015년 4월 23일이다. 15년 1개월 13일이 걸렸다.

![인포그래픽 10. 나스닥 종합지수, 고점에서 회복까지 15년](images/infographic-09-nasdaq-15-years.png)

*인포그래픽 10. 나스닥 종합지수, 고점에서 회복까지 15년*

중요한 것은 인터넷이 실패해서 15년이 걸린 게 아니라는 점이다. 인터넷은 약속한 것보다 더 크게 성공했다. 기술의 방향은 맞았고 가격만 틀렸다. 2000년 고점에서 마이크로소프트와 시스코 같은 우량주를 산 투자자도 본전까지 10년 넘게 기다려야 했다.

지금이 버블의 초입인지, 조정을 거친 뒤 더 이어질 버블인지는 아무도 모른다. 닷컴 때와 달리 OpenAI에는 연 500억 달러 규모의 실제 매출이 있다. 그러나 2000년의 교훈은 매출의 유무가 아니라 기간의 불일치에 있다. 기술이 옳다는 것이 증명되는 시간과 레버리지가 버틸 수 있는 시간은 서로 다른 시계로 흐른다.

소프트뱅크가 OpenAI 지분을 활용해 빌린 대출은 만기 2년이다. 2033년 만기 개인용 회사채는 7년이다. 나스닥의 회복은 15년이었다. 빌린 돈의 만기와 투자가 결실을 맺는 시간 사이에 이만한 간격이 있다. 만기 불일치가 일어나도 이상하지 않다.

![인포그래픽 11. 기간의 불일치: 빚의 시계와 회복의 시계](images/infographic-10-maturity-mismatch.png)

*인포그래픽 11. 기간의 불일치: 빚의 시계와 회복의 시계*

출처: [AP(2015)](https://www.ktvu.com/news/nasdaq-sets-record-high-15-years-after-dot-com-bubble), [Reuters(2015)](https://fortune.com/2015/04/23/nasdaq-supasses-internet-bubble-peak-to-set-new-record/), [Fox Business](https://www.foxbusiness.com/markets/milestones-for-the-nasdaq-composite)

## 알파고의 봄에 엔비디아를 샀다면

2016년 3월 이세돌 9단과 알파고가 서울에서 다섯 판을 두었다. 그 대국을 보고 AI의 미래를 확신해 엔비디아 주식을 샀다고 해 보자. 주식분할을 반영한 당시 주가는 약 0.8달러였고, 2026년 12월 4일 종가는 138.81달러다. 약 170배다.

결과만 보면 세상에서 가장 쉬운 투자다. 나스닥의 변동성, 엔비디아 주식의 변동성의 역사를 보면 이야기가 달라진다.

**[표 5] 엔비디아 주가의 주요 하락 국면**

| 시기 | 고점 대비 하락 폭 |
| --- | --- |
| 2018년 10\~12월 | -56% |
| 2020년 2\~3월 | -38% |
| 2021년 11월\~2022년 10월 | -66% |
| 2025년 1\~4월 | -37% |
| 2026년 10\~11월 | -48% |

출처: [Motley Fool](https://aol.com/nvidia-stock-dropped-35-high-081500987.html), [ChartingLens](https://chartinglens.com/blog/nvidia-stock-drawdowns-history), [Beinsure](https://beinsure.com/news/nvidia-nvda-stock-price-prediction-valuation-earnings-political-risks/). 2016년 3월 주가는 분할 조정 근사치.

![인포그래픽 12. 170배로 가는 길의 다섯 번의 폭락](images/infographic-11-nvidia-drawdowns.png)

*인포그래픽 12. 170배로 가는 길의 다섯 번의 폭락*

10년 동안 다섯 번, 자산의 3분의 1 이상이 사라졌다. 그중 두 번은 절반 넘게 사라졌다. 170배는 그 다섯 번을 모두 견딘 사람에게만 돌아갔다. 등락을 견디는 것은 보통 일이 아니었을 것이다.

손정의 회장도 견디지 못했다. 비전펀드는 2017년 엔비디아 지분을 대량으로 샀다가 2018년 10월 시작된 급락 국면에서 전량 처분했다. 소프트뱅크는 2025년에도 다시 쌓은 엔비디아 지분을 모두 팔아 OpenAI 투자 재원으로 돌렸다. AI 시대의 가장 확실한 승자를 누구보다 먼저 알아본 투자자가 그 주식을 두 번 팔았다.

여기서 레버리지의 의미가 드러난다. 자기 돈으로 산 투자자는 -66%를 버티기만 하면 된다. 담보대출로 산 투자자는 하락 폭이 일정 수준을 넘으면 추가 담보나 상환을 요구받고, 응하지 못하면 버틸 권리를 잃는다. 그 기준은 담보비율과 계약 조건에 따라 다르다. 레버리지는 변동성을 파산 확률로 바꾼다. 방향을 맞히고도 차입 규모가 크면, 시장이 단기나 중기에 폭락할 때 마진 콜을 맞는다. 가지고 있는 주식이 강제 청산되는 것이다.

## 맺으며: 올인은 전략이 아니라 리스크다

손정의의 방향이 틀렸다고 말하려는 것이 아니다. AI 수요는 실재하고 OpenAI의 매출도 실재한다. 문제는 방향이 아니라 사이즈와 구조다. 보유자산의 4분의 3을 하나의 팩터에 싣고 그 자산을 담보로 다시 빌리면, 방향이 맞아도 경로에서 탈락할 수 있다.

시장은 가장 힘들 때 유동성을 거두어간다. CDS가 오르면 조달 비용이 오르고, 주가가 내리면 담보가치가 내리고, 그 둘이 다시 서로를 밀어낸다. 유동성은 필요 없을 때 넘치고 필요할 때 사라진다. 그래서 유동성은 빌려 쓰는 것이 아니라 미리 쌓아 두는 것이다.

소프트뱅크는 이번에도 살아남을 가능성이 높다. 2000년에도 2020년에도 살아남았고, 방식은 매번 같았다. 팔았다. 이번에도 답은 투자 자산의 현금화와 포지션 조정이다. 그것이 늦어질수록 시장이 대신 값을 매긴다. 공포에 질린 시장이 매기는 값은 냉정하다.

앞으로 지켜볼 신호는 다섯 가지로 정리할 수 있다.

- 12월 말 소프트뱅크의 LTV 대책이 자산 매각인지, 추가 담보 차입인지
- Arm 주가 144달러 안팎과 CDS 600bp 선
- OpenAI의 200억 달러 라운드가 마감되는지, 어떤 가격에 마감되는지
- 2027년 상반기 OpenAI의 연환산 매출이 500억 달러를 벗어나는지
- S&P의 등급 조치. 기준선은 LTV 35%

![인포그래픽 13. 앞으로 지켜볼 다섯 가지 신호](images/infographic-12-five-signals.png)

*인포그래픽 13. 앞으로 지켜볼 다섯 가지 신호*

필자는 인공지능의 미래를 믿는다. 다만 기술이 퍼지는 시간, 사용자가 이익으로 바뀌는 시간, 투자금을 회수하는 시간은 서로 다르다. 문제는 그 마지막 시간을 재무구조가 버틸 수 있느냐다. 지금이 버블의 초입인지, 조정을 거쳐 더 이어질 버블인지는 알 수 없다. 모를 때 투자자가 통제할 수 있는 변수는 하나, 포지션의 크기다. 틀려도 살아남는 크기로 베팅한 사람만 맞았을 때의 과실을 가져간다.

*이 글은 특정 종목의 매수나 매도를 권하지 않는다. 숫자는 2026년 12월 8일까지 공개된 자료를 따랐다.*

## 참고 자료

- [SoftBank Credit Risk Hits Highest Since 2009 on OpenAI Concerns](https://finance.yahoo.com/technology/ai/articles/softbank-credit-risk-hits-highest-015016377.html), Bloomberg, 2026년 12월 6일
- [Earnings Results for the Six-month Period Ended September 30, 2026, Investor Briefing (Finance)](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/investor-finance_q2fy2026_01_en.pdf), 소프트뱅크그룹
- [Q2 FY2026 Global Conference Call Q&A](https://group.softbank/media/Project/sbg/sbg/pdf/ir/presentations/2026/earnings-conference-call_q2fy2026_01_en.pdf), 소프트뱅크그룹, 2026년 11월 10일
- [Far From Arm's Length](https://hntrbrk.com/investigations/arm), Hunterbrook, 2026년 12월. Arm 공매도 포지션을 밝힌 매체의 보고서이며 베어 케이브의 추정치를 인용한다
- [SoftBank Default Risk Hits Four-Year High](https://economy.ac/news/2026/11/202611300671), economy.ac, 2026년 11월 30일
- [OpenAI Annualized Revenue Stalls at $50 Billion Ahead of Potential IPO](https://www.pymnts.com/news/artificial-intelligence/2026/openai-annualized-revenue-stalls-50-billion-dollars-before-potential-ipo/), PYMNTS, 2026년 12월 4일
- [OpenAI Cuts Valuation To Close $20 Billion Funding Round](https://finance.yahoo.com/technology/ai/articles/openai-cuts-valuation-close-20-141000609.html), Baystreet, 2026년 12월 1일
- [Anthropic shares fall below IPO price](https://techcrunch.com/2026/11/24/anthropic-shares-fall-below-ipo-price-a-worrying-sign-for-ai-startups/), TechCrunch, 2026년 11월 24일
- [SoftBank Announces JPY 4.5 trillion Program to Repurchase Shares and Reduce Debt](https://group.softbank/en/news/press/20200323), 소프트뱅크그룹, 2020년 3월 23일
- [How SoftBank's Son Bounced Back After the Dot-Com Crash](https://www.bloomberg.com/news/articles/2017-10-11/how-softbank-s-son-bounced-back-after-the-dot-com-crash), Bloomberg, 2017년 10월
- [Nasdaq sets record high, 15 years after dot-com bubble](https://www.ktvu.com/news/nasdaq-sets-record-high-15-years-after-dot-com-bubble), AP, 2015년 4월 23일
- [Nvidia stock drawdowns history](https://chartinglens.com/blog/nvidia-stock-drawdowns-history), ChartingLens, 2026년 11월

LTV 민감도 표와 CDS 내재 부도 확률은 위 공시 수치를 바탕으로 한 필자의 단순 계산이다. 회사나 신용평가사의 공식 수치가 아니다.
