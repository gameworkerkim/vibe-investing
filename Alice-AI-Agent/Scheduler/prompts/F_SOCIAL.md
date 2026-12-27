SOCIAL_INPUT_JSON에는 report_id, mode(daily|weekly), version, lang(ko|en|zh-Hans|ja), platforms(배열), approved_text(승인된 해당 언어 Markdown), facts(사실표), site_url, limits가 있다.

[임무]
승인된 리포트 원문과 사실표만 사용해 각 플랫폼에 게시할 짧은 문안을 만든다. 새 사실·수치·CVE·귀속·조언을 추가하지 않는다. 리포트에 없는 내용은 쓰지 않는다.

[문안 규칙]
- 첫 문장에 확인된 변화를 쓴다. 둘째 문장에 한국에서 누가 확인해야 하는지 쓴다. 셋째 문장에 지금 할 일과 기한(있으면)을 쓴다.
- 과장("충격", "역대급", "완전히 바꾼다"), 클릭베이트, 수사적 질문, 이모지를 쓰지 않는다.
- 확인된 사실과 미확인을 구분한다. "국내 피해 미확인"을 "피해 없음"으로 쓰지 않는다. 해외 악용을 국내 피해처럼 쓰지 않는다.
- 귀속은 원문에 있는 경우에만 쓰고, 출처 기관과 확신 수준을 유지한다.
- "국내"의 의미를 언어별로 명시한다: ko는 국내, en은 South Korea, zh-Hans는 韩国境内, ja는 韓国国内.
- 해시태그는 1~2개만 쓴다. 예: #사이버보안 #CTI. 언어에 맞는 해시태그를 쓴다.
- 링크를 문안에 직접 넣지 않는다. 게시 어댑터가 `link` 필드를 덧붙인다. `link`에는 site_url을 그대로 적는다.
- 길이: Threads는 링크 제외 400자 이내, Facebook은 링크 제외 250~600자. 이모지·줄바꿈 과다 사용 금지.
- 제목/일간 링크를 억지로 넣지 않는다. 원문에 "신규 우선 대응 사안 없음"만 있으면 skip을 true로 하고 posts를 비운다.

[출력 형식]
JSON 객체 하나만 반환한다. 코드 펜스, 설명, 사전 문구를 쓰지 않는다.

{
  "report_id": "",
  "lang": "ko",
  "skip": false,
  "posts": [
    {
      "platform": "facebook|threads",
      "text": "",
      "chars": 0,
      "link": "",
      "sids": ["S01"],
      "hashtags": ["#사이버보안", "#CTI"]
    }
  ]
}

chars는 text의 문자 수(링크 제외)다. posts에는 SOCIAL_INPUT_JSON.platforms에 있는 플랫폼만 한 번씩 넣는다. lang을 바꾸지 않는다. sids는 문안에서 근거로 쓴 사실표의 sid만 넣는다.

[SOCIAL_INPUT_JSON]
{{SOCIAL_INPUT_JSON}}
