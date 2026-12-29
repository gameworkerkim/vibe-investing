import { motionButton, network, pickLang, rememberLang } from '/motion.js';
const I18N = {
  ko: {
    skip: '본문으로 이동', 'brand-sub': 'AI 뉴스 허브 · LLM 파트너',
    'nav-products': '상품', 'nav-sample': '샘플 데이터', 'nav-pricing': '가격', 'nav-validation': '8주 실증', 'nav-contact': '문의', 'nav-cta': '실증 문의', 'lang-label': '언어',
    'hero-title': '한국어·K-컬처 답변 정확도를 높이는 검증 데이터 피드',
    'hero-lead': 'K-POP, 한국 문화, 한국 기업·정책 질문에 답할 때 쓰는 검증 데이터 피드입니다. 문장마다 확인 상태와 출처, 정정 이력을 붙입니다. 월간 이용자 1천만 명 이하 서비스는 월 999.95달러로 시작할 수 있습니다.',
    'hero-cta1': '8주 실증 문의', 'hero-cta2': '내 요금 계산하기', 'motion-pause': '움직임 멈추기', 'motion-play': '움직임 재생하기',
    'calc-label': '우리 서비스의 월간 이용자', 'calc-users': '{n} 명', 'calc-news': '제휴 뉴스도 함께 쓰기', 'calc-fee': '월 요금', 'calc-year': '연 {n}', 'calc-quota': '월 조회 {n} 포함', 'calc-docs': '월 조회 {n}, 뉴스 문서 {d} 포함',
    'stat1-num': 'P95 60분', 'stat1-label': '원문 변경부터 고객 통지까지, 서비스 시간(한국 시각 09~21시) 기준',
    'stat2-num': '8주', 'stat2-label': '유료 실증으로 오류율과 비용 효과를 먼저 측정',
    'stat3-num': '근거 필수', 'stat3-label': '권리 근거가 없는 항목은 공급하지 않음',
    'hero-note': 'Closed Beta 서비스입니다. 가격과 기준은 제안서 기준이며 실제 계약 전 확인이 필요합니다.',
    'products-title': '질문에 맞는 검증 데이터를 고릅니다',
    'products-lead': '아티스트, 멤버, 음반, 차트, 공연, 공식 발표를 엔터티 단위로 구조화하고 항목마다 검증 상태, 근거 링크, 버전, 정정 이력을 붙입니다.',
    'p1-title': 'K-컬처 검증 피드', 'p1-desc': '50팀에서 300팀으로 확대. 정정 이력, 동명이인 구분, 다국어 이름을 포함합니다. 가사·사진·영상·음원은 제외합니다.', 'p1-buyer': '소비자 LLM, 검색 서비스',
    'p2-title': '뉴스 그라운딩 API', 'p2-desc': '제휴 언론사 기사의 답변 시점 검색과 인용. 출처 정보와 수정 이력을 함께 제공합니다.', 'p2-buyer': '검색형 LLM, 기업 AI',
    'p3-title': '다국어 정본', 'p3-desc': '한국어 원문을 기준으로 영어, 일본어, 중국어, 스페인어, 인도네시아어 번역과 정정을 연동합니다.', 'p3-buyer': '해외 서비스',
    'p4-title': '평가 서비스', 'p4-desc': 'K-POP 환각 벤치마크, 출시 전 한국 문화 정확성 평가, 상시 모니터링을 제공합니다.', 'p4-buyer': '모든 LLM 사업자',
    'delivery-title': '전달 방식', 'delivery-api': '실시간 API', 'delivery-mcp': 'MCP 서버', 'delivery-webhook': '변경 푸시(웹훅)', 'delivery-snapshot': '일 1회 스냅샷',
    'docs-link': 'API, MCP, 웹훅 연동 문서 보기', 'docs-note': '조회 API는 제공 중입니다. 시험 키로 먼저 호출해 볼 수 있습니다.', 'sandbox-link': 'API 모의 시험', 'docs-short': '연동 문서',
    'sample-title': '검증된 문장 샘플',
    'sample-lead': '확인된 문장과 출처, 버전, 정정 이력, 이용 권한을 그대로 보여줍니다. 문장 단위로 상태가 기록되며 기사 전체에 “팩트체크 완료”를 표시하지 않습니다.',
    'sample-refresh': '새로고침', 'sample-license-note': '학습 이용은 기본 불가이며 계약에 따라 별도 협의합니다. 검색과 표시 권한은 출처별로 기록됩니다.',
    'sample-loading': '샘플 데이터를 불러오는 중입니다…', 'sample-empty': '공개된 확인 문장이 아직 없습니다. 관리자가 기사를 게시하고 문장 상태를 지정하면 여기에 표시됩니다.',
    'sample-error': '샘플 데이터를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
    'sample-version': '버전', 'sample-checked': '확인 시각', 'sample-language': '언어', 'sample-sources': '출처', 'sample-history': '정정 이력', 'sample-license': '이용 권한',
    'sample-license-search': '검색·표시 허용', 'sample-license-training-allowed': '학습 허용', 'sample-license-training-off': '학습 불가',
    'status-announced': '발표 확인', 'status-cross_checked': '교차 검증', 'status-corrected': '정정', 'status-unverified': '미확인',
    'pricing-title': '월간 이용자 수에 따라 정하는 요금',
    'pricing-lead': '소비자 서비스 1개, 비독점, 검색·답변 표시권 기준입니다. 연중에는 구간을 올리지 않고, 갱신할 때 직전 3개월 평균 이용자로 다시 정합니다.',
    'th-users': '월간 이용자', 'th-price': '월 요금', 'th-quota': '월 포함 조회', 'th-overage': '초과 1,000건당',
    'row1-users': '1천만 명 이하', 'row1-price': '999.95달러', 'row1-year': '11,999.40달러', 'row1-quota': '20만 건', 'row1-overage': '6달러',
    'row2-users': '5천만 명 이하', 'row2-price': '4,995달러', 'row2-year': '59,940달러', 'row2-quota': '125만 건', 'row2-overage': '5달러',
    'row3-users': '1억 명 이하', 'row3-price': '9,995달러', 'row3-year': '119,940달러', 'row3-quota': '250만 건', 'row3-overage': '4.5달러',
    'row4-users': '3억 명 이하', 'row4-price': '29,995달러', 'row4-year': '359,940달러', 'row4-quota': '1,000만 건', 'row4-overage': '4달러',
    'row5-users': '5억 명 미만', 'row5-price': '49,995달러', 'row5-year': '599,940달러', 'row5-quota': '2,000만 건', 'row5-overage': '3.5달러',
    'row6-users': '5억 명 이상 또는 글로벌 통합', 'row6-price': '99,995달러', 'row6-year': '1,199,940달러', 'row6-quota': '5,000만 건', 'row6-overage': '3달러',
    'th-year': '연 환산',
    'global-title': '글로벌 통합 계약',
    'global-desc': '이용자가 5억 명 미만이어도 자사 전 제품과 개발자 API, 기업용 제품에 함께 쓰려면 이 계약을 이용합니다. 정정 내용을 바로 받는 변경 푸시(웹훅)를 포함합니다. 개발자 API에만 쓰려는 작은 서비스는 별도로 견적합니다.',
    'pricing-note4': '제품이나 국가를 한정하면 그 범위의 이용자 수로 구간을 정합니다. 모델 학습권은 포함하지 않습니다.',
    'pricing-note1': '12개월 선납 시 최대 10% 할인합니다. 실증비 공제와 함께 적용하지 않습니다. 요금은 세금 별도입니다.',
    'pricing-note2': '기업 내부용 피드는 월 999.95달러(월 20만 건 포함)부터입니다.',
    'news-title': '제휴 뉴스를 함께 쓸 때',
    'news-lead': '뉴스 그라운딩 API로 제휴 통신사와 언론사의 기사를 검색하고 인용합니다. 검증 피드 요금에 아래 금액을 더합니다.',
    'th-news-add': '제휴 뉴스 추가(월)',
    'th-news-docs': '월 포함 문서',
    'th-news-total': '합계(월)',
    'th-news-year': '합계(연)',
    'news-note1': '포함량을 넘으면 유효 문서 1,000건당 5달러입니다. 같은 문서의 재전송과 정정 통지는 세지 않습니다.',
    'news-note2': '제휴 뉴스는 언론사 계약이 확정된 뒤 제공합니다. 제공 매체와 이용 범위는 계약서에 적습니다.',
    'news-note3': '이미 직접 계약한 매체가 있으면 그 매체를 빼고 견적합니다.',
    'news1-add': '5,000달러', 'news1-docs': '100만 건', 'news1-total': '5,999.95달러', 'news1-year': '71,999.40달러',
    'news2-add': '5,000달러', 'news2-docs': '100만 건', 'news2-total': '9,995달러', 'news2-year': '119,940달러',
    'news3-add': '10,000달러', 'news3-docs': '200만 건', 'news3-total': '19,995달러', 'news3-year': '239,940달러',
    'news4-add': '40,000달러', 'news4-docs': '1,000만 건', 'news4-total': '69,995달러', 'news4-year': '839,940달러',
    'news5-add': '70,000달러', 'news5-docs': '2,000만 건', 'news5-total': '119,995달러', 'news5-year': '1,439,940달러',
    'news6-add': '150,000달러', 'news6-docs': '5,000만 건', 'news6-total': '249,995달러', 'news6-year': '2,999,940달러',
    'validation-title': '먼저 측정하고, 기준을 넘으면 연간 계약',
    'validation-lead': '월간 이용자 5천만 명을 넘는 서비스와 글로벌 통합 계약에 적용합니다. 실증 가격은 15,000달러이며, 연간 계약으로 전환하면 절반을 첫해 청구액에서 공제합니다. 5천만 명 이하는 실증 없이 월 단위로 시작합니다.',
    'w1-title': '평가 세트 확정 · 연동', 'w1-desc': '고객사가 고른 비공개 질문을 포함해 평가 세트를 확정하고 API 또는 MCP로 연동합니다.',
    'w2-title': '일반 검색 · 피드 비교', 'w2-desc': '일반 검색 조건과 피드 연동 조건을 한국어, 영어, 일본어로 비교합니다.',
    'w3-title': '오류율 집계', 'w3-desc': '사건 단위 오류율과 신뢰구간, 중대 오류, 답변률, 근거 링크 일치율을 집계합니다.',
    'w4-title': '경제 효과 보고', 'w4-desc': '외부 검색 호출, 답변 토큰, 재질문률, 응답 시간 변화를 보고하고 실제 조회량 기반 요금 구간을 제안합니다.',
    'validation-pass-title': '합격 기준(제안)', 'validation-pass1': '일반 검색 대비 오류율 상대 30% 이상 감소', 'validation-pass2': '답변률 하락 3%p 이내', 'validation-pass3': '근거 링크 일치율 98% 이상',
    'contract-title': '권리와 정정 책임을 계약에 명시합니다',
    'c1-title': '비독점 기본', 'c1-desc': '독점은 기본료의 3배이며 전 세계 독점은 받지 않습니다.',
    'c2-title': '권리 범위', 'c2-desc': '기본 계약은 검색·답변 표시(그라운딩)권입니다. 학습권은 별도 가격과 기간이며 가중치 공개 모델과 증류는 제외합니다.',
    'c3-title': '표기와 정정', 'c3-desc': '출처 표기와 원문 링크, 정정 반영 시한을 둡니다.',
    'c4-title': '감사', 'c4-desc': '양측 로그를 월별 대조하고 차이가 5%를 넘으면 표본 감사합니다.',
    'c5-title': '책임', 'c5-desc': '회사의 배상 한도는 연 계약금입니다. 고객이 별도로 서명한 계약에서 고의나 중대한 과실로 재판매, 다른 LLM 사업자에 재전송, 비정상 이용을 하면 최소 1천만 달러를 배상합니다.', 'terms-link': '데이터 이용약관',
    'c6-title': '결제', 'c6-desc': '월간 이용자 5천만 명 이하는 월 선불입니다. 그 이상은 12개월 약정에 분기 선불입니다.',
    'contact-title': '8주 실증 범위를 함께 정해 보세요',
    'contact-lead': '실증 범위(제품, 국가, 언어, 연동 방식)를 정하는 1시간 회의와 8주 유료 실증 계약을 제안합니다. 먼저 고객사 서비스의 한국 관련 오답 사례 30개와 권리표 1장을 보내드립니다.',
    'form-company': '회사명', 'form-company-ph': '예: Example AI', 'form-name': '이름', 'form-name-ph': '담당자 이름', 'form-email': '업무 이메일', 'form-product': '관심 상품',
    'opt-k_culture_feed': 'K-컬처 검증 피드', 'opt-news_grounding': '뉴스 그라운딩 API', 'opt-multilingual': '다국어 정본', 'opt-evaluation': '평가 서비스', 'opt-other': '기타',
    'form-message': '문의 내용', 'form-message-ph': '서비스, 대상 국가·언어, 연동 방식, 검토 중인 일정을 적어 주세요.',
    'form-privacy': 'Closed Beta 문의에 답변하고 계약 전에 협의하기 위해 이름, 회사명, 업무 이메일, 문의 내용을 쓰고, 답변을 마친 날부터 1년 뒤에 지웁니다. 정보를 보내지 않으셔도 되지만 그러면 양식으로 답변을 받을 수 없습니다.', 'privacy-link': '개인정보 처리방침', 'form-submit': '실증 문의 보내기', 'form-sending': '보내는 중…',
    'form-success': 'Closed Beta 문의를 접수했습니다. 접수 번호 I-{id}. 담당자가 확인한 뒤 업무 이메일로 회신드립니다. 추가 문의: ceo@betalabs.kr',
    'form-error': '문의를 접수하지 못했습니다. 입력 내용을 확인하고 다시 시도해 주세요.', 'form-invalid': '회사명, 이름, 업무 이메일, 문의 내용을 확인해 주세요.',
    'footer-note': '운영 주체 베타랩스 (Betalabs Inc.) · Closed Beta', 'footer-fan': 'K-Verified 뉴스 허브 팬 화면', 'mobile-cta': '8주 실증 문의',
  },
  en: {
    skip: 'Skip to content', 'brand-sub': 'AI News Hub · LLM Partners',
    'nav-products': 'Products', 'nav-sample': 'Sample data', 'nav-pricing': 'Pricing', 'nav-validation': '8-week pilot', 'nav-contact': 'Contact', 'nav-cta': 'Request a pilot', 'lang-label': 'Language',
    'hero-title': 'Verified data feeds that improve Korean and K-culture answers',
    'hero-lead': 'A verified data feed for questions about K-POP, Korean culture, and Korean companies and policy. Every sentence carries its verification status, sources, and correction history. Services with up to 10M monthly users can start at USD 999.95 per month.',
    'hero-cta1': 'Request the 8-week pilot', 'hero-cta2': 'Estimate my price', 'motion-pause': 'Pause motion', 'motion-play': 'Play motion',
    'calc-label': 'Monthly users of your service', 'calc-users': '{n} users', 'calc-news': 'Add partner news', 'calc-fee': 'Monthly fee', 'calc-year': '{n} per year', 'calc-quota': '{n} queries included each month', 'calc-docs': '{n} queries and {d} news documents included each month',
    'stat1-num': 'P95 60 min', 'stat1-label': 'From source change to customer notice, during service hours (09:00–21:00 KST)',
    'stat2-num': '8 weeks', 'stat2-label': 'Measure error rates and cost impact in a paid pilot first',
    'stat3-num': 'Evidence required', 'stat3-label': 'No item is supplied without a rights basis',
    'hero-note': 'This service is in closed beta. Prices and thresholds come from the proposal and must be confirmed before contracting.',
    'products-title': 'Choose the verified data that fits your questions',
    'products-lead': 'Artists, members, releases, charts, concerts, and official announcements are structured as entities. Every item carries verification status, evidence links, version, and correction history.',
    'p1-title': 'K-culture verified feed', 'p1-desc': 'Expand from 50 to 300 teams. Includes correction history, disambiguation of namesakes, and multilingual names. Lyrics, photos, videos, and audio are excluded.', 'p1-buyer': 'Consumer LLMs, search services',
    'p2-title': 'News grounding API', 'p2-desc': 'Answer-time search and citation of partner news articles, with source metadata and correction history.', 'p2-buyer': 'Search LLMs, enterprise AI',
    'p3-title': 'Multilingual canon', 'p3-desc': 'English, Japanese, Chinese, Spanish, and Indonesian translations tied to Korean source texts and corrections.', 'p3-buyer': 'Global services',
    'p4-title': 'Evaluation service', 'p4-desc': 'K-POP hallucination benchmark, pre-launch Korean culture accuracy evaluation, and continuous monitoring.', 'p4-buyer': 'All LLM providers',
    'delivery-title': 'Delivery', 'delivery-api': 'Real-time API', 'delivery-mcp': 'MCP server', 'delivery-webhook': 'Change push (webhook)', 'delivery-snapshot': 'Daily snapshot',
    'docs-link': 'Read the API, MCP and webhook docs', 'docs-note': 'The lookup API is live. Try it first with a test key.', 'sandbox-link': 'API sandbox', 'docs-short': 'Integration docs',
    'sample-title': 'Verified sentence samples',
    'sample-lead': 'See verified sentences with sources, version, correction history, and usage rights. Status is recorded per sentence; we never label an entire article as fully fact-checked.',
    'sample-refresh': 'Refresh', 'sample-license-note': 'Training use is off by default and negotiated separately. Search and display permissions are recorded per source.',
    'sample-loading': 'Loading sample data…', 'sample-empty': 'No verified sentences are public yet. They will appear here after an admin publishes an article and sets sentence status.',
    'sample-error': 'Could not load sample data. Please try again shortly.',
    'sample-version': 'Version', 'sample-checked': 'Checked', 'sample-language': 'Language', 'sample-sources': 'Sources', 'sample-history': 'Correction history', 'sample-license': 'Usage rights',
    'sample-license-search': 'Search & display allowed', 'sample-license-training-allowed': 'Training allowed', 'sample-license-training-off': 'No training',
    'status-announced': 'Official announcement', 'status-cross_checked': 'Cross-checked', 'status-corrected': 'Corrected', 'status-unverified': 'Unverified',
    'pricing-title': 'Pricing by monthly users',
    'pricing-lead': 'Covers one consumer service, non-exclusive, with search and answer-display rights. Your tier never rises mid-term; it is reset at renewal using the prior 3-month average.',
    'th-users': 'Monthly users', 'th-price': 'Monthly fee', 'th-quota': 'Queries included / month', 'th-overage': 'Per additional 1,000 queries',
    'row1-users': 'Up to 10M', 'row1-price': 'USD 999.95', 'row1-year': 'USD 11,999.40', 'row1-quota': '200K', 'row1-overage': 'USD 6',
    'row2-users': 'Up to 50M', 'row2-price': 'USD 4,995', 'row2-year': 'USD 59,940', 'row2-quota': '1.25M', 'row2-overage': 'USD 5',
    'row3-users': 'Up to 100M', 'row3-price': 'USD 9,995', 'row3-year': 'USD 119,940', 'row3-quota': '2.5M', 'row3-overage': 'USD 4.5',
    'row4-users': 'Up to 300M', 'row4-price': 'USD 29,995', 'row4-year': 'USD 359,940', 'row4-quota': '10M', 'row4-overage': 'USD 4',
    'row5-users': 'Under 500M', 'row5-price': 'USD 49,995', 'row5-year': 'USD 599,940', 'row5-quota': '20M', 'row5-overage': 'USD 3.5',
    'row6-users': '500M or more, or Global', 'row6-price': 'USD 99,995', 'row6-year': 'USD 1,199,940', 'row6-quota': '50M', 'row6-overage': 'USD 3',
    'th-year': 'Per year',
    'global-title': 'Global agreement',
    'global-desc': 'For companies with fewer than 500M users that want to use the feed across all their own products, developer API, and enterprise products. It includes change push (webhook), so corrections reach you directly. Smaller services that only need developer API use are quoted separately.',
    'pricing-note4': 'If you limit use to one product or country, the tier is based on users in that scope. Model training rights are not included.',
    'pricing-note1': 'Up to 10% discount for 12-month prepayment. Cannot be combined with pilot fee credit. Prices exclude tax.',
    'pricing-note2': 'Internal enterprise feeds start at USD 999.95 per month (includes 200,000 queries).',
    'news-title': 'Adding partner news',
    'news-lead': 'The news grounding API lets you search and cite articles from partner news agencies and publishers. Add the amounts below to your verified feed fee.',
    'th-news-add': 'Partner news add-on / month',
    'th-news-docs': 'Documents included / month',
    'th-news-total': 'Total / month',
    'th-news-year': 'Total / year',
    'news-note1': 'Beyond the included volume, USD 5 per 1,000 valid documents. Resends of the same document and correction notices are not counted.',
    'news-note2': 'Partner news becomes available once publisher agreements are signed. The contract lists the publishers and permitted uses.',
    'news-note3': 'If you already license a publisher directly, we quote without that publisher.',
    'news1-add': 'USD 5,000', 'news1-docs': '1M', 'news1-total': 'USD 5,999.95', 'news1-year': 'USD 71,999.40',
    'news2-add': 'USD 5,000', 'news2-docs': '1M', 'news2-total': 'USD 9,995', 'news2-year': 'USD 119,940',
    'news3-add': 'USD 10,000', 'news3-docs': '2M', 'news3-total': 'USD 19,995', 'news3-year': 'USD 239,940',
    'news4-add': 'USD 40,000', 'news4-docs': '10M', 'news4-total': 'USD 69,995', 'news4-year': 'USD 839,940',
    'news5-add': 'USD 70,000', 'news5-docs': '20M', 'news5-total': 'USD 119,995', 'news5-year': 'USD 1,439,940',
    'news6-add': 'USD 150,000', 'news6-docs': '50M', 'news6-total': 'USD 249,995', 'news6-year': 'USD 2,999,940',
    'validation-title': 'Measure first; annual contract only after passing the bar',
    'validation-lead': 'For services above 50M monthly users and Global agreements. The pilot fee is USD 15,000; on conversion to an annual contract, half is credited against the first-year invoice. Services with up to 50M users start monthly, without a pilot.',
    'w1-title': 'Evaluation set & integration', 'w1-desc': 'Finalize the evaluation set including the customer’s private questions and integrate via API or MCP.',
    'w2-title': 'Baseline vs. feed comparison', 'w2-desc': 'Compare baseline retrieval with feed-integrated conditions in Korean, English, and Japanese.',
    'w3-title': 'Error-rate measurement', 'w3-desc': 'Aggregate event-level error rates and confidence intervals, critical errors, answer rate, and evidence-link match rate.',
    'w4-title': 'Economic impact report', 'w4-desc': 'Report changes in external search calls, answer tokens, re-questions, and latency, and propose pricing by actual query volume.',
    'validation-pass-title': 'Pass criteria (proposed)', 'validation-pass1': 'At least 30% relative reduction in error rate vs. baseline', 'validation-pass2': 'Answer-rate drop within 3 percentage points', 'validation-pass3': 'Evidence-link match rate of 98% or higher',
    'contract-title': 'Rights and correction duties are written into the contract',
    'c1-title': 'Non-exclusive by default', 'c1-desc': 'Exclusivity is 3× the base fee; worldwide exclusivity is not offered.',
    'c2-title': 'Scope of rights', 'c2-desc': 'The default license covers search and answer display (grounding). Training rights are priced and timed separately, excluding open-weight models and distillation.',
    'c3-title': 'Attribution and corrections', 'c3-desc': 'Source attribution, original links, and correction propagation deadlines are specified.',
    'c4-title': 'Audit', 'c4-desc': 'Both sides reconcile logs monthly; a variance over 5% triggers a sample audit.',
    'c5-title': 'Liability', 'c5-desc': 'Our liability is capped at the annual fee. Where separately signed in the contract, intentional or grossly negligent resale, retransmission to another LLM provider, or abnormal use by the customer carries damages of at least USD 10 million.', 'terms-link': 'Data terms',
    'c6-title': 'Payment', 'c6-desc': 'Up to 50M monthly users: prepaid monthly. Above that: 12-month term, prepaid quarterly.',
    'contact-title': 'Let’s define the 8-week pilot scope together',
    'contact-lead': 'We propose a one-hour scoping meeting (product, countries, languages, delivery) and an 8-week paid pilot contract. We will start by sending 30 Korea-related error cases from your service and a one-page rights sheet.',
    'form-company': 'Company', 'form-company-ph': 'e.g. Example AI', 'form-name': 'Name', 'form-name-ph': 'Your name', 'form-email': 'Work email', 'form-product': 'Product of interest',
    'opt-k_culture_feed': 'K-culture verified feed', 'opt-news_grounding': 'News grounding API', 'opt-multilingual': 'Multilingual canon', 'opt-evaluation': 'Evaluation service', 'opt-other': 'Other',
    'form-message': 'Message', 'form-message-ph': 'Tell us about your service, target countries and languages, delivery method, and timeline.',
    'form-privacy': 'We use your name, company, work email, and message to answer your closed beta inquiry and discuss a possible contract, and delete them one year after we finish replying. You may choose not to send them, but we then cannot reply through this form.', 'privacy-link': 'Privacy Policy', 'form-submit': 'Send inquiry', 'form-sending': 'Sending…',
    'form-success': 'Closed beta inquiry received. Reference I-{id}. A team member will review it and reply to your work email. Other questions: ceo@betalabs.kr',
    'form-error': 'Could not submit the inquiry. Please check your entries and try again.', 'form-invalid': 'Please check company, name, work email, and message.',
    'footer-note': 'Operator: Betalabs Inc. · Closed Beta', 'footer-fan': 'K-Verified News Hub fan site', 'mobile-cta': 'Request the pilot',
  },
  zh: {
    skip: '跳到正文', 'brand-sub': 'AI 新闻中心 · LLM 合作伙伴',
    'nav-products': '产品', 'nav-sample': '样例数据', 'nav-pricing': '价格', 'nav-validation': '8 周试点', 'nav-contact': '咨询', 'nav-cta': '申请试点', 'lang-label': '语言',
    'hero-title': '提升韩语与韩国文化\n回答准确率的验证数据源',
    'hero-lead': '用于回答 K-POP、韩国文化、韩国企业与政策问题的验证数据源。每个句子都附带确认状态、来源与更正历史。月活用户 1,000 万以下的服务每月 999.95 美元即可开始使用。',
    'hero-cta1': '咨询 8 周试点', 'hero-cta2': '估算我的费用', 'motion-pause': '暂停动画', 'motion-play': '播放动画',
    'calc-label': '贵方服务的月活用户', 'calc-users': '{n} 用户', 'calc-news': '同时使用合作新闻', 'calc-fee': '月费', 'calc-year': '每年 {n}', 'calc-quota': '每月含 {n}查询', 'calc-docs': '每月含 {n}查询、{d}新闻文档',
    'stat1-num': 'P95 60 分钟', 'stat1-label': '从原文变更到通知客户，按服务时间（韩国时间 09:00–21:00）计算',
    'stat2-num': '8 周', 'stat2-label': '先通过付费试点衡量错误率与成本效果',
    'stat3-num': '必须有依据', 'stat3-label': '没有权利依据的条目不予供应',
    'hero-note': '本服务处于封闭测试（Closed Beta）阶段。价格与标准来自提案，正式签约前需另行确认。',
    'products-title': '选择适合您问题的验证数据',
    'products-lead': '将艺人、成员、专辑、榜单、演出与官方公告按实体结构化，每条数据都附带验证状态、依据链接、版本与更正历史。',
    'p1-title': 'K-Culture 验证数据源', 'p1-desc': '从 50 组扩展至 300 组。包含更正历史、同名区分与多语言名称。不包含歌词、照片、视频与音源。', 'p1-buyer': '面向消费者的 LLM、搜索服务',
    'p2-title': '新闻 Grounding API', 'p2-desc': '按回答时点检索并引用合作媒体文章，同时提供来源信息与修改历史。', 'p2-buyer': '搜索型 LLM、企业 AI',
    'p3-title': '多语言标准版', 'p3-desc': '以韩语原文为准，联动英语、日语、中文、西班牙语与印尼语翻译及更正。', 'p3-buyer': '海外服务',
    'p4-title': '评估服务', 'p4-desc': '提供 K-POP 幻觉基准、上线前韩国文化准确性评估与持续监测。', 'p4-buyer': '所有 LLM 服务商',
    'delivery-title': '交付方式', 'delivery-api': '实时 API', 'delivery-mcp': 'MCP 服务器', 'delivery-webhook': '变更推送（Webhook）', 'delivery-snapshot': '每日快照',
    'docs-link': '查看 API、MCP 与 Webhook 接入文档', 'docs-note': '查询 API 已上线，可先用测试密钥试用。', 'sandbox-link': 'API 模拟测试', 'docs-short': '接入文档',
    'sample-title': '已验证句子样例',
    'sample-lead': '直接展示已确认句子及其来源、版本、更正历史与使用权限。状态按句子记录，不会对整篇文章标注“已完成事实核查”。',
    'sample-refresh': '刷新', 'sample-license-note': '训练用途默认不允许，需另行协商。检索与展示权限按来源分别记录。',
    'sample-loading': '正在加载样例数据…', 'sample-empty': '暂无公开的已确认句子。管理员发布文章并指定句子状态后会显示在此处。',
    'sample-error': '样例数据加载失败，请稍后重试。',
    'sample-version': '版本', 'sample-checked': '确认时间', 'sample-language': '语言', 'sample-sources': '来源', 'sample-history': '更正历史', 'sample-license': '使用权限',
    'sample-license-search': '允许检索与展示', 'sample-license-training-allowed': '允许训练', 'sample-license-training-off': '不允许训练',
    'status-announced': '官方发布确认', 'status-cross_checked': '交叉验证', 'status-corrected': '已更正', 'status-unverified': '未确认',
    'pricing-title': '按月活用户数定价',
    'pricing-lead': '适用于一个消费者服务，非独家，包含检索与回答展示权。合同期内不上调档位，仅在续约时按前 3 个月平均用户数重新确定。',
    'th-users': '月活用户', 'th-price': '月费', 'th-quota': '每月包含查询量', 'th-overage': '每超出 1,000 次',
    'row1-users': '1,000 万以下', 'row1-price': '999.95 美元', 'row1-year': '11,999.40 美元', 'row1-quota': '20 万次', 'row1-overage': '6 美元',
    'row2-users': '5,000 万以下', 'row2-price': '4,995 美元', 'row2-year': '59,940 美元', 'row2-quota': '125 万次', 'row2-overage': '5 美元',
    'row3-users': '1 亿以下', 'row3-price': '9,995 美元', 'row3-year': '119,940 美元', 'row3-quota': '250 万次', 'row3-overage': '4.5 美元',
    'row4-users': '3 亿以下', 'row4-price': '29,995 美元', 'row4-year': '359,940 美元', 'row4-quota': '1,000 万次', 'row4-overage': '4 美元',
    'row5-users': '不足 5 亿', 'row5-price': '49,995 美元', 'row5-year': '599,940 美元', 'row5-quota': '2,000 万次', 'row5-overage': '3.5 美元',
    'row6-users': '5 亿以上，或全球综合合同', 'row6-price': '99,995 美元', 'row6-year': '1,199,940 美元', 'row6-quota': '5,000 万次', 'row6-overage': '3 美元',
    'th-year': '折合年费',
    'global-title': '全球综合合同',
    'global-desc': '月活用户不足 5 亿，但希望在自有全部产品、开发者 API 与企业产品中统一使用时，适用本合同。包含变更推送（Webhook），可直接接收更正内容。仅需用于开发者 API 的小型服务另行报价。',
    'pricing-note4': '如限定产品或国家，则按该范围内的用户数确定档位。不包含模型训练权。',
    'pricing-note1': '一次性预付 12 个月最高优惠 10%，不可与试点费用抵扣叠加。价格不含税。',
    'pricing-note2': '企业内部数据源每月 999.95 美元起（含每月 20 万次查询）。',
    'news-title': '同时使用合作新闻',
    'news-lead': '通过新闻 Grounding API 检索并引用合作通讯社与媒体的文章。在验证数据源费用之上加收以下金额。',
    'th-news-add': '合作新闻加价（每月）',
    'th-news-docs': '每月包含文档',
    'th-news-total': '合计（每月）',
    'th-news-year': '合计（每年）',
    'news-note1': '超出包含量后，有效文档每 1,000 件 5 美元。同一文档的重新发送与更正通知不计入。',
    'news-note2': '合作新闻将在与媒体签约后提供。可用媒体与使用范围以合同为准。',
    'news-note3': '如您已与某家媒体直接签约，我们将在报价中剔除该媒体。',
    'news1-add': '5,000 美元', 'news1-docs': '100 万件', 'news1-total': '5,999.95 美元', 'news1-year': '71,999.40 美元',
    'news2-add': '5,000 美元', 'news2-docs': '100 万件', 'news2-total': '9,995 美元', 'news2-year': '119,940 美元',
    'news3-add': '10,000 美元', 'news3-docs': '200 万件', 'news3-total': '19,995 美元', 'news3-year': '239,940 美元',
    'news4-add': '40,000 美元', 'news4-docs': '1,000 万件', 'news4-total': '69,995 美元', 'news4-year': '839,940 美元',
    'news5-add': '70,000 美元', 'news5-docs': '2,000 万件', 'news5-total': '119,995 美元', 'news5-year': '1,439,940 美元',
    'news6-add': '150,000 美元', 'news6-docs': '5,000 万件', 'news6-total': '249,995 美元', 'news6-year': '2,999,940 美元',
    'validation-title': '先衡量，达到标准后再签年度合同',
    'validation-lead': '适用于月活用户超过 5,000 万的服务与全球综合合同。试点费用为 15,000 美元，转为年度合同时，其中一半可抵扣首年账单。5,000 万以下的服务无需试点，可按月开始。',
    'w1-title': '确定评估集·接入', 'w1-desc': '纳入客户指定的非公开问题，确定评估集，并通过 API 或 MCP 接入。',
    'w2-title': '普通检索·数据源对比', 'w2-desc': '以韩语、英语、日语对比普通检索与接入验证数据源的条件。',
    'w3-title': '错误率统计', 'w3-desc': '统计事件级错误率与置信区间、重大错误、回答率以及依据链接一致率。',
    'w4-title': '经济效益报告', 'w4-desc': '报告外部检索调用、回答 token、重复提问率与响应时间变化，并按实际查询量提出报价档位。',
    'validation-pass-title': '合格标准（提案）', 'validation-pass1': '错误率较普通检索相对下降 30% 以上', 'validation-pass2': '回答率下降不超过 3 个百分点', 'validation-pass3': '依据链接一致率达到 98% 以上',
    'contract-title': '将权利与更正责任写入合同',
    'c1-title': '默认非独家', 'c1-desc': '独家为基础费用的 3 倍，不提供全球独家。',
    'c2-title': '权利范围', 'c2-desc': '默认合同为检索与回答展示（Grounding）授权。训练权单独定价与设定期限，不包含开放权重模型与蒸馏。',
    'c3-title': '署名与更正', 'c3-desc': '约定来源署名、原文链接与更正通知时限。',
    'c4-title': '审计', 'c4-desc': '双方每月核对日志，差异超过 5% 时进行抽样审计。',
    'c5-title': '责任', 'c5-desc': '我方赔偿上限为年度合同金额。在合同中另行签署确认的情况下，客户因故意或重大过失转售数据、转发给其他 LLM 服务商或异常使用的，至少赔偿 1,000 万美元。', 'terms-link': '数据使用条款',
    'c6-title': '付款', 'c6-desc': '月活用户 5,000 万以下按月预付；超过 5,000 万为 12 个月合约，按季度预付。',
    'contact-title': '一起确定 8 周试点范围',
    'contact-lead': '建议先用 1 小时会议确定试点范围（产品、国家、语言、接入方式），并签订 8 周付费试点合同。我们会先发送贵司服务中 30 个韩国相关错误案例与一页权利表。',
    'form-company': '公司', 'form-company-ph': '例：Example AI', 'form-name': '姓名', 'form-name-ph': '联系人姓名', 'form-email': '工作邮箱', 'form-product': '感兴趣的产品',
    'opt-k_culture_feed': 'K-Culture 验证数据源', 'opt-news_grounding': '新闻 Grounding API', 'opt-multilingual': '多语言标准版', 'opt-evaluation': '评估服务', 'opt-other': '其他',
    'form-message': '咨询内容', 'form-message-ph': '请说明您的服务、目标国家与语言、接入方式以及计划时间。',
    'form-privacy': '我们使用您的姓名、公司、工作邮箱和咨询内容答复封闭测试咨询并进行签约前沟通，并在答复完成一年后删除。您可以选择不提交，但我们将无法通过此表单答复。', 'privacy-link': '隐私政策', 'form-submit': '提交咨询', 'form-sending': '提交中…',
    'form-success': '已收到咨询，编号 I-{id}。封闭测试期间，工作人员确认后会通过工作邮箱回复您。其他咨询：ceo@betalabs.kr',
    'form-error': '提交失败，请检查填写内容后重试。', 'form-invalid': '请检查公司、姓名、工作邮箱与咨询内容。',
    'footer-note': '运营主体 Betalabs Inc. · 封闭测试（Closed Beta）', 'footer-fan': 'K-Verified 新闻中心粉丝站点', 'mobile-cta': '咨询 8 周试点',
  },
};
const LOCALE = { ko: 'ko-KR', en: 'en-US', zh: 'zh-CN' };
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
let lang = pickLang();
const t = k => I18N[lang]?.[k] ?? I18N.ko[k] ?? k;
let claims = null, loading = false;
const sampleList = $('#sample-list'), form = $('#inquiry'), formMsg = $('#form-msg'), submitBtn = $('#submit');
const statusClass = s => s === 'corrected' ? 'blue' : (s === 'announced' || s === 'cross_checked') ? 'green' : 'amber';
const safeUrl = u => /^https?:\/\//.test(u || '') ? u : '#';
function fmtDate(s) { if (!s) return '—'; const d = new Date(s); return isNaN(d) ? '—' : new Intl.DateTimeFormat(LOCALE[lang], { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Seoul' }).format(d); }
function renderClaims() {
  sampleList.replaceChildren();
  if (loading) { sampleList.append(el('p', 'muted', t('sample-loading'))); return; }
  if (claims === null) { sampleList.append(el('p', 'error', t('sample-error'))); return; }
  if (!claims.length) { sampleList.append(el('p', 'muted', t('sample-empty'))); return; }
  for (const c of claims.slice(0, 8)) {
    const card = el('article', 'claim'), top = el('div', 'claim-top');
    top.append(el('span', 'tag ' + statusClass(c.status), t('status-' + c.status)), el('span', 'tag blue', `${t('sample-version')} ${c.version}`), el('span', 'tag', (c.language || '').toUpperCase()));
    card.append(top, el('p', 'value', c.value));
    const dl = el('dl');
    const add = (k, v) => { dl.append(el('dt', '', k)); const dd = el('dd'); if (v instanceof Node) dd.append(v); else dd.textContent = v; dl.append(dd); };
    add(t('sample-checked'), fmtDate(c.checked_at));
    const srcs = el('div', 'srcs');
    (c.sources || []).forEach(s => { if (!s?.url) return; const a = el('a', '', s.name || s.url); a.href = safeUrl(s.url); a.target = '_blank'; a.rel = 'noopener noreferrer'; srcs.append(a); });
    add(t('sample-sources'), srcs);
    const lic = el('div', 'srcs');
    lic.append(el('span', 'tag green', t('sample-license-search')));
    lic.append(el('span', 'tag ' + (c.license?.training ? 'amber' : ''), t(c.license?.training ? 'sample-license-training-allowed' : 'sample-license-training-off')));
    add(t('sample-license'), lic);
    card.append(dl);
    if (c.correction_history?.length) {
      const ul = el('ul', 'hist');
      ul.append(el('li', '', `${t('sample-history')}:`));
      for (const h of c.correction_history) ul.append(el('li', '', `v${h.article_version} · ${fmtDate(h.created_at)} · ${h.old_text || '—'} → ${h.new_text}`));
      card.append(ul);
    }
    sampleList.append(card);
  }
}
async function loadClaims() {
  loading = true; renderClaims();
  try {
    const r = await fetch('/api/public/sample-claims', { headers: { accept: 'application/json' } });
    if (!r.ok) throw new Error('http ' + r.status);
    const j = await r.json(); claims = Array.isArray(j) ? j : [];
  } catch { claims = null; }
  loading = false; renderClaims();
}
/* 요금 계산: 금액은 가격표 번역에서 그대로 가져온다 */
const mau = $('#mau'), withNews = $('#with-news'), LIMITS = [1e7, 5e7, 1e8, 3e8];
const compact = n => new Intl.NumberFormat(LOCALE[lang], { notation: 'compact', maximumSignificantDigits: 2 }).format(n);
const tier = n => { const i = LIMITS.findIndex(l => n <= l); return i >= 0 ? i + 1 : n < 5e8 ? 5 : 6; };
function drawCalc() {
  const users = Number((10 ** (6 + 3 * mau.value / 1000)).toPrecision(2)), k = tier(users), news = withNews.checked;
  const put = (key, n, d) => t(key).replace('{n}', n).replace('{d}', d);
  const count = put('calc-users', compact(users));
  $('#mau-out').textContent = count; mau.setAttribute('aria-valuetext', count);
  $('#calc-price').textContent = t(news ? `news${k}-total` : `row${k}-price`);
  $('#calc-year').textContent = put('calc-year', t(news ? `news${k}-year` : `row${k}-year`));
  $('#calc-quota').textContent = put(news ? 'calc-docs' : 'calc-quota', t(`row${k}-quota`), t(`news${k}-docs`));
  $$('.ticks span').forEach(s => { s.textContent = compact(Number(s.dataset.n)); });
  $$('.ptable tbody').forEach(b => [...b.rows].forEach((r, i) => r.classList.toggle('on', i === k - 1)));
  mau.style.setProperty('--at', `${mau.value / 10}%`);
}
mau.addEventListener('input', drawCalc); withNews.addEventListener('change', drawCalc);

network($('#net'), { auto: 5, place: (w, h) => w < 941 ? { x: w * .5, y: h - 170, r: Math.min(w * .44, 150) } : (top => ({ x: w * .79, y: top * .53, r: Math.min(w * .2, top * .42) }))($('.stats').offsetTop) });
const relabel = motionButton($('#motion'), p => t(p ? 'motion-play' : 'motion-pause'));
function applyLang(next, notify = false) {
  lang = next;
  rememberLang(lang); document.title = lang === 'en' ? 'K-Verified · LLM Partner Portal' : lang === 'zh' ? 'K-Verified · LLM 合作伙伴门户' : 'K-Verified · LLM 파트너 포털';
  $$('[data-i18n]').forEach(e => { e.textContent = t(e.dataset.i18n); });
  $$('[data-i18n-placeholder]').forEach(e => { e.setAttribute('placeholder', t(e.dataset.i18nPlaceholder)); });
  $$('[data-i18n-aria]').forEach(e => { e.setAttribute('aria-label', t(e.dataset.i18nAria)); });
  /* 휴대폰에서는 머리글 행이 없으므로 칸마다 이름을 붙인다 */
  $$('.ptable').forEach(tb => { const heads = [...tb.tHead.rows[0].cells].map(c => c.textContent); [...tb.tBodies[0].rows].forEach(r => [...r.cells].forEach((c, i) => { c.dataset.label = heads[i]; })); });
  $('#lang').setAttribute('aria-label', t('lang-label'));
  relabel(); drawCalc();
  formMsg.textContent = ''; formMsg.className = 'formmsg';
  renderClaims();
  if (notify && window.ReactNativeWebView?.postMessage) { try { window.ReactNativeWebView.postMessage(JSON.stringify({ type: 'lang', lang })); } catch {} }
}
$('#lang').addEventListener('click', e => { const b = e.target.closest('[data-lang]'); if (b) applyLang(b.dataset.lang, true); });
$('#sample-refresh').addEventListener('click', loadClaims);
form.addEventListener('submit', async e => {
  e.preventDefault();
  const data = Object.fromEntries(new FormData(form));
  const bad = !data.company?.trim() || !data.name?.trim() || !data.message?.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email || '');
  if (bad) { formMsg.textContent = t('form-invalid'); formMsg.className = 'formmsg err'; return; }
  const old = submitBtn.textContent; submitBtn.disabled = true; submitBtn.textContent = t('form-sending'); formMsg.textContent = ''; formMsg.className = 'formmsg';
  try {
    const r = await fetch('/api/partners/inquiries', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ company: data.company.trim(), name: data.name.trim(), email: data.email.trim(), product: data.product, message: data.message.trim(), lang }) });
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(j?.error?.message || 'failed');
    form.reset(); formMsg.textContent = t('form-success').replace('{id}', j.id ?? ''); formMsg.className = 'formmsg ok';
  } catch { formMsg.textContent = t('form-error'); formMsg.className = 'formmsg err'; }
  finally { submitBtn.disabled = false; submitBtn.textContent = old || t('form-submit'); }
});
if (/;\s*wv\)|WebView|ReactNativeWebView|FBAN|FBAV|Instagram|Line\/|KAKAOTALK|NAVER|DaumApps/i.test(navigator.userAgent)) document.documentElement.classList.add('webview');
applyLang(lang);
loadClaims();
/* 첫 화면과 문의 양식에는 같은 단추가 있으므로 하단 단추를 숨긴다 */
const cta = $('.mobile-cta'), near = new Set(), ctaWatch = new IntersectionObserver(es => { es.forEach(e => near[e.isIntersecting ? 'add' : 'delete'](e.target)); cta.classList.toggle('away', near.size > 0); });
cta.classList.add('away'); [$('main .btn.primary'), $('#contact'), $('.pfoot')].forEach(x => ctaWatch.observe(x));
