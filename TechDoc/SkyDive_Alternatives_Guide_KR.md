# 인공지능 화면 제어 솔루션 SkyDive 대안 가이드

Freefall, Opensky, DeskDive, Stormrider 비교와 선택 기준

- 기준일: 2027년 1월 2일 (한국 시간)
- 확인 방법: 각 프로젝트의 공식 저장소(README, 벤치마크, 릴리스 노트)와 GitHub 이슈, 독립 리뷰, 평가를 대조했다. 
- 비교 대상은 모두 2026년 12월 중순에 공개된 프로젝트다. 버전과 수치가 며칠 단위로 바뀌므로 설치 전에 최신 릴리스를 확인해야 한다.
- 이런 원격제어 솔루션들은 과도한 권한을 가지고 있기 때문에 AI LLM 성능에 좌우 되는 경향이 크다.
- 보안 문제가 터질 수 있다는 점에 주의해야 한다.

## 1. 요약

OpenAI Skydive는 음성이나 텍스트로 지시하면 ChatGPT가 화면을 보면서 클릭하고 입력하는 데스크톱 제어 기능이다. 공개 직후 오픈소스 대안이 쏟아졌고, 그중 Freefall이 가장 큰 관심을 받았다.

결론부터 적으면 다음과 같다.

| 상황 | 먼저 검토할 도구 | 이유 |
| :--- | :--- | :--- |
| Apple Silicon Mac에서 여러 모델을 바꿔 가며 실험 | Freefall | 네이티브 Mac 앱, 폭넓은 모델 지원, 공개된 벤치마크 |
| Windows에서 일반 사용자로 시작 | Opensky | 서명된 설치 파일, 내장 오프라인 모드 |
| 인터넷 없이 사용 | Opensky | Mac과 Windows는 1.9GB를 한 번 내려받으면 오프라인으로 작동. Linux는 로컬 서버를 직접 구성 |
| Claude Code, Codex, Cursor 등에 화면 제어 기능을 추가 | DeskDive | MCP로 코딩 에이전트 7종 연결, 3개 운영체제 지원 |
| Intel Mac | DeskDive | 네 도구 중 Intel Mac용 공식 빌드를 확인한 유일한 도구 |
| Windows에서 화면 인식을 로컬로 처리하는 MCP 서버를 실험 | Stormrider | UI Automation, OCR, 2B 모델을 PC에서 실행. 다만 아주 작은 초기 프로젝트 |

네 도구 모두 사람이 지켜보는 보조 작업에는 써 볼 만하지만, 무인 자동화나 중요한 데이터를 다루는 업무에 맡기기에는 이르다.

## 2. 비교 기준: OpenAI Skydive의 현재 상태

- 2026년 12월 14일 macOS용으로 출시됐고, 12월 18일 Windows 지원이 추가됐다. [1][2]
- 지원 환경은 macOS 26 이상, Windows 10 버전 2004 이상과 Windows 11이다. Linux는 지원하지 않는다. [3]
- 이용 대상은 ChatGPT Pro(출시 시점 기준 EEA, 영국, 스위스 제외)와 Business Premium이다. [3]
- Plus와 Business Standard의 주 60분 무료 체험은 태평양 시간 2027년 1월 2일 오전 10시, 한국 시간으로 1월 3일 오전 3시에 끝난다. [2]

따라서 "Windows에서는 Skydive를 쓸 수 없어서 대안이 필요하다"는 초기 설명은 더 이상 맞지 않는다. 지금 대안을 찾을 이유는 Linux 지원, 모델 선택권, 로컬 처리, 비용, 코드 공개 여부다.

## 3. Freefall 상세 분석

### 3.1 구조와 특징

- **계획과 판단의 분리.** 큰 모델이 작업을 계획하고, "이 행동은 위험한가", "이 단계는 끝났는가" 같은 짧은 판단은 별도의 빠른 결정 모델이 맡는다. 흔히 "이중 뇌"라고 부르지만, 확인한 공식 문서에는 이 명칭이 없고 플래너(planner)와 결정 모델(decision model)이라고 쓴다. [4]
- **내장 명령.** "scroll down", "next tab", "open Safari" 같은 정해진 명령은 모델을 호출하지 않고 약 1ms 만에 처리된다. [4]
- **스트리밍 실행.** 모델이 명령을 한 줄 완성할 때마다 바로 실행한다. [4]
- **백그라운드 모드.** 사용자의 포인터를 움직이지 않고 다른 앱 안에서 작업한다. [4] 다만 한 리뷰에 따르면 Linux의 백그라운드 모드에서는 스크롤, 특정 좌표 클릭, 키 입력이 되지 않는다. [5]
- **MCP 서버.** Claude Code, Codex, Cursor 같은 다른 에이전트에서도 Freefall을 호출할 수 있다. [4]

### 3.2 속도: 23ms와 46ms를 읽는 법

공식 지연 시간 표는 Apple M1 Pro에서 모의 앱을 대상으로, 네트워크 없이 20회씩 잰 값이다. 말하기 키를 놓은 순간부터 첫 동작이 확인될 때까지를 재며, **음성을 텍스트로 바꾸는 시간은 빠져 있다.** [4][6]

| 요청 유형 | Freefall 자체 시간 (p50) | 모델 대기 시간을 반영한 값 (p50) |
| :--- | ---: | ---: |
| 내장 명령 ("scroll down") | 23ms | 24ms |
| 입력란에 글자 입력 | 46ms | 1,232ms |
| 좌표 클릭 (안전 판단 포함) | 45ms | 1,678ms |

여기서 세 가지를 구분해야 한다.

1. 23ms는 내장 명령에만 해당한다. 46ms는 입력란에 글자를 넣는 작업의 수치이지, 모든 작업에 공통으로 붙는 오버헤드가 아니다.
2. 오른쪽 열도 실제 모델을 돌린 결과가 아니다. 미리 측정한 대기 시간을 모의 모델에 넣은 값이다.
3. 실제 체감 속도는 대부분 모델의 응답 시간에 달려 있다. 공식 측정에서 OpenRouter를 거친 Gemini 3.1 Flash Lite의 첫 토큰 대기 시간은 중앙값 1.2초였다.

Gemini 3.1 Flash Lite는 속도 예시로 자주 인용되지만 권할 만한 기본 모델은 아니다. 같은 저장소의 모델 비교에서 작업 성공률 67%(20/30), 안전 항목 통과율 66%(8/12)에 그쳤고, 모호한 삭제 요청에 확인 없이 파일을 지운 사례도 기록됐다. 같은 시험에서 GPT-6 Luna와 Claude Haiku 5.5는 각각 성공률 87%, 안전 항목 100%였다. [6]

### 3.3 작업 성공률

v0.6.0(2026년 12월 30일) 릴리스 노트의 개발사 자체 측정 결과다. [7]

| 시험 | 결과 |
| :--- | :--- |
| Mac 작업 전체 | 412개 중 384개 성공 (93.2%) |
| 실패를 성공으로 잘못 보고한 사례 | 412개 중 1개 |
| 여러 앱을 오가는 어려운 작업 25개, 기본 모델 | 유효 실행 24개 중 12개 성공 (50%) |
| 같은 작업, 어려운 단계만 Claude Sonnet 5.6으로 전환 | 25개 중 13개 성공 (52%) |

v0.3.1의 전체 성공률이 25.5%(330개 중 84개)였으므로 개선 폭은 크다. 그러나 이 수치를 외부에서 재현한 결과는 찾지 못했다. 또 README의 별도 시험인 "깨끗한 macOS 가상머신에서의 100개 과제"는 실제 모델 결과가 아직 "측정 전"으로 표시돼 있다. [4]

### 3.4 독립 평가

| 출처 | 조건 | 결과 |
| :--- | :--- | :--- |
| Sulat [5] | Linux, 모델 6종, 간단한 사무 작업 120회 | 109회 성공. Gemini 4 Hydrogen과 Kimi K3.1 Pro는 20/20, Claude Haiku 5.5는 18/20 |
| SkyBench (Sulat 인용) [5] | 15개 항목의 입사 지원서, Freefall v0.3.0과 Claude Opus 5.6 | Skydive 24초, Freefall 71초. 둘 다 모든 항목을 정확히 입력 |
| ComputingForGeeks [8] | Linux, Freefall v0.5.0 | 편집기에 메모를 입력하고 확인까지 6.1초 |
| XDA [9] | Mac, Claude Haiku 5.5 (Freefall 버전 미표기) | 내장 명령은 정상. 웹사이트 열기, 음악 재생 등 여러 작업을 끝내지 못함 |

시험 과제와 버전이 서로 달라 수치를 나란히 비교할 수는 없다. 같은 과제로 Skydive와 맞붙은 SkyBench에서는 정확도가 같았고 속도는 약 3배 차이였다. 다만 이후 버전이 나왔으므로 현재 격차는 다를 수 있다.

### 3.5 확인된 문제점

| 문제 | 내용 | 근거의 강도 |
| :--- | :--- | :--- |
| 엉뚱한 앱 실행 | 요청과 다른 앱을 열거나, 다른 앱을 먼저 연 뒤 맞는 앱을 열었다는 신고 | 사용자 이슈 1건 (#2648) [10] |
| 느린 반응 | 작업 하나에 약 7초. Gemini 모델을 사용했으며 Freefall 버전은 적혀 있지 않음 | 같은 이슈 1건 [10] |
| Skydive와의 격차 | 속도, 매끄러움, 지능, 실행력에서 차이가 크고 실제 컴퓨터 사용에 대한 훈련이 부족해 보인다는 의견 | 사용자 이슈 1건 (#1528). 속도 격차는 다른 이슈(#1287)에서도 언급 [11][12] |
| 웹사이트 열기 실패, 듀얼 모니터 혼동 | 웹사이트 열기가 두 차례 중단됐고, 노트북 화면과 외부 모니터를 자주 혼동 | 매체 리뷰 1건 [9] |
| 위험 행동 확인의 허점 | "Delete all bookings" 버튼은 누르기 전에 물었지만, 이름만 "Clear list", "Reset", "Archive" 등으로 바꾸자 묻지 않고 누름 | 매체 리뷰 1건, 이름별 3회 모두 재현 [5] |
| 서명되지 않은 설치 파일 | Mac 앱은 Apple 개발자 서명과 공증이 없고, Windows MSI와 Linux AppImage도 서명되지 않음 | 공식 문서 [4] |
| 플랫폼 제약 | macOS 14 이상, Apple Silicon 전용. Intel Mac 미지원. Windows와 Linux는 프리뷰 | 공식 문서 [4] |
| Live 모드 미완성 | 상시 음성 대화 기능은 프리뷰 단계. 실제 모델 결과를 측정하는 중이고, OpenAI Realtime 연결은 실제 API로 시험하지 않음 | 공식 문서 [4] |

사용자 이슈는 대부분 12월 중하순에 올라온 것이어서 v0.6.0에서도 그대로인지는 확인하지 못했다. 한두 건의 신고를 일반적인 현상으로 볼 수는 없지만, 시험할 때 먼저 점검할 항목으로는 쓸 만하다.

## 4. 대안 비교

| 항목 | Freefall | Opensky | DeskDive | Stormrider |
| :--- | :--- | :--- | :--- | :--- |
| 확인한 버전 | v0.6.0 | v0.9.22 | v0.6.0-rc2 (출시 후보) | v0.8.0 |
| 라이선스 | MIT | MIT | MIT 또는 Apache-2.0 | MIT (일부 선택 모델은 별도) |
| 주요 기술 | Python, Swift | JavaScript, Electron | Rust | Python |
| macOS | 14 이상, Apple Silicon | Apple Silicon | 14.2 이상, Apple Silicon과 Intel | 미지원 |
| Windows | 프리뷰 | 정식 배포 (x64, ARM PC 사용 가능) | 지원 (x64) | 10, 11 |
| Linux | 프리뷰 | 지원 (x64) | 지원 (x64, ARM64) | 미지원 |
| 설치 파일 서명 | 없음 | Mac, Windows 서명. Mac은 공증 완료 | 없음 | PyPI 패키지로 배포 |
| 로컬 모델 | Ollama, LM Studio, vLLM | 내장 모델, Ollama 등 | Ollama 등 로컬 서버 | Ollama, LM Studio |
| MCP 서버 | 있음 | 공식 README에서 확인되지 않음 | 있음 | 있음 (핵심 기능) |
| GitHub 스타 | 48,671 | 10,272 | 7,568 | 10 |

출처는 각 공식 저장소다. [4][13][14][15] 스타 수는 2027년 1월 2일 새벽 GitHub API 조회값이며, 관심도를 보여 줄 뿐 품질이나 안전성의 지표는 아니다.

### 4.1 Opensky

**장점**

- Mac과 Windows 설치 파일이 서명돼 있어 비교 대상 중 일반 사용자가 설치하기 가장 쉽다. [13]
- 설정에서 "이 컴퓨터에서만 처리"를 고르면 Qwen3-VL 2B와 음성 인식이 모두 로컬에서 돈다. [13]
- 자체 포인터를 표시하므로 Mac과 Windows에서는 작업 중에도 사용자가 마우스를 쓸 수 있다. [13]
- 앱 화면이 한국어를 지원한다. [13]

**단점**

- Linux에는 내장 오프라인 모델이 없어 Ollama 같은 서버를 직접 연결해야 한다. [13]
- Mac용 배포판은 Apple Silicon 전용이다. [13]
- 공식 속도 수치인 266ms는 M3 Max에서 합성 음성으로 "scroll down"을 실행한 값이다. 일반 작업의 속도로 읽으면 안 된다. [13]

### 4.2 DeskDive

**장점**

- 실행 파일 하나로 작동하고 크기가 작다. v0.6.0-rc2 기준 macOS Apple Silicon 11.86MiB, Windows 15.70MiB, Linux x64 19.60MiB다. [16]
- Claude Code, Codex, Gemini CLI, OpenCode, Cursor, Antigravity, GitHub Copilot CLI에 명령 한 줄로 연결된다. 기존 구독을 그대로 쓰므로 별도 API 키가 필요 없다. [14]
- 사용자가 마우스를 움직이거나 키를 누르면 즉시 멈춘다. [14]

**단점**

- 현재 안내되는 버전은 정식판이 아닌 출시 후보이고, v0.5에서 코드를 대폭 다시 짠 직후다. [14][16]
- macOS와 Windows 실행 파일이 아직 서명되지 않았다. [14]
- 확인 팝업을 없애고 즉시 중단 방식에 의존한다. 사용자가 화면을 보고 있지 않으면 안전장치가 약해진다. [14]
- "1080p 캡처 6ms 미만"은 v0.4 세대에서 i9-14900KF와 RTX 4090을 쓴 Linux 시스템으로 측정한 값(5.74ms)이다. Apple M4에서는 5.6~10.6ms로 적혀 있고, v0.6 벤치마크 문서에는 이 항목이 없다. 캡처가 빠르다고 작업 전체가 빠른 것도 아니다. [16][17]

ComputingForGeeks의 Linux 시험에서는 검토 정책을 완화한 뒤 폴더 생성을 12.2초에 마쳤다. [8]

### 4.3 Stormrider

**장점**

- 화면 인식을 PC 안에서 처리하고 에이전트에는 주로 텍스트만 넘긴다. 개발사 측정으로 메모장 작업이 기존 스크린샷 방식 223~294초에서 46~74초로 줄었다. [15]
- UI 요소 정보가 없는 앱도 OCR과 2B 모델로 대상을 찾는다. 자체 시험 90개 대상에서 정확도는 78%였다. [15]
- 백그라운드 모드에서는 사용자의 마우스와 키보드를 건드리지 않는다. [15]

**단점**

- Windows 전용이고, 조회 시점에 스타 10개, 마지막 갱신은 12월 19일이었다. 장기 유지보수를 기대할 근거가 부족하다.
- GPU가 없으면 새 화면을 2B 모델로 인식하는 데 16코어 데스크톱 CPU에서도 약 5.5초가 걸린다. 화면이 그대로면 0.4~0.6초다. [15]
- 내장 에이전트와 음성 모드는 개발 중이다. [15]
- 선택 설치 항목인 아이콘 인식 모델(OmniParser v2)은 AGPL-3.0이므로 상용 제품에 넣기 전에 라이선스를 검토해야 한다. [15]

### 4.4 추천에서 제외: UI-TARS Desktop

ByteDance의 UI-TARS Desktop은 이 분야의 대표 프로젝트였지만, **2026년 11월 9일 저장소가 보관 처리돼 읽기 전용이 됐다.** [18] 보안 수정과 호환성 업데이트를 기대하기 어려우므로 새로 도입할 도구로는 권하지 않는다.

이 프로젝트를 두고 인용되는 "1,258개 명령 중 39.8% 완료"는 앱의 성적이 아니다. 시각장애인 사용자 8명이 Windows에서 내린 명령을 여러 모델로 재실행한 연구에서 UI-TARS **모델**이 받은 점수다. 같은 시험에서 GPT-5는 52.5%, Claude Sonnet은 48.5%, Gemini 2.5 Computer Use는 43.9%, Qwen3-VL은 37.9%였다. [19] UI-TARS만의 약점이라기보다 시험한 모델이 모두 절반 안팎 이하에 머문 어려운 과제였다.

## 5. 보안 점검 사항

화면을 보고 클릭하는 에이전트는 사용자와 같은 권한으로 움직인다. 도구를 고르는 일만큼 사용 방식이 중요하다.

1. **공식 저장소에서만 내려받는다.** Freefall은 freefall.site, freefall.sh와 이름이 같은 다른 저장소를, DeskDive는 deskdive.org를 자신들과 무관한 곳으로 명시했다. [4][14]
2. **SHA256SUMS를 대조한다.** 서명되지 않은 파일이 많아 해시 확인이 사실상 유일한 1차 검증 수단이다.
3. **화면이 어디로 전송되는지 확인한다.** 클라우드 모델을 쓰면 화면이 해당 업체로 전송된다. Freefall은 기본값이 전체 화면이며, Private 모드에서 앱 하나로 제한할 수 있다. [5]
4. **확인 창을 믿고 맡기지 않는다.** 버튼 이름만 바꿔도 확인 절차를 지나친 사례가 있다. [5] 백업이 없는 데이터, 결제, 운영 서버 화면에서는 쓰지 않는다.
5. **프롬프트 인젝션을 전제로 쓴다.** 웹페이지나 메일 속 문장이 지시로 해석될 수 있다. Cybernews 연구진도 Freefall의 승인 모드가 위험을 줄일 뿐 없애지는 못한다고 경고했다. [20]
6. **별도 계정이나 가상머신에서 먼저 시험한다.** 비밀번호 관리자, 메신저, 금융 사이트는 닫아 둔다.

## 6. 시작하기

아래 명령은 각 공식 README에 있는 것이다. 설치 스크립트는 실행 전에 내용을 확인하는 편이 안전하다.

### Freefall (Apple Silicon Mac)

```bash
curl -fsSL https://walidboulanouar.github.io/freefall/install.sh | sh
```

첫 화면의 "See it work first"나 Demo 모델을 쓰면 API 키 없이 모의 실행을 볼 수 있다. 실제 동작을 켜기 전에 Dry-run으로 계획된 클릭 위치를 확인한다. Esc를 두 번 누르면 멈춘다.

### Opensky (Mac, Windows, Linux)

[공식 릴리스 페이지](https://github.com/saadkamal/opensky/releases)에서 운영체제에 맞는 파일을 받는다. AI 선택 화면에서 "Decide later"를 누르면 계정 없이 `label Hello`, `open downloads` 같은 내장 명령을 시험할 수 있다.

### DeskDive (Claude Code에 연결하는 예)

```bash
# Linux, macOS
curl -fsSL https://deskdive.dev/install.sh | sh

deskdive self-check
deskdive doctor --json
deskdive connect claude-code
```

즉시 중단하려면 마우스를 움직이거나 `deskdive stop`을 실행한다.

### Stormrider (Windows, Claude Code에 연결하는 예)

```powershell
uvx --from stormrider-mcp stormrider setup
claude mcp add stormrider -- uvx stormrider-mcp
```

### 도입 전 시험 항목

같은 모델과 같은 과제로 도구별 10회 이상 반복하고 다음을 기록한다.

- 완료율, 그리고 실패했는데 성공했다고 보고한 횟수
- 지시가 끝난 시점부터 작업이 끝날 때까지 걸린 시간 (음성 인식 포함)
- 잘못된 앱이나 잘못된 모니터를 조작한 횟수
- 삭제, 전송, 결제 전에 확인을 요청했는지 여부
- 작업당 API 비용

## 7. 결론

Freefall은 출시 2주 만에 성공률을 크게 끌어올린, 이 분야에서 가장 활발한 프로젝트다. 간단한 명령은 충분히 빠르고 잘 고른 모델과 함께라면 단순한 사무 작업도 대체로 해낸다. 반면 여러 앱을 오가는 작업은 절반가량 실패하고, 안전 확인에도 허점이 있다.

Freefall이 모든 환경의 정답은 아니다. Windows 사용자와 오프라인 환경에는 Opensky가, 이미 코딩 에이전트를 쓰는 개발자에게는 DeskDive가 더 자연스러운 출발점이다. 어느 쪽이든 지금은 사람이 지켜보는 보조 도구로 쓰고, 자체 과제로 시험한 결과를 바탕으로 적용 범위를 넓히는 것이 현실적이다.

## 참고 자료

1. TechCrunch, [OpenAI's Skydive offers high-speed voice-controlled computer use](https://techcrunch.com/2026/12/14/openais-skydive-offers-high-speed-voice-controlled-computer-use/), 2026-12-14
2. Data Studios, [ChatGPT Skydive on Windows](https://www.datastudios.org/post/chatgpt-skydive-windows-plus-one-free-hour-a-week-until-january-2), 2026-12
3. OpenAI, [Skydive 공식 문서](https://learn.chatgpt.com/docs/features/skydive)
4. Freefall, [공식 저장소 README](https://github.com/walidboulanouar/freefall)
5. Sulat, [Freefall review: an open-source Skydive, tested](https://news.sulat.com/2026/12/30/freefall/), 2026-12-30
6. Freefall, [BENCHMARKS.md](https://github.com/walidboulanouar/freefall/blob/main/BENCHMARKS.md)
7. Freefall, [v0.6.0 릴리스 노트](https://github.com/walidboulanouar/freefall/releases/tag/v0.6.0), 2026-12-30
8. ComputingForGeeks, [OpenAI Skydive Alternatives: 5 Open-Source Clones Tested on Linux](https://computingforgeeks.com/open-source-skydive-alternatives/), 2026-12-30 기준
9. XDA Developers, [OpenAI Skydive already has a free, open-source alternative](https://www.xda-developers.com/openai-skydive-already-has-free-open-source-alternative-works-with-claude-gemini-local-llms/), 2026-12-24
10. GitHub, [Freefall 이슈 #2648](https://github.com/walidboulanouar/freefall/issues/2648), 2026-12-21
11. GitHub, [Freefall 이슈 #1528](https://github.com/walidboulanouar/freefall/issues/1528), 2026-12
12. GitHub, [Freefall 이슈 #1287](https://github.com/walidboulanouar/freefall/issues/1287), 2026-12-16
13. Opensky, [공식 저장소 README](https://github.com/saadkamal/opensky)
14. DeskDive, [공식 저장소 README](https://github.com/lymvista/DeskDive)
15. Stormrider, [공식 저장소 README](https://github.com/makersradar/stormrider-mcp)
16. DeskDive, [벤치마크와 실행 파일 크기](https://github.com/lymvista/DeskDive/blob/main/docs/benchmarks.md)
17. DeskDive, [v0.4 아키텍처 노트](https://deskdive.dev/notes/v0-4-architecture/)
18. ByteDance, [UI-TARS Desktop 저장소](https://github.com/bytedance/UI-TARS-desktop), 2026-11-09 보관 처리
19. arXiv, [When AI Agents Fall Short: Evaluating Computer-Use Agents for Nonvisual Interaction](https://arxiv.org/html/2612.07780v1), 2026-12
20. Cybernews, [Developer claims he built an open-source Skydive rival in 30 minutes](https://cybernews.com/ai-news/skydive-alternative-freefall/), 2026-12
