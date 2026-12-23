# 해외 영문 전자책 출간 가이드라인

Amazon KDP, Apple Books, Google Play Books에 직접 출간하는 한국 저자를 위한 실무 절차

- 기준일: 2026년 12월 24일
- 대상: 한국에 거주하는 개인 저자, 한국 법인
- 근거: 각 플랫폼 공식 도움말, 미국 국세청(IRS) 문서. 출처는 문서 끝에 정리
- 화면의 빨간 상자는 설명을 위해 추가한 표시

## 목차

1. [먼저 결론](#1-먼저-결론)
2. [세 플랫폼 비교](#2-세-플랫폼-비교)
3. [공통 준비: 파일, 표지, 메타데이터](#3-공통-준비-파일-표지-메타데이터)
4. [Amazon KDP](#4-amazon-kdp)
5. [Apple Books](#5-apple-books)
6. [Google Play Books](#6-google-play-books)
7. [미국 세금: W-8BEN과 조약 세율](#7-미국-세금-w-8ben과-조약-세율)
8. [가격 정하기](#8-가격-정하기)
9. [권장 진행 순서](#9-권장-진행-순서)
10. [출간 전 체크리스트](#10-출간-전-체크리스트)
11. [확인하지 못한 항목](#11-확인하지-못한-항목)
12. [출처](#12-출처)

---

## 1. 먼저 결론

**EPUB 3 파일 하나를 제대로 만들면 세 곳에 모두 쓸 수 있습니다.** 막히는 곳은 파일보다 정산과 세금입니다. 원고 작업과 별개로 다음 네 가지를 먼저 확인하십시오.

1. **KDP 정산 계좌.** KDP의 은행 소재지별 지급 방법 목록에 한국이 없습니다. 한국 은행 계좌를 바로 등록하지 못할 가능성이 높습니다. ([4.3](#43-정산-계좌-한국-저자의-가장-큰-관문))
2. **애플 법인 계정.** 회사 명의로 가입하면 미국 납세자번호(EIN)가 필요합니다. 미국 외 거주 개인에게는 가입 요건으로 요구하지 않습니다. ([5.1](#51-준비물))
3. **미국 원천징수.** 조약 혜택을 신청하지 않으면 미국 발생 인세에서 30%가 원천징수됩니다. 한미 조세조약의 어문 저작권 사용료 세율은 10%입니다. ([7장](#7-미국-세금-w-8ben과-조약-세율))
4. **KDP Select 가입 여부.** Select는 전자책 독점 판매가 조건입니다. 세 곳에 동시에 팔려면 가입하지 마십시오. ([4.5](#45-kdp-select-주의))

---

## 2. 세 플랫폼 비교

| 구분 | Amazon KDP | Apple Books | Google Play Books |
| :--- | :--- | :--- | :--- |
| 가입 계정 | 아마존 계정 또는 신규 KDP 계정 | 이중 인증을 켠 Apple 계정 | Google 계정, 만 18세 이상 |
| 관리 화면 | KDP Bookshelf | iTunes Connect | Books Partner Center |
| 본문 파일 | EPUB, DOCX, KPF | EPUB | EPUB, PDF |
| 파일 검증 | Kindle Previewer 권장 | 최신 EPUBCheck 통과 필수 | 업로드 후 자동 처리 |
| 전자책 ISBN | 불필요 | 선택 | 불필요 (없으면 GGKEY 부여) |
| 저자 수익률 | 70% 또는 35% | 70% (가격 무관) | 70% (일부 국가 판매분은 52%) |
| 70% 적용 가격 | $2.99~$12.99 (Amazon.com) | 제한 없음 | 제한 없음 |
| 파일 전송비 | 70% 선택 시 차감 | 없음 | 해당 안내 없음 |
| 한국 은행 계좌 | 지원 목록에 없음 | 지원 (원화 계좌 최소 $50) | 지원 |
| 지급 시기 | 판매 월말 기준 약 60일 후 | 회계월 첫 금요일부터 45일 이내 | 다음 달 15일경 |
| 게시 소요 | 72시간 이내 | iTunes Connect 표시까지 최대 24시간 | 게시 후 24시간 이내 |

---

## 3. 공통 준비: 파일, 표지, 메타데이터

### 3.1 본문 파일

마스터 파일은 **리플로우형 EPUB 3**으로 만드십시오.

- 장 제목에는 제목 스타일을 적용하고, 클릭되는 목차를 넣습니다.
- 언어 메타데이터를 영어(`en`)로 지정합니다. 한국어판을 복제해 작업하면 `ko`가 남기 쉽습니다.
- 쪽 번호, 머리말, 꼬리말은 뺍니다.
- 표지 이미지를 EPUB 안에도 넣습니다. 구글이 이를 요구합니다.
- 내부 이미지는 한 장당 400만 화소 이하로 줄입니다. 애플 안내 기준입니다.
- 파일은 2GB 미만이어야 합니다. 애플은 1GB 미만을 권합니다.

MOBI는 쓰지 마십시오. KDP는 리플로우형은 2021년 8월 1일, 고정 레이아웃은 2025년 3월 18일에 MOBI 지원을 끝냈습니다.

### 3.2 EPUBCheck 검증

EPUBCheck는 W3C를 대신해 DAISY 컨소시엄이 관리하는 EPUB 공식 적합성 검사 도구입니다. 확인일 기준 최신 정식 버전은 5.4.0이고, EPUB 2와 EPUB 3을 모두 검사합니다.

![EPUBCheck 공식 GitHub 저장소](images/01_epubcheck_github.png)
*그림 1. EPUBCheck 공식 저장소. Releases에서 최신 버전을 내려받습니다. ([github.com/w3c/epubcheck](https://github.com/w3c/epubcheck))*

자바를 설치한 뒤 다음과 같이 실행합니다.

```bash
java -jar epubcheck.jar mybook_en.epub
```

ERROR와 FATAL은 0건이어야 합니다. WARNING도 가능하면 모두 고칩니다. 통과한 뒤에는 Kindle Previewer와 Apple Books 앱에서 실제 화면을 확인하십시오. EPUBCheck는 문법만 검사하고 보기 좋은지는 알려 주지 않습니다.

### 3.3 표지

| 항목 | KDP | Apple Books | Google Play Books |
| :--- | :--- | :--- | :--- |
| 권장 또는 최소 크기 | 권장 1600 x 2560 px (가로 x 세로) | 짧은 변 1400 px 이상 | 최소 640 px, 최대 7200 px |
| 형식 | JPEG, PNG, GIF, TIFF | JPEG, PNG | JPEG, PNG, TIFF, PDF |
| 비고 | 최대 50MB | RGB | 파일당 2GB 미만 |

**1600 x 2560 px, RGB, JPEG 한 장이면 세 곳의 규격을 모두 충족합니다.** 다만 이 크기는 약 410만 화소라서 애플의 내부 이미지 기준을 조금 넘습니다. EPUB 안에 넣는 표지는 1500 x 2400 px(360만 화소)로 줄이십시오.

### 3.4 메타데이터

세 곳에 같은 내용을 넣도록 문서 하나로 미리 정리합니다.

| 항목 | 작성 요령 |
| :--- | :--- |
| 제목, 부제 | 표지에 적힌 문구와 정확히 일치시킵니다 |
| 저자명 | 영문 표기를 하나로 통일합니다. 필명은 여기에 씁니다 |
| 번역자 | 번역자가 있으면 기여자로 등록합니다 |
| 책 소개 | 영어로 새로 씁니다. 첫 두 문장에 독자가 얻을 것을 적습니다. 애플은 최소 50자를 요구합니다 |
| 분류 | BISAC 기준으로 주 분류와 보조 분류를 고릅니다 |
| 출판사명 | 1인 출판이면 본인 이름이나 등록한 출판사명 |
| 최초 출간일 | 다른 곳에서 먼저 냈다면 그 날짜 |

### 3.5 ISBN

세 플랫폼 모두 전자책에는 ISBN이 없어도 됩니다. 이미 받은 전자책 ISBN이 있으면 입력하십시오. 종이책 ISBN을 전자책에 다시 쓰거나 한국어판 ISBN을 영문판에 쓰면 안 됩니다. 판형과 언어가 다르면 별도의 번호가 필요합니다.

### 3.6 권리와 AI 사용

- 한국어판을 출판사와 계약했다면 **영어 번역권과 해외 전자책 배포권**이 본인에게 있는지 계약서에서 확인합니다.
- 글꼴, 사진, 인용문의 사용 범위에 해외 전자책이 포함되는지 확인합니다.
- **KDP는 AI가 생성한 글, 이미지, 번역을 신고하도록 요구합니다.** AI로 번역했다면 신고 대상입니다. 본인이 쓴 글을 AI로 다듬은 정도의 'AI 보조'는 신고 의무가 없습니다.

---

## 4. Amazon KDP

> 화면 안내: 이 문서를 만든 브라우저에서 kdp.amazon.com 접속이 차단되어 KDP 화면은 넣지 못했습니다. 직접 캡처할 위치는 [4.6](#46-추가할-kdp-화면)에 정리했습니다.

### 4.1 가입

1. [kdp.amazon.com](https://kdp.amazon.com)에 접속합니다.
2. 기존 아마존 계정으로 로그인하거나, **Sign up > Create your KDP account**에서 이름, 이메일, 비밀번호를 입력합니다.
3. 2단계 인증을 완료합니다.
4. **Your Account**에서 신원, 정산, 세금 정보를 입력합니다.

**이름은 실명으로 넣으십시오.** 정산과 세금 서식이 이 이름으로 발행됩니다. 신원 확인을 요청받으면 계정의 이름과 국가가 신분증과 일치해야 하고, 표기 언어까지 같아야 합니다. 영문 이름을 쓴다면 여권이 가장 무난합니다. 필명은 도서 등록 화면의 저자란에 씁니다.

### 4.2 도서 등록

Bookshelf에서 **Create > Kindle eBook**을 선택하고 세 단계를 진행합니다.

| 단계 | 입력 내용 |
| :--- | :--- |
| 1. Details | 언어(English), 제목, 저자, 소개, 키워드, 분류 |
| 2. Content | DRM 선택, 본문 업로드, 표지 업로드, AI 콘텐츠 신고, 미리보기 |
| 3. Pricing | KDP Select 여부, 판매 지역, 로열티(70% 또는 35%), 가격 |

아마존 스토어에는 72시간 이내에 표시됩니다.

### 4.3 정산 계좌: 한국 저자의 가장 큰 관문

KDP는 은행이 있는 국가에 따라 지급 방법을 정합니다. 공식 목록에는 일본, 홍콩, 싱가포르, 태국 등이 있지만 **한국은 없습니다.** 목록에 없는 국가는 직접 입금과 전신 송금이 지원되지 않을 수 있다고 안내합니다. 과거 KDP 커뮤니티 운영자도 한국 은행 계좌는 지원하지 않는다고 답한 적이 있습니다.

가입 직후 다음 순서로 확인하십시오.

1. **Getting Paid > Add a bank account**의 국가 목록에 한국이 있는지 봅니다. 정책이 바뀌었을 수 있으므로 이 화면이 최종 기준입니다.
2. 없으면 KDP의 [결제 서비스 제공업체(PSP) 안내](https://kdp.amazon.com/en_US/help/topic/GD9NN4LS8ZDU8XZ7)에서 허용 업체와 조건을 확인합니다. 이런 업체가 발급한 해외 계좌로 받는 방식입니다. 계정에 따라 PSP 계좌가 거부될 수 있고, 그 경우 지급과 출간이 보류됩니다.
3. 수표를 고를 수 있는지 확인합니다. 최소 지급액은 $100이고, 국내 은행의 추심 수수료와 기간도 따져야 합니다.

직접 입금에는 최소 지급액이 없습니다. 인세는 판매가 보고된 달의 말일부터 약 60일 뒤에 지급됩니다. 1월 판매분은 3월 말에 나옵니다.

### 4.4 로열티

| 선택 | 조건 (Amazon.com) | 저자 몫 |
| :--- | :--- | :--- |
| 70% | 정가 $2.99~$12.99, 지정 판매 지역 | 정가의 70%에서 파일 전송비를 뺀 금액 |
| 35% | 정가 $0.99~$200 (3MB 이상은 최저가가 오름) | 정가의 35%, 전송비 없음 |

**70% 구간의 상한은 2026년 7월 7일부터 $9.99에서 $12.99로 올랐습니다.** $9.99로 안내하는 자료는 옛 기준입니다. 70%를 선택해도 지정 지역 밖의 판매에는 35%가 적용됩니다.

### 4.5 KDP Select 주의

KDP Select에 가입하면 구독 서비스에 책이 들어가고 읽힌 쪽수만큼 수익을 받습니다. 대신 가입 기간(90일 단위) 동안 **전자책을 다른 곳에서 팔 수 없습니다.** 애플과 구글에 함께 내려면 Pricing 단계에서 가입란을 선택하지 말고, 자동 갱신도 꺼져 있는지 확인하십시오.

### 4.6 추가할 KDP 화면

아래 파일명으로 저장해 `images` 폴더에 넣으면 됩니다. 계좌번호, 납세자번호, 주소는 반드시 가리십시오.

| 파일명 | 캡처할 화면 |
| :--- | :--- |
| `kdp_01_signup.png` | KDP 첫 화면의 Sign up 버튼 |
| `kdp_02_account.png` | Your Account의 신원 정보 |
| `kdp_03_bank_country.png` | Add a bank account의 국가 목록 |
| `kdp_04_details.png` | 도서 등록 1단계 |
| `kdp_05_ai_disclosure.png` | 2단계의 AI 콘텐츠 신고 문항 |
| `kdp_06_pricing.png` | 3단계의 Select 가입란과 로열티 선택 |

---

## 5. Apple Books

### 5.1 준비물

![애플 계정 준비물](images/02_apple_account_requirements.png)
*그림 2. 애플이 안내하는 가입 준비물. ([Apple Books Partner Support](https://itunespartner.apple.com/books/support/4850-create-apple-books-account))*

- 이중 인증을 켜고 신용카드를 등록한 Apple 계정
- 전자책 배포 권리
- 본인 또는 회사를 대표해 서명할 권한
- **회사이거나 미국 거주 개인이면 미국 납세자번호**

**개인으로 낼지 법인으로 낼지 먼저 정하십시오.** 한국 거주 개인은 가입 단계에서 미국 납세자번호가 필요 없습니다. 한국 법인은 IRS에서 EIN을 먼저 받아야 합니다. 새로 받은 번호는 IRS 데이터베이스에 반영되기까지 몇 주가 걸릴 수 있습니다.

### 5.2 가입 절차

1. [Apple Books for Authors](https://authors.apple.com)에서 iTunes Connect 가입을 시작합니다.
2. 출판사 유형으로 **Individual**(개인) 또는 **Organization**(법인)을 고르고 법적 이름을 입력합니다.
3. 이메일 인증 링크를 누르고 iTunes Connect에 로그인합니다.
4. **Business** 메뉴에서 법적 정보를 등록합니다.
5. 무료 배포만 할지 유료 판매도 할지 선택합니다. 유료 판매에는 **Paid Books** 계약이 필요합니다.
6. 세금 서식과 은행 계좌를 입력합니다.
7. EU 디지털서비스법(DSA)상 판매업자(trader)인지 답합니다. 판매업자는 주소와 연락처를 제출해야 합니다.

![iTunes Connect 로그인 화면](images/03_apple_itunes_connect_login.png)
*그림 3. iTunes Connect 로그인. 계약, 세금, 계좌, 가격을 모두 여기서 관리합니다. ([itunesconnect.apple.com](https://itunesconnect.apple.com))*

필명으로 판매자명을 표시하려면 세금과 계좌 입력을 마친 뒤 Contact Us에서 **DBA/Pen Name**을 신청합니다. 증빙 서류가 필요합니다.

### 5.3 도서 등록

![애플 출판 포털](images/04_apple_publishing_portal.png)
*그림 4. 출판 포털. 계정이 있으면 Sign in, 없으면 Create iTunes Connect Account를 누릅니다. ([authors.apple.com/epub-upload](https://authors.apple.com/epub-upload))*

1. 출판 포털에서 **Submit a New Book**을 누릅니다.
2. EPUB, 표지, 샘플을 올립니다. 샘플은 따로 만들지 않아도 애플이 자동으로 생성합니다.
3. 제목, 저자, 소개를 입력합니다.
4. 분류와 언어를 고릅니다. 아동, 청소년 도서는 대상 연령이 필수입니다.
5. 출판사명과 최초 출간일을 입력하고 iTunes Connect로 보냅니다.
6. iTunes Connect에서 책을 선택하고 **Rights and Pricing**에서 가격과 판매 국가를 정합니다.

**6번을 빠뜨리면 업로드가 끝나도 판매되지 않습니다.** 책이 iTunes Connect에 나타나기까지 최대 24시간이 걸립니다.

### 5.4 ISBN은 선택

![애플 메타데이터 표의 ISBN 항목](images/05_apple_isbn_optional.png)
*그림 5. ISBN은 선택 항목이며 필수 표시가 없습니다. ([Metadata](https://itunespartner.apple.com/books/support/12-metadata))*

필수 항목은 책을 식별하는 고유 번호인 **Vendor ID**입니다. ISBN이 있으면 Vendor ID도 같은 번호로 맞춥니다. ISBN은 처음 제출할 때 넣어야 하고 나중에 추가할 수 없습니다.

### 5.5 정산

![애플 최소 지급액 표의 한국 항목](images/06_apple_payment_threshold_korea.png)
*그림 6. 한국 원화 계좌의 최소 지급액은 $50입니다. ([Minimum Payment Threshold](https://help.apple.com/itc/bookspayments/#/itc7e4856ed7))*

- 한국 은행의 원화 계좌를 등록할 수 있고, 최소 지급액은 **$50**입니다.
- 표에 없는 국가와 통화 조합은 $40입니다.
- 각 회계월의 첫 금요일부터 45일 이내에 지급됩니다.
- 예금주명은 은행에 등록된 영문 표기와 정확히 같아야 합니다.

### 5.6 연말 일정

애플은 **2026년 12월 21일부터 28일까지 변경을 하지 않도록 권합니다.** 2027년 1월 4일 출간 도서의 납품 마감도 12월 14일로 이미 지났습니다. 지금 준비 중이라면 이 기간이 지난 뒤 제출하고, 출간일은 1월 중순 이후로 잡으십시오.

---

## 6. Google Play Books

### 6.1 가입

![구글 파트너 센터 첫 화면](images/07_google_partner_center.png)
*그림 7. Books Partner Center. Get started를 누르고 Google 계정으로 로그인합니다. ([play.google.com/books/publish](https://play.google.com/books/publish/))*

1. **Get started**를 누르고 Google 계정으로 로그인합니다. 개인 메일보다 출판 전용 계정이 관리하기 쉽습니다.
2. 계정 정보와 연락처를 입력하고 약관에 동의합니다.
3. **Payment Center**에서 결제 프로필을 만들고 은행 계좌를 인증합니다.
4. 미국에서 팔거나 미국 달러로 팔면 세금 정보도 제출합니다.

구글은 가입이 몇 분이면 된다고 안내합니다. 공식 도움말에서 며칠이 걸리는 별도의 승인 절차는 찾지 못했습니다. 다만 계정별로 추가 확인을 요청받을 수 있으니 여유를 두십시오.

### 6.2 한국 지원 여부

![구글 지원 국가 표의 한국 행](images/08_google_korea_supported.png)
*그림 8. 한국은 전자책 판매자 가입, 구매, 지급을 모두 지원합니다. 오디오북은 판매할 수 없습니다. ([Supported countries](https://support.google.com/books/partner/table/6052428?hl=en))*

세 플랫폼 가운데 **한국 저자가 시작하기 가장 쉬운 곳**입니다. 한국 사업장 주소와 한국 은행 계좌로 받을 수 있습니다.

### 6.3 도서 등록

![구글 도서 추가 절차](images/09_google_add_book.png)
*그림 9. 도서 추가 절차. ([Add a single book](https://support.google.com/books/partner/answer/3289675?hl=en))*

1. **Book Catalog > Add book**을 누릅니다.
2. 설정 템플릿과 판매 방식을 고릅니다.
3. ISBN을 입력하거나 **Get a Google book ID (GGKEY)**를 선택합니다.
4. **Book Info**에 서지 정보를 입력합니다.
5. **Content**에 EPUB과 표지를 올립니다. PDF도 함께 올리면 독자가 원본 레이아웃과 리플로우 화면 중에서 고를 수 있습니다.
6. **Pricing**에서 가격과 판매 국가를 정합니다.
7. **Review**에서 확인하고 **Publish**를 누릅니다. 24시간 이내에 게시됩니다.

### 6.4 수익률과 정산

![구글 수익 배분 안내](images/10_google_revenue_split.png)
*그림 10. 수익 배분 안내. ([Revenue Split FAQs](https://support.google.com/books/partner/answer/9331459?hl=en))*

- 새 약관에 동의한 파트너는 60개국 이상에서 **70%**를 받습니다. 책 가격과는 무관합니다.
- **한국, 일본, 대만, 홍콩, 싱가포르, 인도, 인도네시아, 말레이시아, 필리핀, 태국, 베트남 판매분은 70% 대상이 아닙니다.** 기본 배분율은 52%입니다. 저자의 거주지가 아니라 구매자의 국가가 기준이므로 미국 독자에게 팔면 70%입니다.
- 매월 15일 또는 다음 영업일에 전월 판매분을 지급합니다. 은행 처리에 최대 15영업일이 더 걸릴 수 있습니다.
- 최소 지급액은 통화마다 다르며 Payment Center의 결제 프로필에 표시됩니다.

---

## 7. 미국 세금: W-8BEN과 조약 세율

> 이 장은 일반 정보이며 세무 자문이 아닙니다. 법인이거나 금액이 크면 세무사와 상의하십시오.

### 7.1 어떤 서식을 쓰나

| 신분 | 서식 |
| :--- | :--- |
| 한국 거주 개인 | W-8BEN |
| 한국 법인 | W-8BEN-E |

세 곳 모두 온라인 문답에 답하면 알맞은 서식으로 연결됩니다. 종이로 보낼 필요는 거의 없습니다.

### 7.2 세율

- 기본 원천징수율은 **30%**입니다. 대상은 미국에서 발생한 소득입니다.
- 한미 조세조약은 일반 사용료를 15%, **어문 및 예술 저작권 사용료를 10%**로 제한합니다. 근거는 조약 제14조입니다.
- 서식을 냈다고 자동으로 10%가 되지는 않습니다. **조약 혜택을 신청하고 납세자번호를 넣어야** 세율이 내려갑니다.

### 7.3 작성 요령

1. 거주 국가로 Korea, Republic of(South Korea)를 고릅니다.
2. 납세자번호란에 미국 번호가 없으면 한국의 납세자번호를 넣습니다. 개인은 주민등록번호, 법인은 사업자등록번호가 통상 이에 해당합니다.
3. 조약 혜택 문항에서 한국을 선택합니다.
4. 소득 유형은 **저작권(copyright) 사용료**로 고르고, 표시된 세율이 10%인지 확인합니다. 15%로 나오면 소득 유형을 잘못 골랐을 가능성이 있습니다.
5. 이름은 계정, 신분증, 은행과 같은 영문 표기로 씁니다.

애플의 세금 화면은 미국 번호(SSN, ITIN, EIN)를 기준으로 안내합니다. 한국 번호만으로 조약 세율이 적용되는지는 제출 화면이나 애플 지원팀에 확인하십시오.

### 7.4 한국 신고

해외 플랫폼 인세도 한국에서 신고해야 하는 소득입니다. 미국에서 낸 세금은 외국납부세액공제 대상이 될 수 있으니 플랫폼이 발급하는 **1042-S**와 월별 정산서를 보관하십시오.

---

## 8. 가격 정하기

책 한 권당 저자 몫입니다. 세금과 KDP 파일 전송비를 빼기 전 금액이고, 미국 독자에게 정가로 판매한 경우를 가정했습니다.

| 정가 | KDP | Apple Books | Google Play Books |
| ---: | ---: | ---: | ---: |
| $1.99 | $0.70 (35%) | $1.39 | $1.39 |
| $2.99 | $2.09 (70%) | $2.09 | $2.09 |
| $9.99 | $6.99 (70%) | $6.99 | $6.99 |
| $12.99 | $9.09 (70%) | $9.09 | $9.09 |
| $14.99 | $5.25 (35%) | $10.49 | $10.49 |

- **세 곳에 같은 가격으로 내려면 $2.99~$12.99가 유리합니다.** $14.99로 올리면 KDP 수익은 $12.99일 때보다 오히려 줄어듭니다.
- 이미지가 많은 책은 KDP 전송비가 커집니다. 업로드 후 Pricing 화면의 예상 로열티를 보고 70%와 35%를 비교하십시오.
- 세 곳의 가격을 똑같이 맞추십시오. 애플은 KDP와 달리 가격 맞춤을 하지 않는다고 비교표에서 밝히고 있습니다. 다른 곳의 가격이 더 낮으면 아마존이 판매가를 맞춰 내릴 수 있습니다.

---

## 9. 권장 진행 순서

| 순서 | 할 일 | 이유 |
| :--- | :--- | :--- |
| 1 | 개인과 법인 중 출간 명의 결정 | 세금 서식, 계좌, 애플 EIN이 모두 달라집니다 |
| 2 | 영어 번역권과 해외 배포권 확인 | 권리가 없으면 이후 작업이 무의미합니다 |
| 3 | 세 플랫폼 가입, KDP 계좌 국가 목록 확인 | 대기 시간이 생기는 작업입니다 |
| 4 | 영문 교정, EPUB 3 제작, EPUBCheck 통과 | 원고와 병행할 수 있습니다 |
| 5 | Google Play Books 출간 | 한국 계좌를 지원하고 절차가 단순해 첫 시험에 알맞습니다 |
| 6 | Amazon KDP 출간 | 정산 방법을 확정한 뒤 진행합니다 |
| 7 | Apple Books 출간 | 검증이 가장 엄격하고 연말 제한이 있습니다 |
| 8 | 각 스토어에서 구매 화면 점검 | 표지, 소개, 가격, 샘플을 확인합니다 |

같은 날 동시에 내고 싶다면 5~7번을 모두 제출해 두고 출간일만 맞추십시오.

---

## 10. 출간 전 체크리스트

**권리와 명의**

- [ ] 영어 번역권과 해외 전자책 배포권을 확인했다
- [ ] 계정, 신분증, 은행, 세금 서식의 영문 이름이 모두 같다
- [ ] 글꼴과 이미지의 사용 범위에 해외 전자책이 포함된다

**파일**

- [ ] EPUBCheck에서 ERROR와 FATAL이 0건이다
- [ ] 언어 메타데이터가 `en`이다
- [ ] 목차 링크가 모두 작동한다
- [ ] 내부 이미지가 한 장당 400만 화소 이하이다
- [ ] 표지가 1600 x 2560 px, RGB, JPEG이다
- [ ] Kindle Previewer와 Apple Books 앱에서 화면을 확인했다
- [ ] 영어 원어민 교정을 마쳤다

**계정과 세금**

- [ ] W-8BEN 또는 W-8BEN-E를 제출했고 적용 세율을 확인했다
- [ ] KDP 정산 방법을 확정했다
- [ ] 애플 Paid Books 계약이 활성 상태이다
- [ ] 구글 은행 계좌 인증을 마쳤다

**등록**

- [ ] KDP Select에 가입하지 않았다 (세 곳 동시 판매 시)
- [ ] AI 생성 콘텐츠를 사실대로 신고했다
- [ ] 세 곳의 가격과 메타데이터가 같다
- [ ] 애플 Rights and Pricing에서 가격과 판매 국가를 지정했다

---

## 11. 확인하지 못한 항목

출간 전에 직접 확인해야 합니다.

- **KDP의 한국 계좌 지원.** 확인한 목록은 2026년 10월 27일에 저장된 사본입니다. 계정의 국가 목록이 최종 기준입니다.
- **KDP Select의 독점 조건, 아마존의 가격 맞춤.** 널리 알려진 조건이지만 이번에 공식 약관 원문을 다시 확인하지는 못했습니다.
- **애플 심사 기간.** 24~72시간이라는 안내가 있으나 공식 문서에서 찾지 못했습니다.
- **애플에서 한국 납세자번호로 조약 세율이 적용되는지 여부.**
- **애플 최소 지급액.** 공식 가이드의 현재 게시본이지만 저작권 표기는 2024년입니다.
- **로그인 이후의 화면.** 로그인이 필요한 화면은 캡처하지 않았습니다. 메뉴 이름이 조금 다를 수 있습니다.

---

## 12. 출처

**Amazon KDP**

- [Create a KDP Account](https://kdp.amazon.com/en_US/help/topic/G200620010)
- [Verify your identity](https://kdp.amazon.com/en_US/help/topic/GH7TYHP6FR9QAUM9)
- [KDP Payment Options](https://kdp.amazon.com/en_US/help/topic/GJD7DFFX6X88AK46)
- [When will I get paid?](https://kdp.amazon.com/en_US/help/topic/GK2MKZUL6U3SFBPZ)
- [Payment Service Provider Program FAQ](https://kdp.amazon.com/en_US/help/topic/GD9NN4LS8ZDU8XZ7)
- [KDP Community: 한국 은행 계좌 관련 운영자 답변](https://www.kdpcommunity.com/s/question/0D58V00007fVh1VSAS/problem-of-adding-bank-account?language=en_US)
- [eBook List Price Requirements](https://kdp.amazon.com/en_US/help/topic/G200634560)
- [Supported eBook formats](https://kdp.amazon.com/en_US/help/topic/G200634390)
- [MOBI Support FAQ](https://kdp.amazon.com/en_US/help/topic/GULSQMHU5MNH4EZM)
- [Cover Image Guidelines](https://kdp.amazon.com/en_US/help/topic/G6GTK3T3NUHKLEFX)
- [Metadata Guidelines](https://kdp.amazon.com/en_US/help/topic/G201097560)
- [Content Guidelines (AI 콘텐츠)](https://kdp.amazon.com/en_US/help/topic/G200672390)
- [Tax Information Interview Guide](https://account.kdp.amazon.com/tax-interview/help?locale=en_US&nodeId=201447640)

**Apple Books**

- [Apple Books for Authors](https://authors.apple.com/)
- [Create an Apple Books account](https://itunespartner.apple.com/books/support/4850-create-apple-books-account)
- [Publish your book from the web](https://authors.apple.com/support/4574-publish-book-from-web)
- [Prepare your book](https://itunespartner.apple.com/books/support/9-prepare-book)
- [Metadata](https://itunespartner.apple.com/books/support/12-metadata)
- [Apple Books Publisher User Guide](https://help.apple.com/itc/bookspublisher/en.lproj/static.html)
- [Agreements, tax, banking, and compliance](https://itunespartner.apple.com/books/support/42-agreements-tax-banking)
- [Required tax forms](https://itunespartner.apple.com/books/support/7-required-tax-forms)
- [Provide banking information](https://itunespartner.apple.com/books/support/4849-provide-banking-information-itunes-connect)
- [Payments and Financial Reports Guide](https://help.apple.com/itc/bookspayments/)
- [2026 Holiday season delivery schedule](https://itunespartner.apple.com/books/support/5634-holiday-season-delivery-schedule-2026)

**Google Play Books**

- [Books Partner Center](https://play.google.com/books/publish/)
- [판매 체크리스트](https://support.google.com/books/partner/checklist/4489282?hl=en)
- [Supported countries](https://support.google.com/books/partner/table/6052428?hl=en)
- [Add a single book](https://support.google.com/books/partner/answer/3289675?hl=en)
- [Book file guidelines](https://support.google.com/books/partner/answer/3424254?hl=en)
- [ISBNs](https://support.google.com/books/partner/answer/3431108?hl=en)
- [Revenue Split FAQs](https://support.google.com/books/partner/answer/9331459?hl=en)
- [Get paid with your earnings](https://support.google.com/books/partner/answer/6009580?hl=en)
- [US tax information FAQ](https://support.google.com/books/partner/answer/10722804?hl=en)

**세금과 도구**

- [IRS: 한미 조세조약](https://www.irs.gov/pub/irs-trty/korea.pdf)
- [IRS: Tax Treaty Table 1](https://www.irs.gov/pub/irs-lbi/tax-treaty-table-1.pdf)
- [IRS: Form W-8BEN 작성 안내](https://www.irs.gov/instructions/iw8ben)
- [EPUBCheck](https://github.com/w3c/epubcheck)

화면 이미지의 저작권은 각 회사에 있습니다. 2026년 12월 24일에 공개 페이지를 캡처했습니다.
