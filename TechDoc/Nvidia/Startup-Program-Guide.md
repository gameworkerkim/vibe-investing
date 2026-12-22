# 스타트업이 챙길 NVIDIA 프로그램 3가지

*Developer Program부터 Inception, AI Enterprise 상용화까지*

세 프로그램의 신청 절차, 혜택, 조건을 정리한 문서다. AI Enterprise가 필요한 스타트업이라면 Inception 가격으로 GPU 8개 기준 연 27,000달러, 64개 기준 연 216,000달러의 라이선스 비용을 줄일 수 있다. 창업 초기의 비용 계획에 도움이 되기를 바란다.

- 확인일: 2026년 12월 22일(개정판)
- 기준: NVIDIA 공식 페이지와 라이선스 문서. 공식 근거가 없는 내용은 본문에 따로 표시했다.
- 가격은 미국 달러 정가 기준이며, 국내 견적은 환율, 부가세, 파트너 조건에 따라 달라진다.

---

## 1. 요약

세 프로그램은 모두 무료로 시작할 수 있고, 창업 단계에 따라 보완적으로 쓸 수 있다. NIM을 시험하는 용도에서는 Developer Program과 평가판이 일부 겹친다. 주된 역할은 Developer Program이 초기 개발과 실험, Inception이 사업화 비용 절감, 평가판이 상용 환경 도입 전 검증이다.

| 구분 | Developer Program | Inception | AI Enterprise 90일 평가판 |
|---|---|---|---|
| 대상 | 개인 개발자, 연구자 | 법인 설립을 마친 스타트업 | 프로덕션 전환을 준비하는 조직 |
| 비용 | 무료 | 무료(가입비, 지분 요구 없음) | 90일 무료 |
| 심사 | 없음 | 있음 | 등록 양식 제출 |
| 핵심 혜택 | 호스팅 NIM API, NIM 다운로드 | AI Enterprise 정가의 1/4, GPU 우대 가격, 크레딧, VC 연결 | AI Enterprise 전체 카탈로그(Run:ai 제외) |
| GPU 한도 | 최대 16개 | 해당 없음(할인 1년 구독은 12개월당 64개) | 소프트웨어 사용권에 GPU 수 제한 없음 |
| 허용 용도 | 연구, 개발, 테스트 | 해당 없음(사용권이 아닌 멤버십) | 평가 기간의 제한적 사용(5.5 참고) |
| 기간 | 멤버십 유지 기간 | 자격 유지 기간 | 90일 |
| 기술 지원 | 개발자 포럼 | 교육, 포럼, 프로그램 안내 | 개발자 포럼(Enterprise Support 제외) |

**권장 순서**

1. Developer Program에 바로 가입한다.
2. 법인 설립을 마치면 Inception을 신청한다. 심사 기간이 있으므로 구매가 필요해지기 전에 넣는다.
3. 배포 환경이 준비된 뒤에 90일 평가판을 시작한다.
4. 검증이 끝나면 AI Enterprise가 실제로 필요한지, Inception 할인을 적용받을 수 있는지 확인한 뒤 구매한다.

---

## 2. 먼저 알아둘 개념

| 용어 | 설명 |
|---|---|
| NIM | NVIDIA Inference Microservices. AI 모델을 최적화된 추론 서버와 함께 컨테이너로 묶은 것. NVIDIA가 호스팅하는 API로 쓰거나, 내려받아 자체 GPU에서 실행한다. |
| NVIDIA AI Enterprise | NIM, NeMo 등을 포함하는 상용 소프트웨어 제품군. GPU 단위로 라이선스를 산다. |
| NGC | NVIDIA의 컨테이너, 모델, SDK 배포 카탈로그 |
| DLI | Deep Learning Institute. NVIDIA의 교육 프로그램 |
| NPN | NVIDIA Partner Network. 라이선스와 하드웨어를 판매하는 공식 파트너망 |

### "프로덕션"의 기준

NVIDIA는 개발, 테스트, 연구, 평가를 벗어난 모든 사용을 프로덕션으로 본다. 상거래 처리나 실제 최종 사용자 대상 서비스가 여기에 들어간다. NIM을 프로덕션에서 쓰려면 AI Enterprise 라이선스가 필요하다.

규모나 매출은 기준이 아니다. **GPU 1개로 운영하는 무료 베타라도 실제 사용자가 쓰면 프로덕션에 해당할 수 있다.**

---

## 3. NVIDIA Developer Program

### 3.1 개요

개인 단위로 가입하는 무료 멤버십이다. 법인이 없어도 되므로 예비 창업 단계에서도 쓸 수 있다.

### 3.2 신청 절차

1. [NVIDIA Developer Program](https://developer.nvidia.com/developer-program)에서 Join을 선택하고 계정을 만든다.
2. 이메일을 인증하고 프로필을 입력한다.
3. [build.nvidia.com](https://build.nvidia.com/)에 로그인해 모델을 고르고 API 키를 발급받는다.
4. 자체 GPU에서 실행하려면 NGC에서 NIM 컨테이너를 내려받는다.

### 3.3 혜택

- **호스팅 NIM API:** 무료 API 엔드포인트로 프로토타이핑. 공식 FAQ 기준 160개 이상(집계 기준은 3.6 참고)
- **NIM 다운로드:** 클라우드, 데이터센터, 워크스테이션 등 원하는 인프라에서 실행
- **개발 자원:** SDK, 기술 문서, 교육 자료, 개발자 포럼

### 3.4 조건

- 용도는 연구, 애플리케이션 개발, 실험, 테스트로 한정된다.
- 내려받은 NIM은 **최대 16 GPU**까지 쓸 수 있다. 더 필요하면 NVIDIA에 별도로 요청한다.
- 받을 수 있는 소프트웨어는 NIM 컨테이너다. AI Enterprise 전체 카탈로그는 포함되지 않는다.
- 기업용 기능과 기술 지원은 제공되지 않는다.
- 호스팅 API에는 호출 한도가 있다. 한도는 모델과 동시 사용량에 따라 다르며, build.nvidia.com의 계정 화면에서 확인한다.

### 3.5 자주 하는 오해

- **"16 GPU 이하면 상용 서비스도 된다"**: 아니다. GPU 수 제한과 용도 제한은 별개다. 1 GPU라도 프로덕션 사용은 허용되지 않는다.
- **"호스팅 API는 무제한이다"**: NVIDIA가 "unlimited prototyping"이라는 표현을 쓰지만 호출 한도는 적용된다. 고객 서비스의 백엔드로 설계하면 안 된다.

### 3.6 모델 수 표기 기준

자료마다 모델 수가 다르다. 세는 대상이 다를 가능성이 있으므로 아래 수치를 직접 비교하지 않는다.

| 구분 | 수치 | 출처 |
|---|---:|---|
| 공식 FAQ가 안내하는 무료 API 엔드포인트의 모델 수 | 160개 이상 | NIM FAQ |
| 카탈로그에 표시된 모델 수 | 91개 | [NVIDIA Build 가이드](https://github.com/gameworkerkim/vibe-investing/blob/main/TechDoc/Nvidia/Build-AI-Model-Guide.md) 집계 |
| 그중 Free Endpoint 표시가 붙은 모델 수 | 28개 | 같은 가이드 집계 |

실제로 호출할 수 있는 모델은 로그인한 뒤 build.nvidia.com에서 확인한다. 개발 계획에는 카탈로그의 Free Endpoint 표시를 기준으로 삼는 편이 안전하다.

---

## 4. NVIDIA Inception

### 4.1 개요

스타트업용 무료 멤버십이다. 가입비, 지분 요구, 기수, 마감이 없고 투자 단계와 관계없이 신청할 수 있다. 매출도 필요 없다.

### 4.2 자격 조건

공식 페이지의 두 버전이 일부 요건을 다르게 적고 있다. 어느 쪽이 최신인지는 확인되지 않았다.

| 조건 | [웹페이지 FAQ](https://www.nvidia.com/en-us/startups/) | [텍스트 버전 FAQ](https://www.nvidia.com/en-us/startups.md) |
|---|---|---|
| 법인 설립 완료 | 필수 | 필수 |
| 업력 10년 미만 | 필수 | 필수 |
| 정상 운영 중인 웹사이트 | 필수 | 필수 |
| 창업자 1명 이상의 실제 경영 참여 | **필수** | 언급 없음 |
| NVIDIA 기술의 명확한 활용 사례 | **필수** | 언급 없음 |
| 개발자 1명 이상 고용 | 언급 없음 | **필수** |
| 매출, 투자 유치 | 필요 없음 | 필요 없음 |

**준비 기준:** 두 버전의 요건 여섯 가지를 모두 갖춘다. 창업자 요건과 개발자 요건 중 하나만 고르면 된다는 뜻이 아니다.

NVIDIA GPU나 SDK를 지금 쓰고 있지 않아도 신청할 수 있다. 이 경우에도 앞으로 어떻게 쓸지는 구체적으로 설명해야 한다.

### 4.3 제외 업종과 복수 사업 기업

**공식 제외 대상**

- 컨설팅 및 외주 개발사
- 암호화폐 관련 기업
- 클라우드 서비스 제공자(CSP)
- 리셀러 및 유통사
- 상장기업

NVIDIA는 여러 사업을 함께 하는 기업의 판정 기준을 공개하지 않는다. 아래 표는 제외 목록을 바탕으로 이 문서가 정리한 사전 점검 항목이며, 공식 판정이 아니다.

| 사업 모델 | 걸릴 수 있는 항목 | 신청 전에 정리할 내용 |
|---|---|---|
| AI SaaS | 낮음 | 자체 제품과 기술 보유 여부 |
| AI API 게이트웨이 | 리셀러 | 라우팅, 보안, 감사 등 자체 기술과 단순 재판매의 구분 |
| AI IDC | CSP | 클라우드나 호스팅 서비스 제공 여부 |
| GPU 임대 | CSP, 리셀러 | **할인 대상이 아닐 가능성을 전제로 계획** |
| 블록체인 기반 AI | 암호화폐 관련 | 토큰 발행, 거래, 채굴 사업과의 관계 |
| AI 보안 솔루션 | 컨설팅 | 제품 매출과 용역 매출의 비중 |

복수 사업을 한다면 사업 내용을 빠짐없이 밝히고 신청 전에 inceptionprogram@nvidia.com으로 문의한다(문의 예문은 부록 A). 제외 업종에 해당할 만한 사업을 숨기고 승인받으면 나중에 할인과 멤버십이 문제가 될 수 있다.

**Inception 대상이 아닐 때의 대안**

| 프로그램 | 대상 | 특징 |
|---|---|---|
| [NVIDIA Connect](https://www.nvidia.com/en-eu/programs/isv/) | 소프트웨어 개발사, 서비스 제공자 | 무료. 법인, 웹사이트, 회사 이메일을 쓰는 담당자 2명 필요. 가격 문서상 AI Enterprise 우대 가격이 Inception과 동일 |
| [NVIDIA Partner Network](https://www.nvidia.com/en-us/about-nvidia/partners/) | 클라우드 및 호스팅 사업자, 리셀러, 시스템 통합사 등 | 초청 방식의 판매 파트너 프로그램. GPU 클라우드 사업자는 Cloud Partner 유형 검토 |

Connect와 Partner Network는 둘 중 하나만 가입할 수 있다. Inception 제외 업종이 Connect에서 받아들여지는지는 별도로 확인해야 한다.

### 4.4 신청 절차

1. **자료 준비**
   - 법인명과 설립일
   - 회사 웹사이트
   - 제품 설명과 개발 단계
   - NVIDIA 기술 활용 계획(현재 사용 중이 아니어도 작성)
   - 투자 현황: 기업의 성숙도를 파악하고 VC 소개 대상을 고르는 데 쓰인다.
   - 피치덱: 회사의 미션, 솔루션, 시장 가치를 보고 지원 방식을 정하는 데 쓰인다.
   - 영문 작성 예시는 부록 A, 피치덱 구성은 부록 B 참고
2. **신청서 제출:** [Inception 신청 포털](https://programs.nvidia.com/phoenix/application)
3. **심사:** NVIDIA가 검토한 뒤 연락한다. 공식 페이지에는 처리 기간이 없다. 개발자 포럼에서 담당자가 통상 7일에서 10일이라고 답한 적이 있으나, 2주에서 3주 넘게 기다렸다는 신청자 글도 있다.
4. **승인 후:** 포털에서 혜택을 개별 신청한다. 회사와 제품 정보를 최신으로 유지해야 혜택 자격이 이어진다.

문의: inceptionprogram@nvidia.com

### 4.5 혜택

| 영역 | 내용 |
|---|---|
| 소프트웨어 | AI Enterprise를 정가의 1/4에 구매 |
| 하드웨어 | 일부 엔터프라이즈 GPU 우대 가격 |
| 클라우드 | NVIDIA와 파트너의 무료 크레딧. 금액과 조건은 공개되지 않음 |
| 교육 | DLI 자습 과정 무료, 전문가 워크숍 할인 |
| 투자 | VC 네트워크 행사, Inception Capital Connect, VC Alliance. 자격에 따라 선별 |
| 홍보 | 공식 배지, 공동 브랜딩 콘텐츠, 행사용 자료 |

### 4.6 AI Enterprise 우대 가격

파트너를 통해 사는 자체 관리형 시스템 기준, GPU 1개당 가격이다.

| 기간 | 정가 | Inception 가격 |
|---|---:|---:|
| 1년 구독 | $4,500 | $1,125 |
| 2년 구독 | $9,000 | $2,250 |
| 3년 구독 | $13,500 | $3,375 |
| 4년 구독 | $18,000 | $4,500 |
| 5년 구독 | $18,000 | $4,500 |
| 영구 라이선스(5년 지원 포함) | $22,500 | $5,625 |

구독에는 Business Standard Support가 포함된다. 5년 구독은 4년 가격이다.

**규모별 1년 비용**

| GPU 수 | 정가 | Inception 가격 | 연간 절감액 | 절감액(원화) |
|---:|---:|---:|---:|---:|
| 2 | $9,000 | $2,250 | $6,750 | 979만 원 |
| 4 | $18,000 | $4,500 | $13,500 | 1,958만 원 |
| 8 | $36,000 | $9,000 | $27,000 | 3,915만 원 |
| 16 | $72,000 | $18,000 | $54,000 | 7,830만 원 |
| 32 | $144,000 | $36,000 | $108,000 | 1억 5,660만 원 |
| 64 | $288,000 | $72,000 | $216,000 | 3억 1,320만 원 |

원화는 1달러 1,450원으로 가정한 계산이다. 전량을 신규 구매하는 경우이며 부가세, GPU 구매비, 번들 구독은 반영하지 않았다. AI Enterprise가 필요 없는 기업에는 절감액이 아니라 추가 지출이라는 점에 유의한다(6장 참고).

**구매 전 확인할 점**

- **수량 한도:** 할인 가격의 1년 구독은 **12개월 동안 최대 64개**까지 살 수 있다.
- **과금 단위:** 서버에 장착된 GPU 전체에 라이선스가 필요하다. 8 GPU 서버에서 2개만 써도 8개분이다.
- **중복 구매:** 일부 GPU에는 구독이 이미 포함되어 있다. 4.7을 먼저 확인한다.
- **클라우드:** 마켓플레이스 종량제는 GPU당 시간당 $1에 인스턴스 비용이 붙는다. 이 요금에 대한 Inception 할인은 문서에 없다. 라이선스 비용만 보면 GPU당 연 1,125시간(약 47일 상시 가동)부터 Inception 1년 구독이 더 싸다.

### 4.7 GPU에 포함된 구독 확인

일부 GPU는 AI Enterprise 구독을 포함해 판매된다. 이 GPU에 라이선스를 또 사면 중복 지출이 된다.

| GPU | 포함 구독 |
|---|---|
| H100 PCIe, H100 NVL | 5년 |
| H200 NVL | 5년 |
| A800 40GB Active | 3년 |

[공식 활성화 페이지](https://www.nvidia.com/en-gb/data-center/activate-license.md)에 적힌 모델이다. H100 SXM, H200 SXM처럼 목록에 없는 모델은 포함되지 않는다고 보고 판매처에 확인한다. 포함 구독도 GPU 시리얼 번호로 활성화해야 쓸 수 있다.

> **구독 기간은 구매일이나 활성화일부터 시작하지 않는다.**
> 시작일은 GPU 보드가 OEM 파트너에게 출하된 날에 90일을 더한 날이다. 카드에 귀속되며 바꿀 수 없다.

**예시:** 2024년 1월 15일에 OEM으로 출하된 H100 PCIe의 5년 구독은 2024년 4월 14일에 시작해 2029년 4월에 끝난다. 이 카드를 2026년 12월에 사면 남은 기간은 5년이 아니라 약 2년 4개월이다. 재고품과 중고품일수록 차이가 크다.

**구매 전에 판매처에서 받을 정보**

- [ ] 정확한 제품명과 SKU(PCIe, NVL, SXM 구분)
- [ ] GPU 시리얼 번호
- [ ] AI Enterprise 구독 포함 여부
- [ ] 구독 시작일과 종료일
- [ ] 기존 활성화 이력
- [ ] 중고품이라면 구독 승계 가능 여부(라이선스 문서에 승계 규정이 없으므로 NVIDIA에 서면 확인)
- [ ] 남은 기술 지원 기간

남은 기간이 짧으면 그만큼 갱신 비용을 GPU 가격에 더해 비교한다.

### 4.8 GPU 우대 가격의 실제 방식

NVIDIA는 Inception 회원에게 GPU를 직접 팔지 않는다. 우대 가격은 **공급사의 표준 가격에서 차감되는 리베이트**다.

- NVIDIA는 공급사 가격을 통제하지 않으므로 최종 가격은 공급사마다 다르다.
- 일부 제품에만 적용되고 내용이 바뀔 수 있다.
- 재고와 물량은 보장되지 않는다.
- 복수의 공급사에서 견적을 받고, 리베이트 전후 금액을 나눠 적어 달라고 요청하는 것이 좋다.

### 4.9 Premier 멤버십

시리즈 A 이상을 유치하고 프로덕션 단계에 들어서면 Premier 평가 대상이 된다는 설명이 외부 모집 페이지에 남아 있다. 현재 NVIDIA 공식 Inception 페이지에는 이 등급에 대한 안내가 없다. 사업 계획에는 반영하지 않는 편이 낫다.

---

## 5. NVIDIA AI Enterprise 90일 평가판

### 5.1 개요

AI Enterprise 전체를 실제 배포 환경과 같은 조건에서 검증하는 무료 라이선스다. Developer Program의 16 GPU 한도와 NIM 한정 범위를 벗어난 테스트를 할 수 있다.

### 5.2 신청 절차

1. [AI Enterprise Get Started](https://www.nvidia.com/en-us/data-center/products/ai-enterprise/get-started/) 페이지에서 Request a Free 90-Day License를 선택한다.
2. NVIDIA 엔터프라이즈 등록 양식을 작성한다. **회사 도메인 이메일을 쓴다.**
3. 승인 메일의 안내에 따라 NVIDIA Enterprise Account를 만든다.
4. 라이선스를 활성화하고 NGC에서 필요한 소프트웨어를 내려받는다.

> NVIDIA의 vGPU 평가판 FAQ는 개인 이메일 신청을 거절하고, 24시간 안에 회신하며, 제품 활성화 키를 등록한 시점부터 90일을 센다고 안내한다. AI Enterprise에도 똑같이 적용되는지는 명시되어 있지 않지만, 같은 등록 시스템을 쓰므로 이에 맞춰 준비하는 것이 안전하다.

### 5.3 혜택

- AI Enterprise 전체 카탈로그(NIM, NeMo 등)와 Omniverse 사용
- 평가판 소프트웨어의 GPU 수 제한 없음. GPU 자체는 제공되지 않으므로 직접 구매하거나 임대한다.
- 클라우드, 데이터센터 등 원하는 인프라에서 실행

### 5.4 조건

- 기간은 90일이다.
- **Run:ai는 제외**된다. 평가하려면 NVIDIA에 따로 문의한다.
- **NVIDIA Enterprise Support는 제외**된다. 지원은 개발자 포럼으로 받는다.
- GPU와 인프라는 직접 마련한다. 무료인 것은 소프트웨어 라이선스뿐이다.
- 이후 프로덕션에서 계속 쓰려면 정식 라이선스를 사야 한다.

### 5.5 평가판으로 실제 고객을 받아도 되는가

**약관대로라면 외부 고객에게 서비스를 제공할 권리는 평가판에 포함되지 않는 것으로 읽힌다.** [AI 제품별 약관](https://www.nvidia.com/en-us/agreements/enterprise-software/product-specific-terms-for-ai-products/)의 구조는 다음과 같다.

| 조항 | 내용 | 평가판 적용 |
|---|---|---|
| 1.1.1 | 설치, 사용, 복제, 구성, 파생물 제작 | 평가 기간에 한해 적용 |
| 1.1.2.1 | 고객 제품의 일부로 서비스 형태 제공. 직접 소유하거나 임차한 인프라로 한정 | 언급 없음 |
| 1.1.2.2 | 고객 제품의 일부로 재라이선스 및 배포 | 언급 없음 |
| 1.2.2 | 평가판은 1.1.1에 따른 제한적 사용만 허용 | 평가판 근거 조항 |

다만 NIM FAQ의 비교표는 평가판의 라이선스 용도를 "Production use"로 적고 있어 문서 간 표현이 어긋난다. FAQ보다 약관을 우선해 판단하고, 필요하면 NVIDIA에 서면으로 확인한다.

| 사용 방식 | 권장 판단 |
|---|---|
| 내부 기술 검증, 성능 테스트, 장애 복구 훈련 | 평가 목적으로 진행 |
| 특정 고객 대상 비공개 PoC | 사전에 서면 확인 |
| 외부 공개 베타 | 별도 사용권을 확인하기 전에는 진행하지 않음 |
| 유료 API 서비스 | 정식 라이선스 확보 후 진행 |
| GPU 임대, 소프트웨어 재판매 | 별도 계약과 파트너 자격 확인 |

정식 라이선스를 사더라도 외부 서비스는 1.1.2.1의 인프라 조건을 충족해야 한다. 이 표는 약관을 읽은 해석이며 법률 자문이 아니다.

### 5.6 90일 운영 예시

아래 일정은 공식 지침이 아니라 이 문서의 제안이다.

| 기간 | 할 일 | 산출물 |
|---|---|---|
| 시작 전 | GPU 서버, 쿠버네티스, 모델, 테스트 데이터 준비 | 환경 점검표 |
| 1~2주 | 설치, 라이선스 활성화, 기본 추론 확인 | 배포 스크립트 |
| 3~6주 | 처리량, 지연 시간, 동시 접속 부하 테스트 | 성능 보고서 |
| 7~9주 | 장애 복구, 보안, 모니터링, 업데이트 검증 | 운영 절차서 |
| 10~11주 | 오픈소스 대안(vLLM 등)과 총비용 비교 | 도입 판단 자료 |
| 12주 | 구매 또는 철수 결정 | 발주서 또는 전환 계획 |

구매 견적은 9주 차 전에 요청해 라이선스 공백을 막는다.

### 5.7 합격 기준 예시

수치 기준을 평가 시작 전에 정해야 12주 차에 결정을 내릴 수 있다. 아래 값은 NVIDIA 기준이 아니라 기업용 AI 서비스를 가정한 예시이므로 서비스에 맞게 바꾼다.

| 평가 항목 | 합격 기준 예시 | 측정 조건 |
|---|---|---|
| 첫 토큰 응답 시간 | P95 2초 이하 | 목표 동시 접속 |
| 요청 성공률 | 99.9% 이상 | 72시간 연속 부하 |
| 장애 복구 시간 | 5분 이내 | 노드 1대 강제 중단 |
| GPU 평균 활용률 | 60% 이상 | 목표 부하 |
| 핵심 업무 정확도 | 기존 서비스와 동등 이상 | 같은 평가 데이터셋 |
| 개인정보 외부 유출 | 0건 | 사전 정의한 검증 시나리오 |
| 감사 로그 기록률 | 필수 이벤트 100% | 전체 시험 기간 |
| 총소유비용 | 승인 예산 이내 | 3년 기준 |

보안 항목은 하나라도 미달하면 불합격으로 처리하고, 성능 항목은 개선 계획이 있으면 조건부 통과로 두는 방식이 실용적이다.

---

## 6. 단계별 활용 로드맵

| 단계 | 할 일 | 넘어가는 기준 |
|---|---|---|
| 예비 창업, 초기 개발 | Developer Program 가입, 호스팅 API로 모델 비교 | 쓸 모델이 정해짐 |
| 법인 설립 직후 | Inception 신청, 크레딧과 교육 혜택 확보 | 승인 완료 |
| 내부 테스트 | 16 GPU 이내에서 NIM 자체 호스팅 | 외부 사용자 공개를 앞둠 |
| 출시 직전 | 90일 평가판으로 프로덕션 구성 검증 | 성능과 비용 확인 |
| 출시 | 필요성과 할인 적용 여부를 확인한 뒤 AI Enterprise 구매 | 해당 없음 |

### AI Enterprise가 꼭 필요한가

자체 호스팅을 한다고 해서 모두 AI Enterprise가 필요한 것은 아니다.

- **필요한 경우:** NIM을 프로덕션에서 쓰거나, NVIDIA의 기업용 지원과 장기 유지보수가 필요할 때
- **필요 없을 수 있는 경우:** 오픈웨이트 모델을 vLLM 같은 오픈소스 추론 엔진으로 직접 서빙할 때. 이때는 모델과 엔진 각각의 라이선스를 따른다.

**비용 비교 방법**

- AI Enterprise 경로: 구독료 + 인프라 비용 + 운영 인건비
- 오픈소스 경로: 인프라 비용 + 운영 인건비 + 직접 맡을 최적화, 보안 패치, 장애 대응 인건비

인프라 비용이 같다면 **구독료와 추가 인건비의 비교**가 된다. GPU 8개의 Inception 구독료는 연 9,000달러, 1,450원 환율로 약 1,305만 원이다. 오픈소스 경로에서 엔지니어가 추가로 쓰는 시간의 연간 비용이 이보다 크면 구독이 유리하고, 작으면 오픈소스가 유리하다. 같은 하드웨어에서 처리량이 다르면 필요한 GPU 수도 달라지므로 5.6의 10주에서 11주 차에 함께 측정한다.

Inception은 무료이므로 어느 경우든 자격이 되면 가입할 이유가 있다. AI Enterprise 구매는 별도로 판단한다.

---

## 7. 신청 전 체크리스트

**Developer Program**

- [ ] 팀원별로 계정 생성
- [ ] 사용할 모델의 호출 한도 확인
- [ ] 외부 사용자에게 공개된 환경에서 쓰고 있지 않은지 확인

**Inception**

- [ ] 법인 설립 완료, 업력 10년 미만
- [ ] 제외 업종에 해당하지 않음. 복수 사업 기업은 사전 문의 완료
- [ ] 회사 웹사이트가 정상 작동하고 제품 설명이 있음
- [ ] 개발자 1명 이상 재직, 창업자가 경영에 참여
- [ ] NVIDIA 기술 활용 계획을 한 문단으로 정리
- [ ] 피치덱 준비

**AI Enterprise 90일 평가판**

- [ ] 회사 도메인 이메일 준비
- [ ] GPU와 배포 환경을 먼저 확보
- [ ] 성능 목표와 합격 기준을 사전에 정의
- [ ] 보유 GPU의 구독 포함 여부와 만료일 확인
- [ ] 외부 고객 트래픽을 받지 않는 구성인지 확인
- [ ] 만료 전 구매 일정 수립

---

## 8. 공식 출처

- [NVIDIA Inception 소개 및 FAQ](https://www.nvidia.com/en-us/startups/)
- [NVIDIA Inception 텍스트 버전](https://www.nvidia.com/en-us/startups.md)
- [AI Enterprise 가격](https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/pricing.html)
- [AI Enterprise 라이선스 규정](https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/licensing.html)
- [GPU 포함 구독 활성화 안내](https://www.nvidia.com/en-gb/data-center/activate-license.md)
- [NVIDIA Connect](https://www.nvidia.com/en-eu/programs/isv/)
- [NVIDIA Partner Network](https://www.nvidia.com/en-us/about-nvidia/partners/)
- [AI Enterprise 시작하기 및 평가판 신청](https://www.nvidia.com/en-us/data-center/products/ai-enterprise/get-started/)
- [NIM FAQ: 개발자 포럼](https://forums.developer.nvidia.com/t/nvidia-nim-faq/300317)
- [NIM FAQ: API 문서](https://docs.api.nvidia.com/nim/docs/product)
- [NVIDIA 소프트웨어 라이선스 개요](https://www.nvidia.com/en-us/agreements/enterprise-software/nvidia-software-licensing-overview-and-faq/)
- [AI 제품별 약관](https://www.nvidia.com/en-us/agreements/enterprise-software/product-specific-terms-for-ai-products/)
- [평가판 계정 FAQ: vGPU 기준](https://www.nvidia.com/en-us/nvidia-enterprise-account-faq/)

**비공식 또는 참고 출처**

- [Inception 심사 기간: 개발자 포럼 스레드](https://forums.developer.nvidia.com/t/how-long-does-nvidia-inception-program-approval-take/344490)
- [Premier 멤버십 언급: VC4A 모집 페이지](https://vc4a.com/nvidia/nvidia-inception-for-startups/?lang=en)

가격, 자격, 혜택은 예고 없이 바뀔 수 있으므로 신청이나 구매 직전에 공식 페이지를 다시 확인한다. 이 문서는 법률 자문이 아니다.

---

## 부록 A. Inception 영문 작성 예시

실제 신청서의 문항과 글자 수는 포털에서 확인한다. 아래는 가상의 AI 보안 기업을 가정한 예문이며, 대괄호와 기술 이름을 **자사의 사실에 맞게** 바꿔 쓴다. 계획 단계인 기술은 "use"가 아니라 "plan to evaluate"로 적는다.

**회사 소개**

> [Company] develops an enterprise AI security platform that lets organizations deploy and manage AI models in controlled environments. We were incorporated in [country] in [month, year] and are led by our founder, [name]. Our team includes [number] full-time developers.

**해결하려는 문제**

> Companies in regulated industries want to use generative AI but cannot send sensitive data to external services. Our product gives them access control, audit logs, and policy enforcement for models running in their own infrastructure.

**NVIDIA 기술 활용 계획**

> We plan to evaluate NVIDIA NIM for model inference, TensorRT-LLM for inference optimization, and NeMo Guardrails for application-level safety controls. Our first validation will cover Korean-language workloads and measure latency, GPU utilization, and scalability on [number and model of GPUs]. We aim to complete it by [month, year].

**현재 단계**

> Our product is in [prototype / private beta / production]. We have [number] pilot customers and plan to launch [feature or service] in [quarter, year].

**복수 사업 기업의 사전 문의 메일**

> Subject: Inception eligibility question from [Company]
>
> Hello Inception team,
>
> We are preparing an application and would like to confirm our eligibility first. [Company] develops [AI product], which accounts for about [percent] of our business. We also operate [other business, such as GPU hosting or blockchain services].
>
> We understand that cloud service providers and cryptocurrency-associated companies are not eligible. Could you tell us whether our structure qualifies? If it does not, we would appreciate your advice on a more suitable program, such as NVIDIA Connect or the NVIDIA Partner Network.
>
> Thank you,
> [Name, title, company website]

**작성할 때 피할 것**

- "AI-powered innovative platform"처럼 제품이 무엇인지 알 수 없는 표현
- 쓰지 않는 NVIDIA 기술의 나열
- 제외 업종에 해당할 수 있는 사업의 누락
- 웹사이트 설명과 다른 신청서 내용

---

## 부록 B. 영문 피치덱 구성(10장)

공식 양식이 아니라 권장 구성이다. NVIDIA가 피치덱에서 보는 미션, 솔루션, 시장 가치가 앞쪽에 드러나도록 배치했다.

| 장 | 영문 제목 | 담을 내용 |
|---:|---|---|
| 1 | Company and Mission | 한 문장 소개, 설립일, 소재지 |
| 2 | Problem | 고객이 겪는 문제와 그 비용 |
| 3 | Product | 자체 제품의 화면과 핵심 기능 |
| 4 | Architecture | 모델, 데이터, 추론, 배포 구조 |
| 5 | NVIDIA Technology Plan | 적용할 기술, 적용 위치, 검증 지표 |
| 6 | Differentiation | 경쟁 제품과의 차이 |
| 7 | Market and Traction | 시장 규모, 고객, 시범 도입 결과 |
| 8 | GPU Roadmap | 현재 사용량과 12개월 뒤 예상 수량 |
| 9 | Team | 창업자의 역할, 개발 인력 |
| 10 | 12-Month Milestones | 분기별 목표, 투자 계획 |

5장과 8장이 일반 투자용 피치덱과 가장 다른 부분이다. "GPU가 필요하다"보다 "어느 단계에서, 어떤 모델에, 몇 개를 쓴다"고 적는다.
