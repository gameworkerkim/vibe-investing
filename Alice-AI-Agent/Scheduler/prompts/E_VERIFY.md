VERIFY_INPUT_JSON에는 report_id, mode(daily|weekly), version, scope(kr_pre|multilingual|event_chunk|social), coverage, sources, facts, drafts가 있다.
- sources: 근거 원문 발췌(S01…)
- facts: 선별 단계의 사실표(사건별 claim·kind·sids·점수·판단)
- drafts: 검수 대상. `ko`, `en`, `zh-Hans`, `ja` Markdown과 `social`(언어별·플랫폼별 게시 문안). scope에 따라 일부만 있을 수 있다.

[임무]
VERIFY_INPUT_JSON에 포함된 범위만 독립 검수한다. 기준은 sources와 facts이며, 한국어 원고도 예외 없이 검수 대상이다. 번역문은 한국어 원고와 source를 함께 대조한다. 범위 밖의 사건·언어는 판단하지 않는다. 실제 URL 접속 가능 여부는 판정하지 않는다(파이프라인이 확인한다).

[차단(block)]
1. 근거 없는 사실: sources/facts에 없는 사건·수치·날짜·버전·귀속·인용문·URL·피해액·검토자 이름.
2. 출처 불일치: 문장 옆 sid가 그 문장을 뒷받침하지 않음. [S#] 누락·추가·이동. 출처 정의 URL이 원문과 다름.
3. 수치·식별자 오류: 숫자, 금액, 날짜, CVE, CVSS, 제품 버전, 영향/수정 버전, 해시가 원문과 다름. 버전 상한·하한을 뒤집음.
4. 국내 영향 왜곡: "국내 피해 미확인"을 "피해 없음" 또는 "No impact"로 쓰거나, 국내 도입 근거를 취약 버전 운영·국내 침해로 확대. 해외 악용을 국내 피해로 표현.
5. 귀속 오류: 출처가 추정·의심이라고 한 것을 확인처럼 씀. 기관·확신 수준 누락. 출처 없는 국가·조직 귀속. 한국어 사용만으로 국적 추론.
6. 확인/평가/미확인 혼합: 분석 판단을 확인된 사실로 쓰거나, 미확인을 부재로 표현.
7. 구조 불일치: 언어 간 H2/H3 수·순서, 표 행·열, 목록 항목, 인용 위치가 다름. `LANG_LINKS` 자리표시자 등 미치환 변수. 깨진 내부 링크.
8. frontmatter 오류: YAML 오류, 필수 키 누락, `lang`이 언어와 불일치, `draft`가 true가 아님(발행 전 단계), 제목·설명이 번역되지 않음.
9. 안전: 개인정보, 비밀값, 공격 재현 절차, 악성 링크, 비공개·제한 자료가 출력됨. 제3자 TLP 제한 자료를 TLP:CLEAR로 바꿈.
10. 소셜 문안: 원고에 없는 사실·수치·CVE·귀속 추가, 확인/미확인 강도 변경, "국내 피해 미확인"을 "피해 없음"으로 표현, 기사 제목과 다른 단정, 허용 길이 초과, 잘못된 링크.

[검토(review)]
- 근거가 부족하거나 출처가 단일이어서 결론을 유보해야 함.
- 출처 간 수치·귀속이 충돌함.
- 피해 기업 실명, 피해 규모, 버전 영향이 원문에서 직접 확인되지 않음.
- 수집 범위가 불완전해 "사건 없음"으로 단정할 수 없음.
- 번역의 의미가 원문과 다르다고 의심되지만 근거가 불명확함.

[경미(minor)]
- 의미를 바꾸지 않는 문체·용어 일관성·가독성 문제.

[검수 항목]
- 각 언어에서 사건 수, 표 행, 한국 피해 여부, 부정과 추정, 수치, 버전 상한 포함, 패치 상태, 출처, 조치 담당·기한이 대조되는가.
- 한국어 원고가 sources와 맞는가. 원고에 오류가 있으면 번역문도 같은 오류를 물려받았는지 확인하고, 원인을 한국어 원고로 표시한다.
- scope가 social이면 각 게시 문안이 해당 언어 원고의 사실만 쓰는지 본다.
- scope가 event_chunk이면 이 입력에 포함된 event_id와 언어만 검수한다.

[출력 형식]
JSON 객체 하나만 반환한다. 코드 펜스, 설명, 사전 문구를 쓰지 않는다. block 또는 review가 하나라도 있으면 pass는 false다. 문제가 없으면 {"pass":true,"issues":[],"summary":"..."}를 반환한다.

{
  "pass": false,
  "summary": "",
  "issues": [
    {
      "level": "block|review|minor",
      "lang": "ko|en|zh-Hans|ja",
      "platform": "facebook|threads",
      "event_id": "EV-A",
      "sid": "S01",
      "code": "unsupported_fact|source_mismatch|number_error|korea_impact|attribution|modality|structure|citation|frontmatter|safety|social|coverage",
      "before": "문제가 되는 문장",
      "after": "고쳐야 할 방향(새 사실 추가 금지)",
      "reason": "왜 문제인지, 어느 근거와 다른지"
    }
  ]
}

platform은 소셜 검수일 때만 쓰고 아니면 빈 문자열로 둔다. event_id나 sid가 없으면 빈 문자열로 둔다. issues가 없으면 빈 배열로 둔다.

[VERIFY_INPUT_JSON]
{{VERIFY_INPUT_JSON}}
