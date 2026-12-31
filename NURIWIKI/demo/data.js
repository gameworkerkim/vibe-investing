/* NuriWiki Demo · 가상 데이터. 모든 인물·단체·장소·수치는 허구입니다. */
window.NW_DATA = (() => {
  const A = 'A', B = 'B';
  // status: ai | verified | rookie
  const E = [
    { id:'e1', slug:'lume', type:'work', cat:'작품·공연', league:'verified', name:'루메 (LUME)', sub:'5인조 가상 그룹 · 2024 데뷔', qid:'Q-DEMO-1001', premium:false,
      claims:[
        { f:'그룹명', g:'기본', v:'루메 (LUME)', st:'verified', gr:A, src:'페이퍼문 스튜디오 공식 홈페이지', url:'https://example.com/lume', vu:'2027-06-30', va:'2026-12-02', ver:3 },
        { f:'소속사', g:'기본', v:'페이퍼문 스튜디오', st:'verified', gr:A, src:'소속사 공식 공지', url:'https://example.com/lume/notice', vu:'2027-01-31', va:'2026-11-20', ver:2 },
        { f:'데뷔일', g:'활동', v:'2024-03-15', st:'verified', gr:B, src:'음원 발매 정보 · 공연 기록', url:'https://example.com/lume/debut', vu:'', va:'2026-10-01', ver:1 },
        { f:'멤버', g:'활동', v:'하늘 · 서린 · 민재 · 유나 · 재이', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/lume/members', vu:'2027-03-31', va:'2026-12-02', ver:4 },
        { f:'서울 공연 날짜', g:'일정', v:'2027-05-03', st:'ai', gr:null, src:'이전 공지 (AI 초안 · DeepSeek)', url:'https://example.com/lume/seoul-old', vu:'2027-05-03', va:'', ver:1, demoWrong:true },
        { f:'서울 공연 장소', g:'일정', v:'별빛 아레나', st:'verified', gr:A, src:'주최사 공지', url:'https://example.com/lume/seoul', vu:'2027-05-10', va:'2026-12-20', ver:1 },
        { f:'정규 2집 발매일', g:'일정', v:'2027-02-14', st:'ai', gr:null, src:'음원 유통사 예고 (AI 초안 · Qwen)', url:'https://example.com/lume/album2', vu:'2027-02-14', va:'', ver:1 },
        { f:'공식 채널', g:'공식 채널', v:'@lume_official (가상)', st:'verified', gr:A, src:'소속사 홈페이지 링크', url:'https://example.com/lume/sns', vu:'2027-03-31', va:'2026-12-02', ver:2 },
      ]},
    { id:'e2', slug:'haneul', type:'person', cat:'인물', league:'official', name:'하늘', sub:'루메 리더 · 보컬 · 2001년생', qid:'Q-DEMO-1002', premium:false,
      claims:[
        { f:'활동명', g:'기본', v:'하늘', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/haneul', vu:'2027-06-30', va:'2026-12-02', ver:2 },
        { f:'소속', g:'기본', v:'루메 (LUME) · 리더', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/haneul', vu:'2027-03-31', va:'2026-12-02', ver:2 },
        { f:'출생연도', g:'기본', v:'2001', st:'official', gr:A, src:'본인 공식 계정 연동 제공', url:'https://example.com/haneul/official', vu:'', va:'2026-12-10', ver:1 },
        { f:'데뷔일', g:'활동', v:'2024-03-15', st:'verified', gr:B, src:'공연 기록 2건', url:'https://example.com/lume/debut', vu:'', va:'2026-10-01', ver:1 },
        { f:'포지션', g:'활동', v:'메인 보컬', st:'ai', gr:null, src:'팬 위키 요약 (AI 초안 · DeepSeek)', url:'https://example.com/haneul/pos', vu:'2027-03-31', va:'', ver:1 },
        { f:'공식 채널', g:'공식 채널', v:'@haneul_lume (가상)', st:'official', gr:A, src:'공식 계정 연동', url:'https://example.com/haneul/sns', vu:'2027-03-31', va:'2026-12-10', ver:1 },
      ]},
    { id:'e3', slug:'serin', type:'person', cat:'인물', league:'verified', name:'서린', sub:'루메 · 댄서 · 2002년생', qid:'Q-DEMO-1003', premium:false,
      claims:[
        { f:'활동명', g:'기본', v:'서린', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/serin', vu:'2027-06-30', va:'2026-12-02', ver:1 },
        { f:'소속', g:'기본', v:'루메 (LUME)', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/serin', vu:'2027-03-31', va:'2026-12-02', ver:1 },
        { f:'포지션', g:'활동', v:'메인 댄서', st:'verified', gr:B, src:'공연 크레딧 2건', url:'https://example.com/serin/pos', vu:'2027-03-31', va:'2026-11-11', ver:1 },
        { f:'공식 채널', g:'공식 채널', v:'', st:'ai', gr:null, src:'빈 속성 · 채워 주세요', url:'', vu:'', va:'', ver:0, empty:true },
      ]},
    { id:'e4', slug:'minjae', type:'person', cat:'인물', league:'verified', name:'민재', sub:'루메 · 래퍼 · 2002년생', qid:'Q-DEMO-1004', premium:false,
      claims:[
        { f:'활동명', g:'기본', v:'민재', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/minjae', vu:'2027-06-30', va:'2026-12-02', ver:1 },
        { f:'소속', g:'기본', v:'루메 (LUME)', st:'verified', gr:A, src:'소속사 프로필', url:'https://example.com/minjae', vu:'2027-03-31', va:'2026-12-02', ver:1 },
        { f:'포지션', g:'활동', v:'래퍼', st:'ai', gr:null, src:'음원 크레딧 (AI 초안 · DeepSeek)', url:'https://example.com/minjae/pos', vu:'2027-03-31', va:'', ver:1 },
        { f:'솔로 발매', g:'일정', v:'', st:'ai', gr:null, src:'빈 속성 · 채워 주세요', url:'', vu:'', va:'', ver:0, empty:true },
      ]},
    { id:'e5', slug:'sirens', type:'work', cat:'작품·공연', league:'rookie', name:'세이렌즈', sub:'3인조 신인 그룹 · 루키 등재', qid:'', premium:false,
      claims:[
        { f:'그룹명', g:'기본', v:'세이렌즈', st:'rookie', gr:A, src:'본인(소속사) 제공 · 공식 SNS', url:'https://example.com/sirens', vu:'2027-06-30', va:'', ver:1 },
        { f:'데뷔일', g:'활동', v:'2026-11-28', st:'rookie', gr:A, src:'본인 제공 · 쇼케이스 포스터', url:'https://example.com/sirens/debut', vu:'', va:'', ver:1 },
        { f:'멤버', g:'활동', v:'아린 · 채원 · 보라', st:'rookie', gr:A, src:'본인 제공', url:'https://example.com/sirens', vu:'2027-06-30', va:'', ver:1 },
        { f:'첫 단독 공연', g:'일정', v:'', st:'ai', gr:null, src:'빈 속성 · 채워 주세요', url:'', vu:'', va:'', ver:0, empty:true },
      ]},
    { id:'e6', slug:'aurora-boys', type:'work', cat:'작품·공연', league:'verified', name:'오로라 보이즈', sub:'4인조 가상 그룹 · 2022 데뷔', qid:'Q-DEMO-1006', premium:true,
      claims:[
        { f:'그룹명', g:'기본', v:'오로라 보이즈', st:'verified', gr:A, src:'소속사 공식 홈페이지', url:'https://example.com/aurora', vu:'2027-06-30', va:'2026-12-01', ver:2 },
        { f:'데뷔일', g:'활동', v:'2022-09-09', st:'verified', gr:B, src:'음원 발매 · 공연 기록', url:'https://example.com/aurora/debut', vu:'', va:'2026-09-09', ver:1 },
        { f:'월드투어 부산', g:'일정', v:'2027-04-18', st:'verified', gr:A, src:'주최사 공지', url:'https://example.com/aurora/busan', vu:'2027-04-18', va:'2026-12-15', ver:1 },
        { f:'공식 채널', g:'공식 채널', v:'@auroraboys (가상)', st:'verified', gr:A, src:'소속사 홈페이지 링크', url:'https://example.com/aurora/sns', vu:'2027-03-31', va:'2026-12-01', ver:1 },
      ]},
    { id:'e7', slug:'doyun', type:'person', cat:'인물', league:'rookie', name:'도윤', sub:'여행 크리에이터 · 루키 등재', qid:'', premium:false,
      claims:[
        { f:'활동명', g:'기본', v:'도윤 (여행하는 도윤)', st:'rookie', gr:A, src:'본인 제공 · 공식 채널 확인', url:'https://example.com/doyun', vu:'2027-06-30', va:'', ver:1 },
        { f:'활동 분야', g:'활동', v:'국내 여행 · 지역 식당', st:'rookie', gr:A, src:'본인 제공', url:'https://example.com/doyun', vu:'2027-06-30', va:'', ver:1 },
        { f:'첫 영상 공개일', g:'활동', v:'2025-02-02', st:'verified', gr:B, src:'채널 공개 기록', url:'https://example.com/doyun/first', vu:'', va:'2026-12-18', ver:1 },
        { f:'공식 채널', g:'공식 채널', v:'@travel_doyun (가상)', st:'rookie', gr:A, src:'본인 제공', url:'https://example.com/doyun/sns', vu:'2027-06-30', va:'', ver:1 },
      ]},
    { id:'e8', slug:'kim-haru', type:'person', cat:'인물', league:'verified', name:'김하루', sub:'페이퍼문 스튜디오 대표', qid:'Q-DEMO-1008', premium:false,
      claims:[
        { f:'이름', g:'기본', v:'김하루', st:'verified', gr:A, src:'사업자 등록 · 회사 홈페이지', url:'https://example.com/papermoon', vu:'2027-03-31', va:'2026-12-05', ver:1 },
        { f:'직책', g:'기본', v:'페이퍼문 스튜디오 대표', st:'verified', gr:A, src:'회사 홈페이지', url:'https://example.com/papermoon/about', vu:'2027-03-31', va:'2026-12-05', ver:1 },
        { f:'설립 참여', g:'활동', v:'2021년 페이퍼문 스튜디오 공동 설립', st:'ai', gr:null, src:'인터뷰 기사 요약 (AI 초안 · GPT)', url:'https://example.com/papermoon/interview', vu:'', va:'', ver:1 },
      ]},
    { id:'e9', slug:'papermoon', type:'organization', cat:'기업·단체', league:'official', name:'페이퍼문 스튜디오', sub:'가상 엔터테인먼트사 · 2021 설립', qid:'Q-DEMO-1009', premium:false,
      claims:[
        { f:'상호', g:'기본', v:'페이퍼문 스튜디오', st:'verified', gr:A, src:'사업자 등록', url:'https://example.com/papermoon', vu:'2027-03-31', va:'2026-12-05', ver:1 },
        { f:'대표자', g:'기본', v:'김하루', st:'verified', gr:A, src:'사업자 등록', url:'https://example.com/papermoon', vu:'2027-03-31', va:'2026-12-05', ver:1 },
        { f:'설립일', g:'기본', v:'2021-06-01', st:'official', gr:A, src:'공식 계정 연동 제공', url:'https://example.com/papermoon/official', vu:'', va:'2026-12-12', ver:1 },
        { f:'소속 아티스트', g:'활동', v:'루메 · 세이렌즈', st:'verified', gr:A, src:'회사 홈페이지', url:'https://example.com/papermoon/artists', vu:'2027-03-31', va:'2026-12-12', ver:2 },
      ]},
    { id:'e10', slug:'starlight-arena', type:'place', cat:'장소', league:'verified', name:'별빛 아레나', sub:'가상 공연장 · 서울 · 12,000석', qid:'Q-DEMO-1010', premium:false,
      claims:[
        { f:'명칭', g:'기본', v:'별빛 아레나', st:'verified', gr:A, src:'운영사 홈페이지', url:'https://example.com/arena', vu:'2027-06-30', va:'2026-11-30', ver:1 },
        { f:'좌석 수', g:'기본', v:'12,000석', st:'verified', gr:A, src:'운영사 시설 안내', url:'https://example.com/arena/seats', vu:'2027-06-30', va:'2026-11-30', ver:1 },
        { f:'2027년 5월 공연', g:'일정', v:'루메 서울 공연 (5월 10일)', st:'verified', gr:A, src:'주최사 공지', url:'https://example.com/lume/seoul', vu:'2027-05-10', va:'2026-12-20', ver:1 },
      ]},
    { id:'e11', slug:'yeonnam-bunsik', type:'place', cat:'장소', league:'rookie', name:'골목 분식 연남', sub:'가상 식당 · 루키 등재', qid:'', premium:false,
      claims:[
        { f:'상호', g:'기본', v:'골목 분식 연남', st:'rookie', gr:A, src:'본인 제공 · 사업자 등록', url:'https://example.com/bunsik', vu:'2027-06-30', va:'', ver:1 },
        { f:'영업시간', g:'기본', v:'11:00–21:00 (월 휴무)', st:'rookie', gr:A, src:'본인 제공', url:'https://example.com/bunsik', vu:'2027-01-31', va:'', ver:2 },
        { f:'대표 메뉴', g:'활동', v:'떡볶이 · 김말이', st:'ai', gr:null, src:'지도 등록 정보 (AI 초안 · Qwen)', url:'https://example.com/bunsik/menu', vu:'2027-01-31', va:'', ver:1 },
      ]},
    { id:'e12', slug:'cafe-paper-moon', type:'place', cat:'장소', league:'verified', name:'카페 종이달', sub:'가상 카페 · 서울', qid:'', premium:false,
      claims:[
        { f:'상호', g:'기본', v:'카페 종이달', st:'verified', gr:A, src:'사업자 등록', url:'https://example.com/cafe', vu:'2027-06-30', va:'2026-12-08', ver:1 },
        { f:'영업시간', g:'기본', v:'09:00–22:00', st:'verified', gr:A, src:'공식 SNS 공지', url:'https://example.com/cafe/hours', vu:'2027-01-31', va:'2026-12-08', ver:3 },
        { f:'휴무일', g:'기본', v:'', st:'ai', gr:null, src:'빈 속성 · 채워 주세요', url:'', vu:'', va:'', ver:0, empty:true },
      ]},
    { id:'e13', slug:'han-river-livehall', type:'place', cat:'장소', league:'verified', name:'한강 라이브홀', sub:'가상 공연장 · 서울 · 1,200석', qid:'Q-DEMO-1013', premium:false,
      claims:[
        { f:'명칭', g:'기본', v:'한강 라이브홀', st:'verified', gr:A, src:'운영사 홈페이지', url:'https://example.com/livehall', vu:'2027-06-30', va:'2026-11-25', ver:1 },
        { f:'좌석 수', g:'기본', v:'1,200석', st:'verified', gr:A, src:'운영사 시설 안내', url:'https://example.com/livehall/seats', vu:'2027-06-30', va:'2026-11-25', ver:1 },
        { f:'2026년 12월 공연', g:'일정', v:'세이렌즈 쇼케이스 (12월 28일)', st:'ai', gr:null, src:'포스터 (AI 초안 · DeepSeek)', url:'https://example.com/sirens/showcase', vu:'2026-12-28', va:'', ver:1 },
      ]},
  ];

  const HISTORY = {
    'lume|서울 공연 날짜': [
      { ver:1, v:'2027-05-03', who:'AI 초안 · DeepSeek', when:'2026-12-01', note:'이전 공지에서 추출' },
    ],
    'lume|멤버': [
      { ver:4, v:'하늘 · 서린 · 민재 · 유나 · 재이', who:'검수 승인 · 편집자 moon', when:'2026-12-02', note:'소속사 프로필 갱신 반영' },
      { ver:3, v:'하늘 · 서린 · 민재 · 유나', who:'검수 승인', when:'2026-06-10', note:'재이 합류 전' },
      { ver:2, v:'하늘 · 서린 · 민재 · 유나', who:'정정 채택 · 기여자 byul', when:'2026-03-02', note:'표기 통일' },
      { ver:1, v:'하늘, 서린, 민재, 유나', who:'AI 초안 · DeepSeek', when:'2026-02-20', note:'' },
    ],
  };

  const NOTICE = {
    title:'루메 서울 공연 일정 변경 안내',
    by:'페이퍼문 스튜디오 · 2026-12-20',
    body:'루메 서울 공연을 5월 3일에서 5월 10일로 연기합니다. 장소(별빛 아레나)와 시간은 같습니다. 기존 예매는 그대로 유효합니다.',
    url:'https://example.com/lume/seoul',
  };

  const CHANGES = [
    { e:'lume', f:'멤버', from:'하늘 · 서린 · 민재 · 유나', to:'하늘 · 서린 · 민재 · 유나 · 재이', gr:A, st:'verified', t:'2분 전', who:'byul' },
    { e:'cafe-paper-moon', f:'영업시간', from:'10:00–21:00', to:'09:00–22:00', gr:A, st:'verified', t:'11분 전', who:'dalbit' },
    { e:'aurora-boys', f:'월드투어 부산', from:'(빈 값)', to:'2027-04-18', gr:A, st:'verified', t:'38분 전', who:'moon' },
    { e:'doyun', f:'첫 영상 공개일', from:'2025-02-01 (AI 초안)', to:'2025-02-02', gr:B, st:'verified', t:'1시간 전', who:'haneulbit' },
    { e:'papermoon', f:'소속 아티스트', from:'루메', to:'루메 · 세이렌즈', gr:A, st:'verified', t:'3시간 전', who:'byul' },
    { e:'starlight-arena', f:'2027년 5월 공연', from:'(빈 값)', to:'루메 서울 공연 (5월 10일)', gr:A, st:'verified', t:'어제', who:'moon' },
    { e:'yeonnam-bunsik', f:'영업시간', from:'11:00–20:00', to:'11:00–21:00 (월 휴무)', gr:A, st:'rookie', t:'어제', who:'본인 제공' },
    { e:'kim-haru', f:'직책', from:'(빈 값)', to:'페이퍼문 스튜디오 대표', gr:A, st:'verified', t:'2일 전', who:'dalbit' },
  ];

  const HOT = [
    { t:'루메 서울 공연 일정 변경', s:'주최사가 5월 3일 공연을 5월 10일로 연기한다고 공지했다.', by:'페이퍼문 스튜디오 공지', e:'lume', f:'서울 공연 날짜', model:'AI 요약 · DeepSeek' },
    { t:'세이렌즈 첫 단독 공연 예고', s:'신인 그룹 세이렌즈가 2027년 봄 첫 단독 공연을 예고했다. 날짜는 미정.', by:'소속사 SNS', e:'sirens', f:'첫 단독 공연', model:'AI 요약 · DeepSeek' },
    { t:'오로라 보이즈 월드투어 추가 도시', s:'부산 공연에 이어 추가 도시 발표가 예고됐다.', by:'주최사 공지', e:'aurora-boys', f:'월드투어 부산', model:'AI 요약 · Qwen' },
    { t:'카페 종이달 연말 휴무', s:'12월 31일 휴무 공지. 휴무일 속성이 비어 있다.', by:'카페 공식 SNS', e:'cafe-paper-moon', f:'휴무일', model:'AI 요약 · DeepSeek' },
    { t:'민재 솔로 발매설', s:'팬 커뮤니티에서 솔로 발매 소문. 공식 발표는 없음 → 근거 부족.', by:'커뮤니티 (근거 불가)', e:'minjae', f:'솔로 발매', model:'AI 요약 · GPT' },
    { t:'도윤, 연남동 식당 소개 영상', s:'골목 분식 연남 영업시간이 영상과 다르다는 제보.', by:'크리에이터 채널', e:'yeonnam-bunsik', f:'영업시간', model:'AI 요약 · DeepSeek' },
    { t:'별빛 아레나 좌석 개편', s:'운영사가 2027년 좌석 개편 계획을 안내했다. 현재 좌석 수는 유지.', by:'운영사 홈페이지', e:'starlight-arena', f:'좌석 수', model:'AI 요약 · Qwen' },
    { t:'페이퍼문 스튜디오 신인 발굴', s:'소속사가 신인 오디션을 공지했다.', by:'회사 홈페이지', e:'papermoon', f:'소속 아티스트', model:'AI 요약 · DeepSeek' },
    { t:'하늘 포지션 표기 논의', s:'메인 보컬 표기의 근거가 팬 위키뿐이라 공식 근거가 필요하다.', by:'의견 게시판', e:'haneul', f:'포지션', model:'AI 요약 · DeepSeek' },
    { t:'한강 라이브홀 12월 공연', s:'세이렌즈 쇼케이스 포스터 날짜 확인 필요.', by:'포스터', e:'han-river-livehall', f:'2026년 12월 공연', model:'AI 요약 · DeepSeek' },
  ];

  const HOT_DELTA = ['▲2', 'NEW', '▲1', '▼2', '—', '▲3', 'NEW', '▼1', '—', '▼4'];
  const TOPQ = [
    ['루메', '▲1'], ['세이렌즈 공연', 'NEW'], ['영업시간', '—'], ['오로라 보이즈', '▲2'], ['주최사 공지', '▼1'],
    ['종이달', '▲4'], ['좌석 수', '—'], ['민재', '▼3'], ['포지션', 'NEW'], ['쇼케이스', '▼2'],
  ];

  const TALK = {
    'lume|서울 공연 날짜': [
      { kind:'decision', who:'편집자 moon', when:'2026-12-20', body:'주최사 공지(A급) 1건 접수됨. 검수 대기 중. 이전 날짜는 변경 이력에 남깁니다.' },
      { kind:'opinion', who:'byul', when:'2026-12-20', body:'공지 원문 링크 첨부했어요. 시간대는 KST 19:00 그대로입니다.' },
      { kind:'rebuttal', who:'dalbit', when:'2026-12-21', body:'예매처 페이지도 5월 10일로 바뀐 것 확인. 근거 B급 추가.' },
    ],
    'haneul|포지션': [
      { kind:'decision', who:'편집자 moon', when:'2026-12-18', body:'근거 부족. 소속사 프로필에 포지션 표기가 없어 보류합니다.' },
      { kind:'opinion', who:'haneulbit', when:'2026-12-19', body:'쇼케이스 크레딧에 "Vocal"만 있고 "Main"은 없어요.' },
    ],
  };

  const QUESTS = [
    { id:'q1', type:'채우기', title:'서린의 공식 채널 채우기', e:'serin', f:'공식 채널', reward:1500, desc:'소속사 홈페이지의 링크를 출처로 공식 채널을 입력하세요.' },
    { id:'q2', type:'AI 초안 검토', title:'루메 서울 공연 날짜 검토', e:'lume', f:'서울 공연 날짜', reward:1000, desc:'AI 초안의 날짜가 새 공지와 맞는지 확인하고 정정하세요.' },
    { id:'q3', type:'만료 재확인', title:'카페 종이달 휴무일 채우기', e:'cafe-paper-moon', f:'휴무일', reward:1500, desc:'공식 SNS 공지를 출처로 휴무일을 채우세요.' },
    { id:'q4', type:'채우기', title:'세이렌즈 첫 단독 공연', e:'sirens', f:'첫 단독 공연', reward:1500, desc:'아직 공식 발표가 없다면 "근거 부족"으로 남겨도 보상이 있습니다.' },
    { id:'q5', type:'AI 초안 검토', title:'민재 솔로 발매설 검토', e:'minjae', f:'솔로 발매', reward:500, desc:'커뮤니티 소문은 근거가 될 수 없습니다. 판정만 남기세요.' },
    { id:'q6', type:'AI 초안 검토', title:'하늘 포지션 근거 확인', e:'haneul', f:'포지션', reward:500, desc:'팬 위키 요약은 근거 불가. 공식 근거를 찾거나 근거 부족 판정.' },
    { id:'q7', type:'채우기', title:'민재 솔로 발매 속성', e:'minjae', f:'솔로 발매', reward:1500, desc:'공식 발표가 나오면 채우기. 지금은 빈 속성 유지.' },
    { id:'q8', type:'만료 재확인', title:'골목 분식 연남 영업시간 재확인', e:'yeonnam-bunsik', f:'영업시간', reward:1000, desc:'유효기간이 곧 만료됩니다. 사업주 공지로 재확인.' },
    { id:'q9', type:'AI 초안 검토', title:'한강 라이브홀 12월 공연 날짜', e:'han-river-livehall', f:'2026년 12월 공연', reward:1000, desc:'포스터 날짜와 주최사 공지를 대조하세요.' },
  ];

  const TEAMS = [
    { id:'t1', name:'종이달 탐사대', flag:'🌙', score:48200, members:9 },
    { id:'t2', name:'별빛 교정단', flag:'✦', score:45100, members:11 },
    { id:'t3', name:'연남 기록반', flag:'▣', score:31900, members:7 },
    { id:'t4', name:'오로라 검수단', flag:'◆', score:28400, members:6 },
  ];

  const USERS = [
    { h:'byul', title:'AI 교정자 Ⅱ', grade:'Reviewer', level:7, badges:['교정Ⅱ','근거왕','7일'], team:'t2', accepted:214, verified:'crI' },
    { h:'dalbit', title:'근거왕', grade:'Verified Contributor', level:5, badges:['근거왕','첫 정정','7일'], team:'t1', accepted:96 },
    { h:'moon', title:'편집자', grade:'Editor', level:9, badges:['검수자 인증','교정Ⅲ','30일'], team:'t1', accepted:410 },
    { h:'haneulbit', title:'새내기', grade:'Contributor', level:2, badges:['첫 정정'], team:'t2', accepted:7 },
    { h:'yeonnam', title:'상점 지도사', grade:'Verified Contributor', level:4, badges:['상점 지도사','첫 근거'], team:'t3', accepted:58 },
    { h:'aurora99', title:'아티스트 지킴이', grade:'Reviewer', level:6, badges:['아티스트 지킴이','7일','근거왕'], team:'t4', accepted:132 },
  ];

  const BADGES = [
    { grp:'첫걸음', items:[['첫 정정','첫 정정 1회',1000],['첫 근거','첫 근거 1회',1000],['첫 의견','첫 검수 의견',1000]] },
    { grp:'교정', items:[['AI 교정자 Ⅰ','시드 오류 정정 20',5000],['AI 교정자 Ⅱ','100',20000],['AI 교정자 Ⅲ','500',50000]] },
    { grp:'근거', items:[['근거왕','A급 채택 30',10000],['반증 발견자','독립 반증 5',10000],['기록 복원가','과거 유효일 10',10000]] },
    { grp:'언어', items:[['다국어 수호자','번역 검수 50',10000],['오역 발견자','다국어 오류 5',10000]] },
    { grp:'꾸준함', items:[['7일 연속','출석+기여 7일',2000],['30일 연속','30일',10000],['100일 연속','100일',50000]] },
    { grp:'팀', items:[['시즌 우승','팀 깃발 금',20000],['시즌 준우승','팀 깃발 은',10000],['시즌 완주','완주',5000]] },
    { grp:'분야', items:[['아티스트 지킴이','분야 채택 50',0],['상점 지도사','분야 채택 50',0],['공연 기록관','분야 채택 50',0]] },
    { grp:'인증', items:[['검수자 인증','관리자 부여',0],['전문가 인증','관리자 부여',0],['크리에이터 인증 Ⅰ·Ⅱ·Ⅲ','팔로워 규모 + 본인 계정',0]] },
  ];

  const THEMES = [
    { id:'day', name:'낮 · 종이', locked:false },
    { id:'night', name:'밤 · 네이비', locked:false },
    { id:'neon', name:'네온', locked:true, how:'레벨 2' },
    { id:'forest', name:'숲', locked:true, how:'7일 연속' },
    { id:'sea', name:'바다', locked:true, how:'근거왕' },
    { id:'gold', name:'골드 프레임', locked:true, how:'유료 예정 · 잠금' , paid:true },
  ];

  const SHOP = [
    { name:'아메리카노 교환권', worth:'4,500원 상당', cost:45000, icon:'☕' },
    { name:'편의점 교환권', worth:'5,000원 상당', cost:50000, icon:'▤' },
    { name:'햄버거 세트 교환권', worth:'9,000원 상당', cost:90000, icon:'◍' },
    { name:'AI 사용 크레딧 1달러', worth:'전환비 예시', cost:10000, icon:'✦' },
    { name:'패스트트랙 48시간', worth:'49,000원 상당', cost:490000, icon:'⚡' },
  ];

  const MISSIONS = [
    { id:'att', name:'출석', desc:'홈 방문 + 오늘의 사실 1개 읽기', reward:100 },
    { id:'judge', name:'한 줄 검증', desc:'AI 초안 1개 판정', reward:200 },
    { id:'src', name:'근거 한 줄', desc:'빈 속성에 출처 1개', reward:1500 },
    { id:'quest', name:'오늘의 퀘스트', desc:'시즌 퀘스트 1개', reward:0 },
    { id:'invite', name:'친구 초대', desc:'친구가 본인 확인 + 첫 채택', reward:1000 },
  ];

  const MISSIONS_WEEKLY = [
    { id:'w_judge', name:'한 줄 검증 10개', desc:'이번 주 AI 초안 판정 10개', reward:2000, goal:10, key:'judged' },
    { id:'w_accept', name:'채택 3건', desc:'제안이 검수를 통과해 채택 3건', reward:5000, goal:3, key:'accepted' },
    { id:'w_crew', name:'크루 합심 출석', desc:'크루원 3명이 같은 날 출석', reward:3000, goal:3, key:'crewAtt', crew:true },
    { id:'w_fill', name:'빈 속성 5개 채우기', desc:'출처와 함께 빈 속성 5개', reward:7500, goal:5, key:'filled' },
  ];
  const MISSIONS_SEASON = [
    { id:'s_quest', name:'시즌 퀘스트 완주', desc:'시즌 1 퀘스트 5개 완료', reward:10000, goal:5, key:'quests', badge:'시즌 완주' },
    { id:'s_crew', name:'크루 합산 20,000 P', desc:'크루원 확정 포인트 합산', reward:20000, goal:20000, key:'crewScore', crew:true, badge:'크루 깃발' },
    { id:'s_invite', name:'유효 초대 5명', desc:'본인 확인 + 첫 채택까지 마친 친구 5명', reward:15000, goal:5, key:'validInvites' },
  ];
  // 초대 크루: 내가 초대한 사람이 자동으로 내 크루가 된다. 가상 데이터.
  const CREW_SEED = [
    { h:'sora_k', state:'accepted', att:true, pts:4200, joined:'2026-12-22' },
    { h:'jiho.m', state:'verified', att:true, pts:300, joined:'2026-12-28' },
    { h:'nabi', state:'joined', att:false, pts:0, joined:'2026-12-30' },
  ];
  const CREW_STATES = { joined:['가입', '본인 확인 전 · 보상 0'], verified:['본인 확인', '첫 채택 전 · 보상 0'], accepted:['첫 채택 완료', '유효 초대 · 나 1,000 P · 친구 500 P'] };
  const CREW_QUESTS = [
    { id:'cq1', title:'크루 릴레이 · 세이렌즈 빈 속성 3개', desc:'크루원 각자 다른 속성 1개씩 채우기', reward:6000, goal:3, done:1 },
    { id:'cq2', title:'크루 검증 50', desc:'크루 합산 한 줄 검증 50개', reward:5000, goal:50, done:23 },
    { id:'cq3', title:'크루 전원 출석 3일', desc:'모든 크루원이 같은 날 출석 3회', reward:4000, goal:3, done:1 },
  ];
  const CREW_LB = [
    { name:'별빛 크루', flag:'✦', leader:'byul', members:14, score:61200, invites:14 },
    { name:'오로라 크루', flag:'◆', leader:'aurora99', members:11, score:52400, invites:11 },
    { name:'종이달 크루', flag:'🌙', leader:'moon', members:9, score:48200, invites:9 },
    { name:'달빛 크루', flag:'☾', leader:'dalbit', members:7, score:31900, invites:7 },
    { name:'연남 크루', flag:'▣', leader:'yeonnam', members:6, score:28400, invites:6 },
  ];

  const INVITE_TODAY = [['byul',14],['aurora99',11],['moon',9],['dalbit',7],['yeonnam',6],['haneulbit',3],['sora_k',3],['jiho.m',2],['nabi',2],['pado',1]];
  const INVITE_WEEK  = [['byul',61],['aurora99',48],['moon',40],['dalbit',29],['yeonnam',22],['sora_k',15],['haneulbit',12],['jiho.m',9],['nabi',8],['pado',5]];
  const INVITE_TIERS = [['일반 기여자','첫 채택 1건',1],['활동 기여자','30일 채택 10건',3],['크리에이터 인증 Ⅰ','인스타 10만 · 틱톡 50만 ↑',20],['크리에이터 인증 Ⅱ','인스타 50만 · 틱톡 200만 ↑',50],['크리에이터 인증 Ⅲ','인스타 100만 · 틱톡 500만 ↑',100]];

  const REVIEW = {
    id:'r1', e:'lume', f:'서울 공연 날짜', before:'2027-05-03', after:'2027-05-10',
    by:'페이퍼문 스튜디오 (주최사)', when:'2026-12-20', vu:'2027-05-10', src:'공식 공지 · A급', dup:'같은 원본의 기존 제안 없음',
    options:['뒷받침함','반증','근거 부족','중복'],
  };

  return { HOT_DELTA, TOPQ, E, HISTORY, NOTICE, CHANGES, HOT, TALK, QUESTS, TEAMS, USERS, BADGES, THEMES, SHOP, MISSIONS, MISSIONS_WEEKLY, MISSIONS_SEASON, CREW_SEED, CREW_STATES, CREW_QUESTS, CREW_LB, INVITE_TODAY, INVITE_WEEK, INVITE_TIERS, REVIEW };
})();
