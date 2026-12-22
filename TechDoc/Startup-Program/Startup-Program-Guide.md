# 스타트업을 위한 빅테크 지원 프로그램 가이드

*AWS, Microsoft, Google, Alibaba Cloud, Tencent Cloud의 크레딧과 신청 전략*

클라우드 기업의 스타트업 프로그램은 광고에 나오는 최대 금액과 실제로 받는 금액의 차이가 크다. 그 차이는 대부분 **투자사나 액셀러레이터의 추천이 있는가**에서 생긴다. 이 문서는 프로그램별 조건을 비교하고, 추천을 얻는 방법과 크레딧을 낭비하지 않는 순서를 정리한다.

> **필자의 말**
>
> 필자는 운이 좋았다. 여러 빅테크가 많은 도움을 줬고, 특히 마이크로소프트의 지원은 사업의 중요한 순간마다 큰 힘이 됐다. 이 글을 빌려 마이크로소프트와 AWS, Kakao, 알리바바의 지원에 감사를 표한다. 하지만 모두가 같은 출발선에 있지는 않다. 그래서 신청 양식보다 인맥이 없는 창업자가 추천 경로를 만드는 방법에 비중을 두고 이 문서를 만들었다.
>
> 필자는 AWS를 비롯하여 여러 빅테크의 지원을 받은 적이 있음을 밝혀 둔다. 프로그램 비교는 개인적인 경험이 아니라 각 사가 공개한 조건을 기준으로 했다.

- 확인일: 2026년 12월 22일
- 기준: 각 사 공식 페이지와 약관. 공식 근거를 찾지 못한 내용은 따로 표시했다.
- 금액은 미국 달러이며, 별도 표시가 없으면 현금이 아닌 자사 서비스 크레딧이다.
- NVIDIA는 별도 문서에서 다룬다: [스타트업이 챙길 NVIDIA 프로그램 3가지](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/Nvidia/Startup-Program-Guide.md)

---

## 1. 한눈에 비교

### 1.1 금액과 조건

| 프로그램 | 추천이나 투자 없이 | 추천이나 투자가 있으면 | 투자 단계 상한 | 심사 안내 |
| --- | --- | --- | --- | --- |
| AWS Activate | $1,000부터 최대 $5,000 | 최대 $200,000 | 시리즈 B 이전 | 5일에서 10일(영업일) |
| Microsoft for Startups | $200으로 시작, 사업자 확인 후 총 $5,000. 사용 실적에 따라 최대 $150,000 | 최대 $350,000 안내 있음(3.3 참고) | 시리즈 C 이상 제외 | 통상 3영업일 |
| Google for Startups Cloud | $2,000 | $200,000에서 $350,000 | 시리즈 A | 5일에서 7일 |
| Alibaba Cloud AI Catalyst | 금액 산정 기준 비공개. 최대 $120,000과 모델 토큰 20억 개 | 같음 | 공개 기준 없음 | 4일에서 5일(영업일) |
| Tencent Cloud Startup Program | 공개 기준 없음 | $1,000에서 $100,000 | 공개 기준 없음 | 2주 이내. 무응답이면 탈락 |

### 1.2 핵심 특징

| 프로그램 | 가장 큰 장점 | 가장 큰 주의점 |
| --- | --- | --- |
| AWS | 크레딧으로 Bedrock의 외부 AI 모델 비용도 낼 수 있음 | 큰 금액에는 조직 ID가 필요 |
| Microsoft | 추천 없이도 단계별로 금액을 늘릴 수 있음 | 초기 단계의 유효기간이 90일, 180일로 짧음 |
| Google | 투자받은 AI 기업에 가장 큰 1년 차 금액 | 2년 차는 사용액의 20%만 지원 |
| Alibaba | 모델 토큰 제공, 중국과 동남아 사업 연계 | 등급과 심사 기준 비공개 |
| Tencent | 미디어, 게임, 메신저 분야와 중국 시장 접점 | 공개 정보가 가장 적음 |

---

## 2. AWS Activate

### 2.1 단계별 지원

| 단계 | 금액 | 대상 | 신청 방법 |
| --- | --- | --- | --- |
| Founders | $1,000으로 시작, 선별된 기업은 최대 $5,000 | 자체 자금으로 운영하는 기업 | 직접 신청 |
| Portfolio | 최대 $200,000 | Activate Provider와 연계된 시리즈 B 이전 기업 | 조직 ID(Org ID)로 신청 |
| AI 스타트업 크레딧 | $200,000 이상 | Portfolio를 거친 AI 기업 | 초청 전용. AWS 담당자에게 문의 |

일부 AWS 공식 페이지에는 아직 Portfolio 상한이 $100,000로 남아 있다. 실제 금액은 Provider와 심사 결과에 따라 달라진다.

### 2.2 자격 조건

- 최근 10년 안에 설립
- 시리즈 B 이전. 한국어 안내 페이지는 Portfolio 신청 기업에 최근 투자 라운드가 있다면 12개월 이내여야 한다고 적고 있다.
- 정상 작동하는 회사 웹사이트
- 유료 플랜(Paid Tier Plan)으로 전환한 AWS 계정
- Activate 크레딧을 처음 받거나, 이전보다 큰 금액을 신청하는 경우
- 정부 기관은 제외

### 2.3 신청 절차

1. 회사 이메일로 AWS Builder ID를 만들고 프로필을 완성한다.
2. Founders와 Portfolio 중 하나를 고른다. Portfolio는 투자사나 액셀러레이터에서 조직 ID를 받아 입력한다.
3. 제품, 투자 단계, 회사 정보를 작성한다.
4. AWS 계정을 연결하고 [신청 페이지](https://aws.amazon.com/startups/credits)에서 제출한다.

### 2.4 크레딧 사용 범위

- 200개 이상의 AWS 서비스에 쓸 수 있다.
- **Amazon Bedrock의 외부 모델 비용에도 쓸 수 있다.** 공식 안내에는 Anthropic, Meta, Mistral AI, OpenAI 등이 예로 나온다. 외부 모델 API가 주된 비용인 기업에 특히 유리하다.
- Bedrock 외부 모델을 제외한 AWS Marketplace 상품, Mechanical Turk, Managed Services 등에는 쓸 수 없다.
- 최종 고객에게 크레딧을 넘길 수 없다.
- 만료일은 승인 뒤 콘솔의 Billing, Credits 메뉴에서 확인한다.

### 2.5 전략

Founders를 먼저 받아도 나중에 더 큰 Portfolio를 신청할 수 있다. 투자 유치를 기다리지 말고 Founders로 시작한 뒤, 투자사가 생기면 조직 ID를 받아 올라간다.

---

## 3. Microsoft for Startups

### 3.1 단계별 지원

예전의 Founders Hub는 2025년 중반에 개편됐다. 인터넷에 남아 있는 "아이디어만 있어도 $150,000" 같은 안내는 현재 구조와 다르다.

| 단계 | 금액 | 사용 기간 | 조건 |
| --- | --- | --- | --- |
| 시작 | $200 | 가입 후 90일 | Azure 계정 생성 |
| 사업자 확인 | 총 $5,000 | 최대 180일 | 사업자 확인 완료 |
| $25,000 단계 이후 | 최대 $150,000 | 1회에 한해 2년 | 서비스 도입과 지속적인 사용 실적 |
| Investor Network | 투자사별로 다름(3.3 참고) | 승인 후 2년 | 추천 코드 |

### 3.2 자격 조건

- 자사가 소유한 소프트웨어 기반 제품이나 서비스를 개발할 것
- 비상장 영리기업
- Azure를 제공하는 국가에 본사가 있을 것
- 평생 받은 무료 Azure 크레딧이 $350,000 이하
- 시리즈 C 이상 투자를 받지 않았을 것
- 교육기관, 정부기관, 컨설팅사, 에이전시가 아닐 것
- 암호화폐 채굴 사업을 하지 않을 것

### 3.3 추천 코드와 최대 금액

Investor Network에 속한 투자사, 액셀러레이터, 대학은 10자리 추천 코드를 발급할 수 있다. Microsoft는 참여 투자사 명단을 공개하지 않으므로 자사 투자사에 직접 물어봐야 한다.

최대 금액은 공식 문서마다 다르다. [신청 안내](https://learn.microsoft.com/en-us/microsoft-for-startups/application)는 $350,000, [추가 혜택 안내](https://learn.microsoft.com/en-us/startups/microsoft-for-startups/unlock-more-benefits)는 $150,000로 적고 있다. 실제 한도는 추천 코드를 준 투자사에 확인한다.

### 3.4 신청 절차

1. [startups.microsoft.com](https://startups.microsoft.com/)에서 신청을 시작하고 Microsoft 계정으로 로그인한다.
2. 추천 코드를 넣거나 코드 없이 계속한다.
3. **Azure 계정을 만들기 전에** LinkedIn 개인 프로필로 본인 확인을 한다.
4. Azure 계정의 프로필, 주소, 결제 수단을 입력한다. 국가는 나중에 바꿀 수 없다.
5. 법적 서류와 같은 회사명으로 사업자 확인을 진행한다.

거절되면 심사 의견을 반영해 14일 뒤 다시 신청할 수 있다.

### 3.5 전략

- 계정을 만드는 순간 90일이 시작된다. **개발 준비가 끝난 뒤 가입한다.**
- 다음 단계의 요건을 기간 안에 채우지 못하면 지원이 끝나고 종량제로 바뀐다. 예산 알림을 먼저 설정한다.
- 남은 크레딧은 이월되지 않고 기간 연장도 없다.
- 외부 AI 모델과 Marketplace 상품이 크레딧 대상인지는 확인한 공식 FAQ에 나와 있지 않다. 사용 전에 지원팀에 문의한다.

---

## 4. Google for Startups Cloud Program

### 4.1 단계별 지원

| 단계 | 1년 차 | 2년 차 | 최대 합계 |
| --- | --- | --- | --- |
| Start | $2,000 | 해당 없음 | $2,000 |
| Scale | 사용액의 100%, 최대 $100,000 | 사용액의 20%, 최대 $100,000 | $200,000 |
| Scale AI | 사용액의 100%, 최대 $250,000 | 사용액의 20%, 최대 $100,000 | $350,000 |

> **2년 차 금액의 의미**
>
> 사용액의 20%를 지원하므로 $100,000를 모두 받으려면 2년 차에 **$500,000어치를 쓰고 $400,000를 직접 내야 한다.** 예산에는 1년 차 금액만 확정적인 혜택으로 넣는 편이 안전하다.

### 4.2 자격 조건

- **Start:** 설립 2년 이내, 작동하는 MVP와 명확한 사업 모델, 가까운 시일의 투자 유치 계획
- **Scale:** 확인 가능한 프리시드부터 시리즈 A 투자, 단계에 따라 설립 3년에서 5년 이내
- 회사 웹사이트의 도메인과 같은 도메인의 이메일
- 회사, 팀, 제품을 설명하는 실제 웹사이트. AI로 대량 생성한 콘텐츠나 빈 사이트는 거절 대상이다.

**국내 기업이 놓치기 쉬운 점:** 정부 지원 사업, 보조금, 은행 대출, 크라우드펀딩, 지인 투자는 Scale의 투자 요건으로 인정되지 않는다. 정부 과제만 수행한 기업은 Start부터 검토한다.

**제외 대상:** 상장 또는 인수된 기업, 교육기관, 정부기관, 비영리단체, 개발 대행사, 컨설팅사, 에이전시, 암호화폐 채굴 기업, 규제 지침에 어긋나게 토큰을 배포하는 기업 등

### 4.3 신청 절차

1. 회사 도메인 이메일로 Google Cloud 계정과 결제 계정을 만든다.
2. 18자리 결제 계정 ID를 준비한다.
3. [프로그램 페이지](https://cloud.google.com/startup)에서 신청한다.
4. 결과 메일이 스팸함으로 갈 수 있으므로 함께 확인한다.

### 4.4 크레딧 사용 범위

- Google이 직접 만든 종량제 서비스에 쓸 수 있다. Gemini와 Gemma가 포함된다.
- **외부 모델은 크레딧으로 낼 수 없다.** Model Garden의 외부 모델과 Marketplace 상품이 여기에 해당한다.
- Scale 단계에는 Google Workspace Business Plus 12개월이 포함된다. 신청 전 31일 안에 유료 Workspace를 구독한 도메인은 제외된다.

### 4.5 전략

과거 크레딧을 썼다면 재가입이 보장되지 않는다. 투자 유치가 임박했다면 Start를 먼저 받을지, 투자 뒤 Scale로 신청할지 비교하고 결정한다.

---

## 5. Alibaba Cloud AI Catalyst Program

### 5.1 지원 내용

- 최대 $120,000의 클라우드 크레딧
- Model Studio 토큰 최대 20억 개. Qwen 계열 모델 활용에 유용하다.
- PoC 쿠폰
- Alibaba Cloud AI 전문가와의 일대일 상담
- 행사 초청과 파트너 네트워크 연결

**공식 우선 분야:** AI 영상 및 이미지 생성, AI 모델 통합 서비스(aggregator), 딥페이크 탐지를 포함한 콘텐츠 검수

등급별 금액은 공식 페이지에 없다. 외부 안내 사이트는 $1,000, $20,000, $40,000, $59,000의 네 등급을 소개하며 그 합계가 $120,000이다. 이 구조가 맞다면 **$120,000는 한 번에 받는 돈이 아니라 단계별 누적 한도**다. 신청할 때 담당자에게 확인한다.

### 5.2 신청 절차

1. [프로그램 페이지](https://www.alibabacloud.com/startup)에서 온라인 양식을 제출한다.
2. 추가 자료 요청 메일에 답한다.
3. 4일에서 5일(영업일) 안에 승인 메일을 받는다.

### 5.3 약관에서 볼 점

- 크레딧 금액은 비공개 내부 기준으로 정한다.
- 도메인, CDN, Marketplace, 선불 상품에는 크레딧을 쓸 수 없다.
- 참여 기업은 회사명, 로고, 상표를 Alibaba Cloud의 홍보물에 쓰도록 허락하게 된다. 고객사나 투자사가 민감하게 볼 수 있으므로 미리 검토한다.
- 확인한 [약관](https://www.alibabacloud.com/ja/startup/terms-and-conditions)의 운영 기간은 2025년 4월 1일부터 2026년 3월 31일까지다. 신청 페이지는 열려 있지만 현재 적용되는 약관을 따로 요청한다.

---

## 6. Tencent Cloud Startup Program

### 6.1 지원 내용

- $1,000에서 $100,000 상당의 바우처
- 첫해 CVM(가상 서버) 구매액의 40% 리베이트
- 기술 지원, 교육, 마케팅 기회

금액은 Tencent Cloud의 무료 체험 안내 페이지에 나온 내용이다. 프로그램 신청 페이지에는 금액이 적혀 있지 않으므로 신청할 때 현재 조건을 확인한다.

### 6.2 자격 조건

공식 안내는 VC 투자를 받은 스타트업을 대상으로 소개한다. 홍콩과기대 창업센터의 안내는 자체 자금으로 운영하는 기업도 대상에 넣고 있다. 투자 이력이 없다면 신청 전에 영업 담당자에게 문의하는 편이 낫다.

### 6.3 신청 절차

1. Tencent Cloud 국제 사이트에 가입하고 신원 확인을 마친다. 중국 내수용 계정과 구분한다.
2. [신청 양식](https://www.tencentcloud.com/campaign/startupprogram)을 제출한다.
3. 담당자의 연락을 받아 승인 절차를 진행한다.
4. **2주 안에 연락이 없으면 탈락**으로 본다.

Tencent Cloud 파트너 약관에는 서울 강남의 한국 법인(Tencent Korea)이 계약 주체로 나온다. 온라인 양식만 내기보다 국내 영업 조직이나 파트너사와 먼저 이야기하면 바우처 조건을 확인하기 쉽다.

---

## 7. 중국 클라우드를 쓰기 전에

Alibaba와 Tencent는 중국, 동남아 진출이나 Qwen 같은 자사 모델 활용에 장점이 있다. 다만 다음을 먼저 확인한다.

| 점검 항목 | 확인할 내용 |
| --- | --- |
| 계약 법인 | 국제 사이트의 계약 주체와 준거법 |
| 리전 | 중국 본토가 아닌 서울, 싱가포르, 도쿄 등을 고를 수 있는지 |
| 개인정보 | 국외 이전 고지와 동의 등 개인정보보호법 요건 |
| 중국 본토 서비스 | 웹사이트의 ICP 등록 등 현지 인허가 |
| 고객 요구 | 공공, 금융, 방산, 미국 고객이 중국계 클라우드를 제한하는지 |
| 투자 실사 | 투자사와 인수 후보가 문제로 삼을 가능성 |
| 수출통제 | 다루는 기술과 GPU가 미국이나 한국의 통제 대상인지 |

**권장 방식:** 핵심 고객 데이터와 주 서비스는 고객 요구에 맞는 클라우드에 둔다. 중국계 클라우드는 현지 서비스, 모델 비교 평가, 공개 데이터 실험처럼 분리하기 쉬운 업무부터 쓴다.

---

## 8. 함께 볼 프로그램

| 프로그램 | 지원 규모 | 참고 사항 |
| --- | --- | --- |
| [Cloudflare for Startups](https://www.cloudflare.com/forstartups/) | $10,000 / $100,000 / $350,000 | 상위 두 단계는 제휴 투자사의 투자가 필요. 유효기간 1년, **기업당 1회** |
| [Oracle Startup Growth Engine](https://www.oracle.com/de/artificial-intelligence/startup-growth-engine/) | $5,000에서 $60,000 | Oracle이 지정한 국가만 대상. 한국 포함 여부는 확인되지 않음 |
| [Huawei Cloud Startup Program](https://startup.huaweicloud.com/eu/) | 5,000부터 신청 시 최대 150,000 | 유럽 페이지 기준. 설립 5년 미만, 비상장 독립 기업. 7장의 점검 항목 적용 |
| NVIDIA Inception | 소프트웨어와 GPU 우대 가격 | [별도 문서](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/Nvidia/Startup-Program-Guide.md) 참고 |

Cloudflare는 한 번만 받을 수 있으므로 투자 유치 직전이라면 $10,000를 먼저 받지 말고 상위 단계 자격을 갖춘 뒤 신청하는 편이 유리하다. AI Gateway와 Workers AI(2026년 12월 1일부터)는 크레딧 대상이 아니다.

국내에서는 네이버클라우드, NHN Cloud, KT 등이 스타트업 프로그램을 운영한다고 보도됐다. 카카오엔터프라이즈도 최대 3,500만 원의 크레딧을 주는 프로그램을 발표한 적이 있다. 현재 모집 여부와 조건은 이 문서에서 확인하지 못했다.

---

## 9. 인맥이 없을 때 추천을 얻는 방법

### 9.1 추천의 금액 차이

| 프로그램 | 추천이나 투자 없이 시작 | 추천이나 투자가 있을 때 최대 | 차이 |
| --- | --- | --- | --- |
| AWS | $5,000 | $200,000 | 40배 |
| Google | $2,000 | $350,000 | 175배 |
| Cloudflare | $10,000 | $350,000 | 35배 |

Microsoft는 추천 없이도 사용 실적에 따라 $150,000까지 올라갈 수 있어 표에서 뺐다. Alibaba도 추천을 요건으로 내걸지 않지만 금액 산정 기준이 비공개다. **추천 없이 큰 금액까지 가는 단계를 공개한 곳은 다섯 회사 중 Microsoft다.**

### 9.2 추천 경로를 만드는 순서

1. **이미 있는 관계부터 확인한다.** 투자사, 액셀러레이터, 창업보육센터, 대학 창업지원단에 AWS 조직 ID와 Microsoft 추천 코드를 발급할 수 있는지 묻는다. 담당자가 권한이 있는 줄 모르는 경우도 있으므로 프로그램 이름을 정확히 말한다.
2. **추천 권한이 있는 기관에 들어간다.** 액셀러레이터나 보육 프로그램을 고를 때 어떤 클라우드 프로그램과 제휴했는지 비교 항목에 넣는다.
3. **클라우드 기업의 담당자를 만난다.** 스타트업 행사, 해커톤, 기술 세미나에서 한국 스타트업 담당자와 솔루션 아키텍트를 만난다. 크레딧 요청보다 구축하려는 구조와 예상 사용량을 먼저 이야기한다.
4. **공식 파트너사를 활용한다.** 클라우드 관리 서비스 기업(MSP)이 별도 지원을 연결해 주기도 한다. 약정 기간과 최소 사용액을 반드시 확인한다.
5. **공개된 실적을 쌓는다.** 오픈소스, 기술 블로그, 발표 자료, 고객 사례는 추천인이 근거로 쓸 수 있는 자료가 된다.

### 9.3 피해야 할 방법

- 투자나 보육 관계가 없는 기관의 조직 ID나 추천 코드를 사서 쓰는 것. 허위 신청으로 크레딧이 회수되거나 계정이 정지될 수 있다.
- 같은 회사가 이름만 바꿔 여러 번 신청하는 것
- 크레딧을 되파는 것. AWS, Google, Alibaba의 약관이나 안내는 크레딧의 양도나 전가를 금지한다.
- 추천을 약속하며 선수금을 요구하는 대행업체와 계약하는 것

### 9.4 투자사에 보내는 추천 요청 메일

**국문**

> 제목: AWS Activate, Microsoft for Startups 추천 가능 여부 문의
>
> [담당자]님, 안녕하세요. [회사]의 [이름]입니다.
>
> 다음 분기 [서비스] 출시를 앞두고 인프라 비용을 줄일 방법을 찾고 있습니다. AWS Activate Portfolio를 신청하려면 투자사의 조직 ID가 필요하고, Microsoft for Startups는 Investor Network의 10자리 추천 코드가 있으면 더 큰 혜택을 신청할 수 있습니다.
>
> [투자사]에서 두 가지 중 발급 가능한 것이 있는지, 있다면 신청 한도가 얼마인지 알려주시겠습니까? 저희의 월 예상 사용액은 [금액]이고, 주로 [용도]에 쓸 예정입니다. 회사 소개와 사용 계획을 한 장으로 첨부했습니다.
>
> 확인에 시간이 걸리시면 담당 부서만 알려주셔도 큰 도움이 됩니다. 감사합니다.

**영문**

> Subject: AWS Activate and Microsoft for Startups referral
>
> Hi [Name],
>
> We are getting ready to launch [product] next quarter and are looking for ways to lower our infrastructure costs. AWS Activate Portfolio requires an Organization ID from an investor, and Microsoft for Startups accepts a 10-character referral code from its Investor Network.
>
> Could you let us know whether [Firm] can issue either one, and the credit limit attached to it? We expect to spend about [amount] a month, mainly on [workload]. A one-page summary of our company and usage plan is attached.
>
> If someone else on your team handles this, an introduction would be a great help.
>
> Thank you,
>
> [Name]

---

## 10. 신청 전략

### 10.1 상황별 우선순위

| 상황 | 먼저 신청 | 다음 단계 |
| --- | --- | --- |
| 법인 설립 직후, 투자 없음 | AWS Founders, Microsoft | Google Start |
| 정부 과제만 수행, 민간 투자 없음 | Microsoft, AWS Founders | Google Start(설립 2년 이내) |
| 액셀러레이터 졸업, 시드 투자 | AWS Portfolio, Google Scale | Microsoft Investor Network, Cloudflare |
| 외부 AI 모델 API가 주된 비용 | AWS(Bedrock) | 모델 기업의 자체 프로그램 확인 |
| Gemini 중심 서비스 | Google Scale AI | AWS |
| 자체 모델 학습, 자체 호스팅 | Google Scale AI, AWS Portfolio | NVIDIA Inception |
| 중국, 동남아 진출 | Alibaba, Tencent | 7장 점검 후 진행 |
| 웹 서비스, 트래픽 비용이 큼 | Cloudflare | AWS 또는 Google |

### 10.2 시작 시점

크레딧에는 만료일이 있으므로 **받는 시점보다 쓸 수 있는 속도가 중요하다.** 기간 안에 모두 쓰려면 매달 다음 금액을 써야 한다.

| 크레딧 | 기간 | 월평균 사용액 |
| --- | --- | --- |
| Microsoft 사업자 확인분 $4,800 | 180일 | 약 $800 |
| Cloudflare $10,000 | 1년 | 약 $833 |
| Google Scale 1년 차 $100,000 | 1년 | 약 $8,333 |
| Google Scale AI 1년 차 $250,000 | 1년 | 약 $20,833 |

월 $500를 쓰는 기업이 $250,000를 받아도 1년 동안 쓰는 금액은 $6,000다. 큰 금액보다 실제 사용 계획에 맞는 시작 시점을 고른다.

**권장 방식**

1. 동시에 모두 활성화하지 않는다. 주력 클라우드 하나와 보조 하나로 시작한다.
2. 첫 크레딧이 끝나기 두 달 전에 다음 프로그램을 신청한다.
3. 컨테이너, 표준 데이터베이스, 코드형 인프라를 써서 옮기기 쉬운 구조를 유지한다.
4. 특정 클라우드 전용 서비스는 얻는 이점이 이전 비용보다 클 때만 쓴다.

### 10.3 크레딧이 끝난 뒤의 비용

- [ ] 크레딧을 뺀 **정가 기준 월 비용**을 매달 기록한다.
- [ ] 예산의 50%, 80%, 100%에 알림을 설정한다.
- [ ] 크레딧이 적용되지 않는 서비스를 미리 확인한다. 외부 모델, Marketplace, 도메인이 대표적이다.
- [ ] 만료 60일 전에 약정 할인, 구조 축소, 이전 중 하나를 결정한다.
- [ ] 쓰지 않는 GPU 인스턴스를 자동으로 끄도록 설정한다.
- [ ] 데이터를 외부로 옮길 때의 비용을 계산해 둔다.

정가 기준 비용으로도 고객당 이익이 남는지 확인해야 한다. 크레딧으로만 유지되는 단가라면 만료와 함께 사업 모델이 흔들린다.

---

## 11. 공통 준비물

| 준비물 | 기준 |
| --- | --- |
| 웹사이트 | 제품, 팀, 연락처가 있는 실제 사이트. 신청서와 내용이 같아야 함 |
| 회사 이메일 | 웹사이트와 같은 도메인. 무료 메일은 피함 |
| 법인 정보 | 영문 법인명을 등록 서류와 똑같이 표기 |
| LinkedIn | 대표와 회사 페이지. Microsoft 본인 확인과 Cloudflare 심사에 사용 |
| 결제 수단 | 법인카드. 크레딧 초과분은 자동 청구될 수 있음 |
| 투자 증빙 | 라운드, 금액, 시기, 투자사 이름 |
| 사용 계획 | 서비스 이름, 월 사용량, 예상 비용, 일정 |

**사용 계획 영문 예시**

> We are building [product], which helps [customer] to [outcome]. Over the next 12 months, we plan to run [workload] on [service], starting at about [amount] per month and growing to [amount] after our launch in [month, year]. The credits will let us complete [milestone] before our next funding round.

**떨어지기 쉬운 신청**

- 웹사이트가 비어 있거나 준비 중인 상태
- 제품이 아니라 용역이나 컨설팅 회사로 보이는 소개
- 개인 이메일 사용, 법인명 불일치
- "AI 개발에 사용"처럼 용도를 알 수 없는 계획

블록체인 기업은 문구를 특히 주의해서 본다. Microsoft는 채굴 사업을, Google은 채굴과 규제에 어긋나는 토큰 배포를 제외한다. NVIDIA Inception은 암호화폐 관련 기업 전체를 제외하므로 범위가 더 넓다. 해당 사업이 있다면 숨기지 말고 사전에 문의한다.

---

## 12. 공식 출처

**AWS**

- [Activate 크레딧 신청](https://aws.amazon.com/startups/credits)
- [Activate 한국어 안내](https://aws.amazon.com/startups/lp/aws-activate-credits?lang=ko)
- [Activate 약관](https://aws.amazon.com/activate/terms)
- [Activate 크레딧 설명](https://aws.amazon.com/aws-startups/learn/everything-you-need-to-know-about-aws-activate-credits/)

**Microsoft**

- [신청 안내와 자격](https://learn.microsoft.com/en-us/microsoft-for-startups/application)
- [프로그램 FAQ](https://learn.microsoft.com/en-us/startups/microsoft-for-startups/mfs-faqs)
- [추가 혜택 안내](https://learn.microsoft.com/en-us/startups/microsoft-for-startups/unlock-more-benefits)
- [2025년 개편 안내](https://learn.microsoft.com/en-us/startups/changes-microsoft-for-startups)

**Google**

- [Google for Startups Cloud Program](https://cloud.google.com/startup)

**Alibaba Cloud**

- [AI Catalyst Program](https://www.alibabacloud.com/startup)
- [크레딧 약관](https://www.alibabacloud.com/ja/startup/terms-and-conditions)

**Tencent Cloud**

- [Startup Program 신청](https://www.tencentcloud.com/campaign/startupprogram)
- [무료 체험 및 바우처 안내](https://www.tencentcloud.com/act/pro/FreeTier?lang=en)
- [파트너 약관의 계약 주체](https://intl.cloud.tencent.com/document/product/1085/46003)

**기타**

- [Cloudflare for Startups](https://www.cloudflare.com/forstartups/)
- [Oracle Startup Growth Engine 약관](https://www.oracle.com/pl/artificial-intelligence/startup-growth-engine/terms/)
- [Huawei Cloud Startup Program](https://startup.huaweicloud.com/eu/)

**비공식 또는 참고 출처**

- [Alibaba 등급별 금액: AI Credit Mart](https://aicreditmart.com/ai-credits-providers/alibaba-cloud-startup-catalyst-how-to-get-120k-in-credits-2026/)
- [Tencent 대상 기업: 홍콩과기대 창업센터](https://ec.hkust.edu.hk/node/7598)
- [국내 클라우드 프로그램 현황: 와우테일](https://wowtale.net/2026/06/28/260756/)
- [카카오엔터프라이즈 프로그램 보도: 아이뉴스24](https://www.inews24.com/view/1738243)

프로그램의 금액과 조건은 예고 없이 바뀐다. 신청 직전에 공식 페이지를 다시 확인한다. 이 문서는 법률 또는 재무 자문이 아니다.
