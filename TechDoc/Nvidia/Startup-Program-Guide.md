# 스타트업이 챙길 NVIDIA 프로그램 3가지

Developer Program, Inception, AI Enterprise 90일 평가판의 신청 절차, 혜택, 조건을 설명하는 문서입니다. 스타트업에게 도움이 되셨으면합니다.

- 확인일: 2026년 12월 22일
- 기준: NVIDIA 공식 페이지와 라이선스 문서. 공식 근거가 없는 내용은 본문에 따로 표시했다.
- 가격은 미국 달러 정가 기준이며, 국내 견적은 환율, 부가세, 파트너 조건에 따라 달라진다.

---

## 1. 요약

세 프로그램은 모두 무료이고 서로 겹치지 않는다. Developer Program은 개발, Inception은 구매 단가, 90일 평가판은 출시 전 검증을 맡는다.

| 구분 | Developer Program | Inception | AI Enterprise 90일 평가판 |
|---|---|---|---|
| 대상 | 개인 개발자, 연구자 | 법인 설립을 마친 스타트업 | 프로덕션 전환을 준비하는 조직 |
| 비용 | 무료 | 무료(가입비, 지분 요구 없음) | 90일 무료 |
| 심사 | 없음 | 있음 | 등록 양식 제출 |
| 핵심 혜택 | 호스팅 NIM API, NIM 다운로드 | AI Enterprise 정가의 1/4, GPU 우대 가격, 크레딧, VC 연결 | AI Enterprise 전체 카탈로그(Run:ai 제외) |
| GPU 한도 | 최대 16개 | 해당 없음(할인 구독은 12개월당 64개) | 무제한 |
| 허용 용도 | 연구, 개발, 테스트 | 해당 없음(사용권이 아닌 멤버십) | 프로덕션 조건의 평가 |
| 기간 | 멤버십 유지 기간 | 자격 유지 기간 | 90일 |
| 기술 지원 | 개발자 포럼 | 교육, 포럼, 프로그램 안내 | 개발자 포럼(Enterprise Support 제외) |

**권장 순서**

1. Developer Program에 바로 가입한다.
2. 법인 설립을 마치면 Inception을 신청한다. 심사 기간이 있으므로 구매가 필요해지기 전에 넣는다.
3. 배포 환경이 준비된 뒤에 90일 평가판을 시작한다.
4. 검증이 끝나면 Inception 가격으로 AI Enterprise를 구매한다.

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

- **호스팅 NIM API:** 160개 이상의 모델 엔드포인트를 무료로 프로토타이핑에 사용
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

---

## 4. NVIDIA Inception

### 4.1 개요

스타트업용 무료 멤버십이다. 가입비, 지분 요구, 기수, 마감이 없고 투자 단계와 관계없이 신청할 수 있다. 매출도 필요 없다.

### 4.2 자격 조건

| 조건 | 내용 |
|---|---|
| 법인 | 설립 완료 필수. 신청서에 설립일을 기재한다. |
| 업력 | 10년 미만 |
| 웹사이트 | 정상 운영 중인 사이트 보유 |
| 인력 | 개발자 1명 이상 고용, 또는 창업자 1명 이상의 실제 경영 참여(아래 참고) |
| NVIDIA 기술 | 현재 사용 여부는 무관. 다만 명확한 활용 사례가 필요하다는 문구가 있음(아래 참고) |

> **참고: 공식 페이지 간 문구가 다르다.**
> 같은 시기에 확인한 두 버전의 공식 FAQ가 서로 다른 요건을 적고 있다.
>
> - [웹페이지 버전](https://www.nvidia.com/en-us/startups/): "창업자 1명 이상이 실제 경영", "NVIDIA 기술의 명확한 활용 사례"
> - [텍스트 버전](https://www.nvidia.com/en-us/startups.md): "개발자 1명 이상 고용", 활용 사례 언급 없음
>
> 어느 쪽이 최신인지는 확인되지 않았다. **네 가지를 모두 충족하도록 준비하는 것이 안전하다.**

**신청할 수 없는 기업**

- 컨설팅 및 외주 개발사
- 암호화폐 관련 기업
- 클라우드 서비스 제공자(CSP)
- 리셀러 및 유통사
- 상장기업

### 4.3 신청 절차

1. **자료 준비**
   - 법인명과 설립일
   - 회사 웹사이트
   - 제품 설명과 개발 단계
   - NVIDIA 기술 활용 계획(현재 사용 중이 아니어도 작성)
   - 투자 현황과 피치덱
2. **신청서 제출:** [Inception 신청 포털](https://programs.nvidia.com/phoenix/application)
3. **심사:** NVIDIA가 검토한 뒤 연락한다. 공식 페이지에는 처리 기간이 없다. 개발자 포럼에서 담당자가 통상 7~10일이라고 답한 적이 있으나, 2~3주 넘게 기다렸다는 신청자 글도 있다.
4. **승인 후:** 포털에서 혜택을 개별 신청한다. 회사와 제품 정보를 최신으로 유지해야 혜택 자격이 이어진다.

문의: inceptionprogram@nvidia.com

### 4.4 혜택

| 영역 | 내용 |
|---|---|
| 소프트웨어 | AI Enterprise를 정가의 1/4에 구매 |
| 하드웨어 | 일부 엔터프라이즈 GPU 우대 가격 |
| 클라우드 | NVIDIA와 파트너의 무료 크레딧. 금액과 조건은 공개되지 않음 |
| 교육 | DLI 자습 과정 무료, 전문가 워크숍 할인 |
| 투자 | VC 네트워크 행사, Inception Capital Connect, VC Alliance. 자격에 따라 선별 |
| 홍보 | 공식 배지, 공동 브랜딩 콘텐츠, 행사용 자료 |

### 4.5 AI Enterprise 우대 가격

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

| GPU 수 | 정가 | Inception 가격 | 절감액 |
|---:|---:|---:|---:|
| 4 | $18,000 | $4,500 | $13,500 |
| 8 | $36,000 | $9,000 | $27,000 |
| 16 | $72,000 | $18,000 | $54,000 |
| 64 | $288,000 | $72,000 | $216,000 |

**구매 전 확인할 점**

- **수량 한도:** 할인 가격의 1년 구독은 **12개월 동안 최대 64개**까지 살 수 있다.
- **과금 단위:** 서버에 장착된 GPU 전체에 라이선스가 필요하다. 8 GPU 서버에서 2개만 써도 8개분이다.
- **중복 구매:** 가격 문서는 H100, H200 NVL, A800 PCIe에 5년 구독이 포함된다고 적고 있다. 세부 모델별 적용 여부를 판매처에 확인한 뒤 라이선스를 산다.
- **클라우드:** 마켓플레이스 종량제는 GPU당 시간당 $1에 인스턴스 비용이 붙는다. 이 요금에 대한 Inception 할인은 문서에 없다. 라이선스 비용만 보면 GPU당 연 1,125시간(약 47일 상시 가동)부터 Inception 1년 구독이 더 싸다.

### 4.6 GPU 우대 가격의 실제 방식

NVIDIA는 Inception 회원에게 GPU를 직접 팔지 않는다. 우대 가격은 **공급사의 표준 가격에서 차감되는 리베이트**다.

- NVIDIA는 공급사 가격을 통제하지 않으므로 최종 가격은 공급사마다 다르다.
- 일부 제품에만 적용되고 내용이 바뀔 수 있다.
- 재고와 물량은 보장되지 않는다.
- 복수의 공급사에서 견적을 받고, 리베이트 전후 금액을 나눠 적어 달라고 요청하는 것이 좋다.

### 4.7 Premier 멤버십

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
- GPU 수 제한 없음
- 클라우드, 데이터센터 등 원하는 인프라에서 실행

### 5.4 조건

- 기간은 90일이다.
- **Run:ai는 제외**된다. 평가하려면 NVIDIA에 따로 문의한다.
- **NVIDIA Enterprise Support는 제외**된다. 지원은 개발자 포럼으로 받는다.
- GPU와 인프라는 직접 마련한다. 무료인 것은 소프트웨어 라이선스뿐이다.
- 이후 프로덕션에서 계속 쓰려면 정식 라이선스를 사야 한다.

### 5.5 평가판으로 실제 고객을 받아도 되는가

문서마다 표현이 다르다.

- NIM FAQ의 비교표는 90일 평가판의 라이선스 용도를 "Production use"로 적고 있다.
- 라이선스 개요 문서는 평가용(Evaluation)과 프로덕션용(Production)을 별도 유형으로 구분한다.
- 제품별 약관은 평가판을 평가 기간에 한정된 제한적 사용으로 규정한다.

프로덕션과 같은 구성으로 검증하는 것은 평가판의 목적에 맞는다. 유료 고객이나 실사용자 트래픽을 받을 계획이라면 **먼저 NVIDIA나 파트너에게 서면으로 확인**해야 한다.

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

---

## 6. 단계별 활용 로드맵

| 단계 | 할 일 | 넘어가는 기준 |
|---|---|---|
| 예비 창업, 초기 개발 | Developer Program 가입, 호스팅 API로 모델 비교 | 쓸 모델이 정해짐 |
| 법인 설립 직후 | Inception 신청, 크레딧과 교육 혜택 확보 | 승인 완료 |
| 내부 테스트 | 16 GPU 이내에서 NIM 자체 호스팅 | 외부 사용자 공개를 앞둠 |
| 출시 직전 | 90일 평가판으로 프로덕션 구성 검증 | 성능과 비용 확인 |
| 출시 | Inception 가격으로 AI Enterprise 구매 | 해당 없음 |

### AI Enterprise가 꼭 필요한가

자체 호스팅을 한다고 해서 모두 AI Enterprise가 필요한 것은 아니다.

- **필요한 경우:** NIM을 프로덕션에서 쓰거나, NVIDIA의 기업용 지원과 장기 유지보수가 필요할 때
- **필요 없을 수 있는 경우:** 오픈웨이트 모델을 vLLM 같은 오픈소스 추론 엔진으로 직접 서빙할 때. 이때는 모델과 엔진 각각의 라이선스를 따른다.

Inception은 무료이므로 어느 경우든 자격이 되면 가입할 이유가 있다. AI Enterprise 구매는 별도로 판단한다.

---

## 7. 신청 전 체크리스트

**Developer Program**

- [ ] 팀원별로 계정 생성
- [ ] 사용할 모델의 호출 한도 확인
- [ ] 외부 사용자에게 공개된 환경에서 쓰고 있지 않은지 확인

**Inception**

- [ ] 법인 설립 완료, 업력 10년 미만
- [ ] 제외 업종에 해당하지 않음
- [ ] 회사 웹사이트가 정상 작동하고 제품 설명이 있음
- [ ] 개발자 1명 이상 재직, 창업자가 경영에 참여
- [ ] NVIDIA 기술 활용 계획을 한 문단으로 정리
- [ ] 피치덱 준비

**AI Enterprise 90일 평가판**

- [ ] 회사 도메인 이메일 준비
- [ ] GPU와 배포 환경을 먼저 확보
- [ ] 성능 목표와 합격 기준을 사전에 정의
- [ ] 보유 GPU에 AI Enterprise 구독이 이미 포함되어 있는지 확인
- [ ] 만료 전 구매 일정 수립

---

## 8. 공식 출처

- [NVIDIA Inception 소개 및 FAQ](https://www.nvidia.com/en-us/startups/)
- [NVIDIA Inception 텍스트 버전](https://www.nvidia.com/en-us/startups.md)
- [AI Enterprise 가격](https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/pricing.html)
- [AI Enterprise 라이선스 규정](https://docs.nvidia.com/ai-enterprise/planning-resource/licensing-guide/latest/licensing.html)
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
