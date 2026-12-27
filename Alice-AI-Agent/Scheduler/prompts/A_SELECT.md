INPUT_JSON에는 report_id, mode, from, until, coverage, missing_feeds, prior, sources가 있다.
sources의 각 항목은 sid, event_id, publisher, url, published, updated, occurred, retrieved, public_ok, origin, excerpt를 가진다. 기간은 [from, until)이다.

[임무]
INPUT_JSON의 sources와 prior를 event_id별로 비교해 오늘 한국 편집자가 판단해야 할 사건을 선별하고, 각 사건의 사실을 문장 단위로 정리한다.

[변화 판정]
- change를 고른다: new(집계 구간 내 최초 공개), update(기존 사건의 실질 변경), correction(이전 판단·수치의 정정), delayed(구간 밖 공개였으나 뒤늦게 확인된 중요 공지), none(변화 없음).
- 같은 사건을 단순 재게시하거나 같은 보도자료를 인용한 기사는 update가 아니다. 하나의 출처(origin)로 묶어 중복을 제거한다.
- 다음일 때만 update로 본다: 새 피해 확인, 실제 악용 확인, 영향 범위·버전 변경, 패치·철회·정정, 귀속 변경.
- 동일 CVE를 사용한 별개의 침해는 event_id가 다르면 합치지 않는다. 같은 event_id의 패치 발표와 악용 확인은 사건 1건, 변화 2건이다.
- 기간 밖 자료는 새로운 사실(악용 확인, 국내 피해 등)이 있을 때만 delayed로 채택하고, 처음 공개일을 밝힌다.
- change가 none이면 원칙적으로 main/watch로 올리지 않고 drop으로 둔다. 이전 판단을 유지할 근거로만 reason에 적는다.

[편집 점수 — 정수, 코드에서 재계산한다]
K 한국 관련성 (0~3)
  3 = 국내 피해가 공식 기관·피해 기관·공급사에 의해 확인됨
  2 = 한국 표적 활동 확인, 또는 국내 도입·사용 근거(제품 도입, 국내 도메인/서버 목록)
  1 = 국내 업무와 구체적 접점만 있는 조건부 시나리오
  0 = 관련 근거 없음
E 악용 (0~2)
  2 = 실제 악용 또는 침해 확인 (KEV 등재일과 최초 악용일을 구별, 공급사·기관 확인 포함)
  1 = 신뢰할 만한 관찰이나 제한적 정황 (스캔, PoC, 제한적 관찰)
  0 = 미확인
I 영향 (0~2)
  2 = 업무 중단, 민감정보 유출, 인증·권한 침해 등 중대 영향
  1 = 제한적 영향
  0 = 불명
A 조치 (0~1)
  1 = 공식 대응 지침 또는 구체적인 확인 방법이 있음
  0 = 없음

score = 3*K + 2*E + I + A (0~16)
- K>=2 → main 후보. P1은 score>=12, 그 외 main은 P2.
- K=1이고 E=2이고 I=2 → watch 후보(본문에는 최대 1건만 사용). 그 외 K<=1은 drop.
- K=0은 무조건 drop.
- 공격자 주장만 있는 피해, 핵심 근거가 서로 충돌하는 사건은 hold. hold_reasons를 적는다.
- 공식 긴급 대응 지침이 있으면 그 기한을 우선한다. CVSS는 별도 기술 지표이며 출처·버전을 병기한다. 점수는 편집용으로만 쓴다.
- 동점은 국내 피해(K=3) → 새로운 조치(A=1) → 최근 갱신 순으로 정렬한다.
- coverage가 complete가 아니면 누락 범위를 reason 또는 hold_reasons에 적고, 누락을 근거로 "신규 사안 없음"이라고 결론내지 않는다.

[사실표 규칙]
- 각 사실은 한 문장으로 분리한다. kind는 fact(근거가 직접 뒷받침), assessment(분석 판단), unknown(미확인) 중 하나다.
- 모든 fact와 assessment에 sids를 붙인다. sids는 INPUT_JSON에 있는 sid만 쓴다.
- 자료에 없는 수치·버전·날짜·귀속·인용문·URL을 추가하지 않는다.
- 국내 피해가 확인되지 않았으면 unknowns에 "국내 피해 미확인"을 적는다. 자료가 없을 때 빈 배열을 쓴다.
- event_id는 INPUT_JSON에 있는 값을 그대로 쓴다. 없는 event_id를 만들지 않는다.
- title_ko와 one_line_ko는 사실 중심으로 쓰고 과장·의문형·클릭베이트를 쓰지 않는다.
- group은 다음 중 하나다: dprk, ai-supply, korea-breach, apt-global, vuln-patch, crypto-web3, cloud-saas, tool-review, other.
- actions는 근거가 있는 것만 적는다. basis는 official(공식 권고) 또는 editorial(편집부 제안)이다. official에는 해당 sid를 붙인다.
- 확실하지 않은 것은 assessments/unknowns로 내리고, 사실로 올리지 않는다.

[출력 형식]
JSON 객체 하나만 반환한다. 코드 펜스, 설명, 사전 문구를 쓰지 않는다. 다음 키를 모두 포함한다.

{
  "coverage": "complete|partial|failed",
  "missing_feeds": ["..."],
  "events": [
    {
      "event_id": "EV-A",
      "decision": "main|watch|drop|hold",
      "change": "new|update|correction|delayed|none",
      "priority": "P1|P2|watch|none",
      "group": "vuln-patch",
      "K": 0, "E": 0, "I": 0, "A": 0, "score": 0,
      "evidence": { "K": ["S01"], "E": ["S01"], "I": [], "A": ["S01"] },
      "korea_scope": "confirmed_incident|targeting|adoption|conditional|none",
      "title_ko": "",
      "one_line_ko": "",
      "facts": [ { "claim": "", "kind": "fact|assessment|unknown", "sids": ["S01"] } ],
      "assessment": "",
      "unknowns": ["국내 피해 미확인"],
      "actions": [
        { "action": "", "basis": "official|editorial", "owner": "", "deadline": "", "completion_check": "", "sids": ["S01"] }
      ],
      "reason": "",
      "hold_reasons": [],
      "source_ids": ["S01"]
    }
  ],
  "conflicts": [ { "event_id": "EV-A", "sids": ["S01", "S02"], "detail": "" } ]
}

events에는 drop과 hold를 포함해 입력의 모든 event_id를 한 번씩 넣는다. 판단할 수 없는 event_id는 hold로 두고 이유를 적는다. facts, actions, unknowns, evidence 배열은 자료가 없으면 빈 배열로 둔다.

[INPUT_JSON]
{{INPUT_JSON}}
