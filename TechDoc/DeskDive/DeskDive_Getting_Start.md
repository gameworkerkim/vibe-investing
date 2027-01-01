# DeskDive 설치·사용·보안 매뉴얼 (macOS / Windows)

- 작성 기준일: 2027-01-02
- 기준 버전: **v0.6.0-rc2** (정식판이 아닌 릴리스 후보. 작성 시점에 설치 스크립트가 받는 최신 배포본)
- 공식 사이트: <https://deskdive.dev/>
- 공식 저장소: <https://github.com/lymvista/DeskDive>
- 라이선스: MIT 또는 Apache-2.0

> **검증 범위**
> 공식 문서와 공개 소스 코드(v0.6.0-rc2 태그, 커밋 `cf25731`)를 읽고 작성했다.
> "코드 확인"은 공식 문서에 없거나 문서와 달라 소스에서 직접 확인한 내용, "일반 권고"는 DeskDive 문서가 아닌 일반적인 OS·보안 지식에 따른 내용이다.

## 목차

1. [DeskDive란](#1-deskdive란)
2. [설치 전 반드시 알아야 할 것](#2-설치-전-반드시-알아야-할-것)
3. [macOS 설치](#3-macos-설치)
4. [Windows 설치](#4-windows-설치)
5. [사용법](#5-사용법)
6. [설정 파일](#6-설정-파일)
7. [보안 주의사항](#7-보안-주의사항)
8. [문제 해결](#8-문제-해결)
9. [업데이트와 제거](#9-업데이트와-제거)
10. [명령어 요약](#10-명령어-요약)
11. [참고 자료](#11-참고-자료)

---

## 1. DeskDive란?

AI 모델이나 코딩 에이전트가 **내 컴퓨터 화면을 보고 마우스와 키보드를 조작**하게 해 주는 오픈소스 도구다. Rust로 작성한 25 MiB 이하의 단일 실행 파일이며, OpenAI Skydive의 오픈소스 대안을 표방한다.

### 세 가지 사용 방식

| 방식 | 명령 | 적합한 경우 |
| --- | --- | --- |
| 코딩 에이전트에 연결 (공식 권장) | `deskdive connect <에이전트>` | Claude Code, Codex 등을 이미 구독 중일 때. 별도 API 키 불필요 |
| DeskDive에서 에이전트 CLI 실행 | `deskdive agent <CLI>` | CLI의 로그인과 권한을 유지한 채 실행하고 싶을 때 |
| 모델을 직접 연결 | `deskdive run` / `plan` / `guide` | Ollama 같은 로컬 모델이나 API 키로 단독 실행할 때 |

### 지원 대상

- **에이전트 7종**: Claude Code, Codex, Gemini CLI, OpenCode, Cursor, Antigravity, GitHub Copilot CLI
- **모델**: Anthropic, Gemini, DeepSeek, Ollama, OpenAI 호환 엔드포인트, 실시간 음성(OpenAI Realtime, Gemini Live, Qwen Omni, MiniCPM-o)
- **OS**: macOS 14.2 이상(Apple Silicon, Intel), Windows x64, Linux(X11, Wayland)

### 장점과 한계

| 장점 | 한계 |
| --- | --- |
| 기존 구독을 재사용하므로 추가 API 비용이 없음 | 릴리스 후보 단계이며 변경이 잦음 |
| 로컬 모델만 쓰면 화면 데이터를 기기 안에 둘 수 있음 | 맥·윈도우 바이너리 모두 코드 서명이 없음 |
| 마우스·키보드를 건드리면 자동화가 즉시 중단됨 | 행동마다 승인을 묻는 확인 창이 없음 |
| 소스 공개, 내장 분석·크래시 수집 없음 | 독립적인 제3자 보안 감사를 받지 않음 |

---

## 2. 설치 전 반드시 알아야 할 것

1. **공식 배포처는 두 곳뿐이다.** `deskdive.dev`와 `github.com/lymvista/DeskDive/releases`. `deskdive.org`는 공식 측이 무관하다고 밝힌 비공식 사이트이므로 받지 않는다.
2. **바이너리에 서명이 없다.** 맥은 미서명·미공증, 윈도우는 서명 절차가 진행 중이다. OS가 배포자를 확인해 주지 못하므로 SHA-256 대조가 필수다.
3. **확인 창 없이 행동한다.** 예전의 확인 팝업은 v0.6에서 없어졌다. 공식 사이트에 아직 "Local Confirm" 설명이 남아 있을 수 있으나 현재 버전 기준이 아니다.
4. **비밀번호 관리자 자동 보호도 없어졌다.** 보호할 앱은 사용자가 직접 설정해야 한다.
5. **윈도우 v0.6.0-rc2에서는 앱 차단 설정이 정상 동작하지 않는다.** [7.3절](#73-앱-차단-설정의-os별-함정)을 반드시 읽는다.

> **권고**: 첫 설치는 업무용 주 PC가 아니라 여분의 기기, 가상머신, 또는 별도 OS 사용자 계정에서 한다. 금융, 사내 기밀, 고객 정보가 열리는 환경에서는 정식판과 서명이 나올 때까지 보류하는 편이 안전하다.

---

## 3. macOS 설치

### 3.1 요구 사항

- macOS 14.2 이상
- Apple Silicon 또는 Intel
- 선택: 화면 녹화 기능을 쓸 경우 `ffmpeg`

### 3.2 방법 A: 직접 내려받아 검증 (권장)

**1단계. 칩 종류 확인**

```sh
uname -m
# arm64  -> Apple Silicon
# x86_64 -> Intel
```

**2단계. 내려받기**

```sh
mkdir -p ~/Downloads/deskdive && cd ~/Downloads/deskdive

VER=v0.6.0-rc2
case "$(uname -m)" in
  arm64)  FILE=deskdive-aarch64-apple-darwin.tar.gz ;;
  x86_64) FILE=deskdive-x86_64-apple-darwin.tar.gz ;;
esac

curl -fLO "https://github.com/lymvista/DeskDive/releases/download/$VER/$FILE"
curl -fLO "https://github.com/lymvista/DeskDive/releases/download/$VER/SHA256SUMS"
```

**3단계. 체크섬 검증**

```sh
grep "$FILE" SHA256SUMS | shasum -a 256 -c -
```

`OK`가 나와야 한다. `FAILED`가 나오면 파일을 지우고 중단한다.

**4단계. 설치**

```sh
mkdir unpacked && tar -xzf "$FILE" -C unpacked
mkdir -p ~/.local/bin
install -m 755 "$(find unpacked -type f -name deskdive)" ~/.local/bin/deskdive
```

**5단계. PATH 등록** (zsh 기준)

```sh
echo 'export PATH="$HOME/.local/bin:$PATH"' >> ~/.zshrc
source ~/.zshrc
deskdive --version
```

### 3.3 방법 B: 공식 설치 스크립트

```sh
curl -fsSL https://deskdive.dev/install.sh | sh
```

스크립트는 SHA-256을 자동으로 대조하고 `~/.local/bin/deskdive`에 설치한다. 내용을 먼저 확인하고 버전까지 고정하려면 다음과 같이 한다.

```sh
curl -fsSL https://deskdive.dev/install.sh -o install.sh
less install.sh
DESKDIVE_VERSION=v0.6.0-rc2 sh install.sh
```

설치 후 `deskdive`를 찾지 못하면 위 5단계의 PATH 등록을 한다.

### 3.4 방법 C: 소스 빌드

미서명 바이너리를 쓰지 않으려는 경우다. Rust 1.95 이상이 필요하다.

```sh
cargo install --locked --git https://github.com/lymvista/DeskDive --tag v0.6.0-rc2
```

### 3.5 격리 속성 해제 (필요할 때만)

macOS가 실행을 차단하면, **체크섬 검증을 마친 뒤에만** 실행한다.

```sh
xattr -d com.apple.quarantine "$(command -v deskdive)"
```

- `No such xattr`가 나오면 격리 속성이 없다는 뜻이므로 그대로 진행한다. 브라우저가 아니라 `curl`로 받으면 보통 이 경우다.
- Gatekeeper를 시스템 전체에서 끄는 `spctl --master-disable`은 쓰지 않는다.

### 3.6 권한 부여

**시스템 설정 > 개인정보 보호 및 보안**에서 허용한다.

| 권한 | 용도 | 필요 여부 |
| --- | --- | --- |
| 화면 기록 | 화면 캡처 | 필수 |
| 손쉬운 사용 | 마우스·키보드 입력, 창 정보 읽기 | 필수 |
| 마이크 | 음성 대화 | 음성을 쓸 때만 |

허용한 뒤 터미널을 완전히 종료하고 다시 연다.

> **주의 (일반 권고)**: 터미널에서 실행하는 도구의 권한은 보통 DeskDive가 아니라 **터미널 앱이나 Cursor 같은 호스트 앱**에 부여된다. 그러면 그 앱에서 실행하는 다른 프로그램도 화면 기록과 입력 제어 권한을 함께 쓸 수 있다. 평소 쓰는 터미널 대신 DeskDive 전용 터미널 앱을 하나 정해 그 앱에만 권한을 주는 것이 좋다.

### 3.7 동작 확인

```sh
deskdive self-check
deskdive doctor --json
```

`self-check`는 네트워크에 접속하지 않는다. `capture_ok`가 `false`라면 화면 기록 권한부터 확인한다.

---

## 4. Windows 설치

### 4.1 요구 사항

- 64비트(x64) Windows. 공식 배포본은 x64용 하나뿐이다.
- PowerShell
- 선택: 화면 녹화 기능을 쓸 경우 `ffmpeg`

관리자 권한은 필요 없다. 아래 명령은 모두 **일반 권한 PowerShell**에서 실행한다.

### 4.2 방법 A: 직접 내려받아 검증 (권장)

**1단계. 내려받기**

```powershell
$Ver  = 'v0.6.0-rc2'
$File = 'deskdive-x86_64-pc-windows-msvc.zip'
$Base = "https://github.com/lymvista/DeskDive/releases/download/$Ver"

New-Item -ItemType Directory -Force "$HOME\Downloads\deskdive" | Out-Null
Set-Location "$HOME\Downloads\deskdive"

Invoke-WebRequest "$Base/$File" -OutFile $File
Invoke-WebRequest "$Base/SHA256SUMS" -OutFile SHA256SUMS
```

**2단계. 체크섬 검증**

```powershell
$Expected = ((Select-String -Path SHA256SUMS -Pattern $File -SimpleMatch).Line -split '\s+')[0]
$Actual   = (Get-FileHash -Algorithm SHA256 $File).Hash
if ($Actual -eq $Expected) { 'OK' } else { 'MISMATCH - 설치 중단' }
```

`OK`가 나올 때만 다음으로 넘어간다.

**3단계. 설치**

```powershell
Expand-Archive $File -DestinationPath unpacked -Force
$Bin = "$env:LOCALAPPDATA\DeskDive\bin"
New-Item -ItemType Directory -Force $Bin | Out-Null
Get-ChildItem unpacked -Recurse -Filter deskdive.exe | Copy-Item -Destination $Bin
```

**4단계. PATH 등록**

```powershell
$UserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (($UserPath -split ';') -notcontains $Bin) {
    [Environment]::SetEnvironmentVariable('Path', "$UserPath;$Bin", 'User')
}
```

PowerShell을 새로 열고 확인한다.

```powershell
deskdive --version
```

### 4.3 방법 B: 공식 설치 스크립트

```powershell
irm https://deskdive.dev/install.ps1 | iex
```

SHA-256을 자동으로 대조하고 `%LOCALAPPDATA%\DeskDive\bin`에 설치한다. 다만 **PATH를 영구 등록하지 않고** 현재 창에서만 쓸 명령을 안내한다(코드 확인). 설치 후 다음을 실행하고 PowerShell을 새로 연다.

```powershell
$Bin = "$env:LOCALAPPDATA\DeskDive\bin"
$UserPath = [Environment]::GetEnvironmentVariable('Path', 'User')
if (($UserPath -split ';') -notcontains $Bin) {
    [Environment]::SetEnvironmentVariable('Path', "$UserPath;$Bin", 'User')
}
```

내용 확인과 버전 고정을 함께 하려면 다음과 같이 한다.

```powershell
irm https://deskdive.dev/install.ps1 -OutFile install.ps1
notepad install.ps1
$env:DESKDIVE_VERSION = 'v0.6.0-rc2'
Get-Content install.ps1 -Raw | iex
```

### 4.4 SmartScreen과 백신 경고 (일반 권고)

서명이 없으므로 경고가 나올 수 있다.

- 체크섬이 일치할 때만 해당 파일에 한해 허용한다.
- Defender나 SmartScreen을 끄거나, 다운로드 폴더 전체를 예외로 등록하지 않는다.
- 회사 PC에서 차단되면 우회하지 말고 보안 담당자에게 승인을 요청한다.

### 4.5 동작 확인

```powershell
deskdive self-check
deskdive doctor --json
```

### 4.6 관리자 권한으로 실행하지 않는다 (일반 권고)

일반 권한으로 실행한 프로그램은 보통 관리자 권한 창에 입력을 보낼 수 없다. 이 제한은 안전장치다. DeskDive나 연결된 에이전트를 관리자로 실행하면 AI가 시스템 설정까지 조작할 수 있게 된다.

---

## 5. 사용법

### 5.1 먼저 멈추는 법부터

자동화를 시작하기 전에 아래 방법을 직접 시험해 본다.

| 방법 | 설명 |
| --- | --- |
| 마우스를 움직이거나 클릭, 또는 아무 키 입력 | 동작이 진행 중일 때 즉시 중단 |
| `Esc`를 0.6초 안에 두 번 | 중단 단축키 |
| `deskdive stop` | 다른 터미널에서 중단 |
| HUD의 `Stop` | `--hud`로 실행했을 때 |

- 중단하면 눌려 있던 키와 마우스 버튼이 해제된다.
- **이미 실행된 클릭, 전송된 메시지, 모델로 보낸 화면은 되돌릴 수 없다.**
- 마우스·키 입력으로 멈추는 기능은 에이전트가 **행동하는 동안에만** 작동한다(코드 확인). 에이전트가 생각 중일 때 마우스를 움직여도 세션은 멈추지 않는다. 확실히 끝내려면 `deskdive stop`을 쓴다.
- 다시 시작하려면 사용자가 직접 `deskdive resume`을 실행한다. 원격 모델은 스스로 재개할 수 없다.

### 5.2 코딩 에이전트에 연결 (권장)

```sh
# 설정 파일을 바꾸지 않고 등록될 내용만 미리 보기
deskdive mcp --print-config

# 연결: 사용하는 에이전트 하나를 고른다
deskdive connect claude-code
# codex | gemini-cli | opencode | cursor | antigravity | github-copilot

# 연결 해제
deskdive disconnect claude-code
```

연결 후 에이전트를 다시 시작한다. 연결 시 수정되는 파일은 다음과 같으며, 미리 백업해 두는 것이 좋다.

| 에이전트 | 수정되는 파일 (홈 폴더 기준) |
| --- | --- |
| Claude Code | `.claude.json` |
| Codex | `.codex/config.toml` |
| Gemini CLI | `.gemini/settings.json` |
| OpenCode | `.config/opencode/opencode.json` |
| Cursor | `.cursor/mcp.json` |
| Antigravity | `.gemini/config/mcp_config.json` |
| GitHub Copilot CLI | `.copilot/mcp-config.json` |

에이전트에는 다음 도구 6개가 추가된다.

| 도구 | 기능 | 위험도 |
| --- | --- | --- |
| `desktop_observe` | 화면과 창 정보 읽기 | 화면 내용이 에이전트로 전달됨 |
| `desktop_act` | 클릭, 입력, 연속 동작 | **가장 높음** |
| `overlay_annotate` | 화면에 표시만 하고 클릭하지 않음 | 낮음 |
| `session_status` | 상태 확인 | 낮음 |
| `session_resume` | 재개 방법 안내(실제 재개는 불가) | 낮음 |
| `session_stop` | 중단 | 낮음 |

> **권고**: 에이전트의 권한 설정에서 `desktop_act`는 "항상 허용"으로 두지 말고 매번 확인하도록 한다. DeskDive 자체에는 확인 창이 없으므로 이것이 사실상의 승인 절차다.

**첫 요청 예시**

```text
DeskDive로 현재 화면을 읽고 어떤 창이 열려 있는지만 알려줘. 클릭이나 입력은 하지 마.
```

```text
계산기 앱을 열어 12 곱하기 7을 계산하고 결과를 알려줘. 다른 앱은 건드리지 마.
```

### 5.3 DeskDive에서 에이전트 실행

```sh
deskdive agent claude
deskdive agent codex
```

### 5.4 모델을 직접 연결해 사용

[6장](#6-설정-파일)의 설정을 마친 뒤, 위험이 낮은 순서로 시험한다.

```sh
# 1) 관찰과 계획만. 입력하지 않음
deskdive plan --task "화면에 무엇이 있는지 설명해줘"

# 2) 화면에 안내 표시만. 클릭하지 않음
deskdive guide --task "내보내기 버튼의 위치를 표시해줘"

# 3) 실제 조작
deskdive --hud run --task "설정을 열어 오디오 출력 장치를 확인해줘" --max-turns 10
```

`--max-turns`로 반복 횟수를 제한하면 의도치 않은 장시간 실행을 줄일 수 있다.

### 5.5 화면 녹화

시스템에 `ffmpeg`가 있어야 한다.

```sh
deskdive record -o test.mp4 --duration-secs 10 --fps 15
```

> **주의 (코드 확인)**: 녹화에는 앱·영역 차단 설정이 적용되지 않는다. 비공개로 지정한 앱도 화면에 있으면 그대로 녹화된다.

---

## 6. 설정 파일

### 6.1 위치

공식 문서는 `~/.config/deskdive/deskdive.toml`로 안내하지만, `XDG_CONFIG_HOME`을 따로 지정하지 않았다면 맥과 윈도우의 실제 기본 경로는 다르다(코드 확인).

| OS | 기본 경로 |
| --- | --- |
| macOS | `~/Library/Application Support/deskdive/deskdive.toml` |
| Windows | `%APPDATA%\deskdive\deskdive.toml` |
| Linux | `~/.config/deskdive/deskdive.toml` |

> **중요**: 문서대로 `~/.config`에 두면 맥에서는 파일을 읽지 않는다. 에이전트 연결 방식에서는 설정 파일이 없어도 오류 없이 **차단 규칙이 하나도 없는 상태로** 실행된다. 저장 후 `deskdive doctor --json`으로 어느 파일을 읽었는지 확인한다.

폴더 만들기:

```sh
# macOS
mkdir -p "$HOME/Library/Application Support/deskdive"
```

```powershell
# Windows
New-Item -ItemType Directory -Force "$env:APPDATA\deskdive"
```

### 6.2 처음 쓰기 좋은 설정: 로컬 모델, 입력 금지

Ollama 등 로컬 서버가 실행 중이고 화면 이미지를 이해하는 모델이 설치되어 있어야 한다.

```toml
version = 3

[providers.local]
kind = "openai-compat"
endpoint = "http://127.0.0.1:11434/v1"
model = "설치한-비전-모델-이름"

[routing]
topology = "brain_only"
brain = { provider = "local" }

[control]
task_kind = "plan"        # plan: 입력 금지 / guide: 표시만 / run: 실제 조작
model_timeout_secs = 60

[boundaries]
private_apps = []         # 7.3절을 읽고 OS에 맞게 채운다
blocked_apps = []
blocked_regions = []

[ui]
hud_style = "pill"
hud_anchor = "top-right"
hud_scale = 1.0
```

`task_kind = "plan"`은 에이전트 연결 방식에도 적용된다(코드 확인). 처음에는 `plan`으로 두고, 동작을 이해한 뒤 `run`으로 바꾼다.

### 6.3 클라우드 모델과 API 키

설정 파일에는 키 값이 아니라 **키의 이름만** 적는다.

```toml
[providers.deepseek]
kind = "openai-compat"
endpoint = "https://api.deepseek.com/v1"
model = "deepseek-chat"
api_key_env = "DEEPSEEK_API_KEY"

[routing]
topology = "brain_only"
brain = { provider = "deepseek" }
```

키는 환경 변수, `env` 파일, OS 키 저장소 순으로 찾는다. `env` 파일은 설정 파일과 같은 폴더에 `env`라는 이름으로 만든다.

```text
DEEPSEEK_API_KEY=발급받은_키
```

macOS에서는 본인만 읽을 수 있게 한다.

```sh
chmod 600 "$HOME/Library/Application Support/deskdive/env"
```

연결 시험(실제로 네트워크에 접속하며 키 값은 출력하지 않음):

```sh
deskdive doctor --auth
```

---

## 7. 보안 주의사항

### 7.1 무엇이 외부로 나가는가?

| 사용 방식 | 외부 전송 |
| --- | --- |
| `deskdive self-check` | 없음 |
| `127.0.0.1` / `localhost`의 로컬 모델 | 없음 |
| 사내망의 다른 서버에 있는 모델 | **전송됨** (다른 기기로 나감) |
| Claude Code, Codex 등 에이전트 연결 | 화면 캡처와 창 정보가 에이전트로 전달되고, 클라우드 에이전트라면 그 사업자에게 전송됨 |
| 클라우드 API 직접 연결 | 프롬프트, 화면, 음성 사용 시 마이크 소리 |

DeskDive 자체에는 분석 도구나 크래시 수집 기능이 없다고 공식 문서가 밝히고 있다. 그러나 "로컬 프로그램"이라는 말이 "화면이 밖으로 나가지 않는다"는 뜻은 아니다. **실제 전송 여부는 연결한 모델이 결정한다.**

화면에는 메신저 알림, 메일, 고객 정보, 인증 코드도 함께 찍힌다. 사용 전에 불필요한 창을 닫고 방해금지 모드를 켠다.

### 7.2 프롬프트 인젝션

웹페이지, 메일, 문서에 숨은 지시문을 AI가 명령으로 오해할 수 있다. 공식 보안 문서도 이 위험을 완전히 막을 수 없다고 인정한다.
주의한다고 주의할 수 없는 보안 문제이다.

- 신뢰할 수 없는 웹페이지나 메일을 여는 작업에 `run` 모드를 쓰지 않는다.
- 로그인된 메일, 메신저, 관리자 콘솔을 열어 둔 채 자율 실행하지 않는다.
- 작업 지시에 범위를 명시한다. 예: "계산기만 사용하고 다른 앱은 건드리지 마."
- 결제, 송금, 삭제, 메시지 발송, 권한 변경은 사람이 직접 한다.
- 터미널 앱은 특히 위험하다. 화면의 터미널에 입력할 수 있으면 임의 명령을 실행하는 것과 같다.

### 7.3 앱 차단 설정의 OS별 함정

`[boundaries]`는 세 가지다.

| 항목 | 의도된 동작 |
| --- | --- |
| `private_apps` | 해당 앱이 활성 창이면 화면을 전달하지 않고 조작도 거부 |
| `blocked_apps` | 해당 앱 조작을 거부. **화면은 그대로 전달됨** |
| `blocked_regions` | 지정한 화면 영역의 클릭을 거부. **화면은 그대로 전달됨** |

v0.6.0-rc2 소스를 확인한 결과 실제 동작은 OS마다 다르다.

| OS | 앱 식별 방식 | 결과 |
| --- | --- | --- |
| macOS | 앱의 표시 이름 | 동작함. 이름이 정확히 일치해야 하며 대소문자는 무시 |
| Windows | **앱 이름을 수집하지 않음** | `blocked_apps`는 **효과 없음**. `private_apps`에 하나라도 적으면 **모든 창**이 비공개로 처리되어 화면 전달과 조작이 전부 막힘 |

**macOS 설정 예시**

```toml
[boundaries]
private_apps = ["1Password", "KeePassXC", "Passwords", "암호", "Mail", "메일", "Messages", "메시지"]
blocked_apps = ["Terminal", "터미널", "iTerm2", "System Settings", "시스템 설정"]
blocked_regions = []
```

한국어 macOS에서는 기본 앱이 한글 이름으로 잡힐 수 있으므로 두 이름을 모두 적는다.

**Windows 대응 방법**

- v0.6.0-rc2에서는 `blocked_apps`를 보호 수단으로 믿지 않는다.
- 민감한 앱은 차단 설정 대신 **실행 전에 완전히 종료**한다.
- `task_kind = "plan"`이나 가상머신, 별도 윈도우 계정으로 위험을 줄인다.
- 개발 중인 v0.6.0-rc3 소스에는 `KeePassXC.exe` 같은 실행 파일 이름으로 앱을 식별하는 코드가 들어갔다. 작성 시점에 배포 파일은 확인되지 않았다. 배포 후 업데이트하고 아래 방법으로 직접 시험한다.

**모든 OS 공통 한계 (코드 확인)**

- 판정 기준은 **활성 창**이다. 비공개 앱이 뒤쪽이나 옆 모니터에 보이는 상태라면 화면에 함께 찍힐 수 있다. 비공개 앱은 최소화하지 말고 종료한다.
- 브라우저 안의 웹 서비스는 앱 이름으로 구분할 수 없다.
- `deskdive record`에는 적용되지 않는다.

**차단 설정 시험법**

민감하지 않은 메모 앱을 `private_apps`에 넣고, 그 앱을 맨 앞에 띄운 뒤 에이전트에 "지금 화면을 설명해줘"라고 요청한다. 내용이 설명되면 차단이 작동하지 않는 것이다.

### 7.4 키와 로컬 데이터

- API 키를 `deskdive.toml`, Git 저장소, 채팅에 적지 않는다.
- DeskDive 전용 키를 따로 발급하고 사용 한도를 설정한다. 유출이 의심되면 즉시 폐기한다.
- 단독 실행(`run` 등)은 작업 기록을 `memory.db`, `media/`, `memory.md`에 저장한다. 화면 이미지가 포함될 수 있으므로 디스크 암호화(FileVault, BitLocker)를 켠다.

| OS | 기록 저장 위치 (코드 확인) |
| --- | --- |
| macOS | `~/.local/share/deskdive/` |
| Windows | `HOME` 환경 변수가 있으면 `%HOME%\.local\share\deskdive\`, 없으면 `%TEMP%\deskdive\` |

- 로그를 공유하기 전에 사용자명, 경로, 호스트명을 지운다.

### 7.5 설치와 공급망

- 체크섬은 파일 손상이나 전송 중 변조를 잡아내지만, 저장소 자체가 탈취되어 바이너리와 `SHA256SUMS`가 함께 바뀌면 막지 못한다. 중요한 환경에서는 소스를 검토하고 직접 빌드한다.
- 에이전트에게 설치를 통째로 맡기는 방식(`SKILL.md`를 읽고 설치하라는 프롬프트)은 편리하지만, 원격 문서가 바뀌면 에이전트의 행동도 바뀐다. 보안이 중요하면 직접 설치한다.
- 자동화 환경에서는 `latest` 대신 `DESKDIVE_VERSION`으로 버전을 고정한다.

### 7.6 회사에서 사용할 때 (일반 권고)

- 화면에 개인정보나 영업비밀이 보이면 외부 AI 사업자에게 전송될 수 있다. 사내 AI 이용 정책, 개인정보 처리 기준, 고객과의 비밀유지계약을 먼저 확인한다.
- 운영 서버, 관리자 콘솔, 지갑·거래소 계정에 접속된 PC에는 설치하지 않는다.
- 도입 시 허용 버전, 허용 모델, 허용 작업, 책임자를 문서로 정한다.

### 7.7 실행 전 점검표

- [ ] 공식 배포처에서 받고 SHA-256이 일치함
- [ ] 관리자 권한이 아닌 일반 권한으로 실행함
- [ ] `deskdive stop`과 `Esc` 두 번을 시험함
- [ ] `doctor --json`에서 내 설정 파일이 읽힌 것을 확인함
- [ ] 비밀번호 관리자, 메신저, 메일, 금융 앱을 종료함
- [ ] 방해금지 모드를 켬
- [ ] 화면이 어느 사업자로 전송되는지 알고 있음
- [ ] 에이전트의 `desktop_act`가 매번 승인을 요구함
- [ ] 윈도우라면 `blocked_apps`가 rc2에서 효과 없음을 알고 있음

---

## 8. 문제 해결

| 증상 | 원인과 조치 |
| --- | --- |
| `deskdive`를 찾을 수 없음 | PATH 미등록. 3.2절 5단계 또는 4.2절 4단계를 수행하고 터미널을 새로 연다 |
| 맥에서 실행이 차단됨 | 체크섬 검증 후 3.5절의 격리 속성 해제 |
| 맥에서 화면이 비어 있음 | 화면 기록·손쉬운 사용 권한을 허용하고 호스트 앱을 완전히 재시작 |
| 윈도우에서 모든 화면과 조작이 막힘 | rc2에서 `private_apps`에 값이 있으면 발생. 7.3절 참고 |
| 설정이 적용되지 않음 | 파일 위치 오류. 6.1절의 경로를 확인하거나 `--config <경로>`로 지정 |
| 설정 오류로 시작되지 않음 | `version = 3`인지, `[privacy]`를 `[boundaries]`로 바꿨는지, `protect_password_managers`와 `[routing].verify`를 지웠는지 확인 |
| `connect`가 거부됨 | 설정 파일이 심볼릭 링크나 하드 링크임. `--host-config <실제 파일 경로>` 사용 |
| 멈춘 뒤 동작하지 않음 | `deskdive resume` 실행 |
| 녹화 파일이 생기지 않음 | `ffmpeg` 설치 여부를 `doctor --json`으로 확인 |

진단 로그 남기기:

```sh
deskdive --log deskdive=debug --log-format jsonl --log-file deskdive.jsonl doctor --json
```

보안 취약점은 공개 이슈가 아니라 [GitHub 비공개 신고](https://github.com/lymvista/DeskDive/security/advisories/new)로 제보한다.

---

## 9. 업데이트와 제거

### 9.1 업데이트

릴리스 노트를 먼저 읽고 설치 절차를 새 버전으로 다시 수행한다. 업데이트 후 `self-check`와 7.3절의 차단 시험을 반복한다.

### 9.2 제거

공식 제거 프로그램은 문서에서 확인되지 않았다. 아래는 설치 스크립트와 소스의 경로를 기준으로 정리한 수동 절차다.

**공통: 먼저 에이전트 연결 해제**

```sh
deskdive stop
deskdive disconnect claude-code   # 연결했던 에이전트마다 실행
```

**macOS** (삭제한 기록과 설정은 복구할 수 없다)

```sh
rm ~/.local/bin/deskdive
rm -r "$HOME/Library/Application Support/deskdive"
rm -r ~/.local/share/deskdive
```

이어서 시스템 설정에서 터미널 등 호스트 앱에 준 화면 기록, 손쉬운 사용, 마이크 권한을 회수한다.

**Windows**

```powershell
Remove-Item -Recurse "$env:LOCALAPPDATA\DeskDive"
Remove-Item -Recurse "$env:APPDATA\deskdive"
Remove-Item -Recurse "$env:TEMP\deskdive"
```

`HOME` 환경 변수를 쓰는 환경이라면 `%HOME%\.local\share\deskdive`도 지운다. 사용자 환경 변수 `Path`에서 `DeskDive\bin` 항목을 제거한다. 만든 적 없는 폴더에서 "찾을 수 없음" 오류가 나는 것은 정상이다.

**공통 마무리**: DeskDive용으로 발급한 API 키를 폐기하고, OS 키 저장소에 저장했다면 `deskdive` 항목도 지운다.

---

## 10. 명령어 요약

| 명령 | 기능 | 실제 입력 여부 |
| --- | --- | --- |
| `deskdive self-check` | 오프라인 자가 점검 | 없음 |
| `deskdive doctor --json` | 환경·설정 진단 | 없음 |
| `deskdive doctor --auth` | 모델 엔드포인트와 키 확인 | 없음 (네트워크 사용) |
| `deskdive connect <에이전트>` | 에이전트에 등록 | 없음 (설정 파일 수정) |
| `deskdive disconnect <에이전트>` | 등록 해제 | 없음 (설정 파일 수정) |
| `deskdive mcp --print-config` | 등록 내용 미리 보기 | 없음 |
| `deskdive agent <CLI>` | 에이전트 CLI 실행 | 에이전트에 따라 있음 |
| `deskdive plan` | 관찰과 계획 | 없음 |
| `deskdive guide` | 화면 안내 표시 | 없음 |
| `deskdive run` | 작업 실행 | **있음** |
| `deskdive stop` | 즉시 중단 | 입력 해제 |
| `deskdive resume` | 중단 후 재개 | 재개 |
| `deskdive record` | 화면 녹화 | 없음 |

세부 옵션은 `deskdive <명령> --help`로 확인한다.

---

## 11. 참고 자료

- [DeskDive 공식 사이트](https://deskdive.dev/)
- [GitHub 저장소](https://github.com/lymvista/DeskDive)
- [릴리스](https://github.com/lymvista/DeskDive/releases)
- [다운로드 검증 안내](https://deskdive.dev/verify-downloads/)
- [보안 정책 SECURITY.md](https://github.com/lymvista/DeskDive/blob/main/SECURITY.md)
- [시작 가이드](https://github.com/lymvista/DeskDive/blob/main/docs/getting-started.md)
- [macOS 가이드](https://github.com/lymvista/DeskDive/blob/main/docs/macos.md)
- [Windows 가이드](https://github.com/lymvista/DeskDive/blob/main/docs/windows.md)
- [CLI 레퍼런스](https://github.com/lymvista/DeskDive/blob/main/docs/cli.md)
- [설정 레퍼런스](https://github.com/lymvista/DeskDive/blob/main/docs/configuration.md)
- [에이전트 연결 규격](https://github.com/lymvista/DeskDive/blob/main/docs/host-protocol.md)
- [문제 해결](https://github.com/lymvista/DeskDive/blob/main/docs/troubleshooting.md)

코드 확인 근거 (v0.6.0-rc2)

- 윈도우 앱 식별: [capture.rs](https://github.com/lymvista/DeskDive/blob/v0.6.0-rc2/crates/deskdive-platform/src/windows/capture.rs), [uia.rs](https://github.com/lymvista/DeskDive/blob/v0.6.0-rc2/crates/deskdive-platform/src/windows/uia.rs)
- 차단 판정: [boundaries.rs](https://github.com/lymvista/DeskDive/blob/v0.6.0-rc2/crates/deskdive-core/src/boundaries.rs)
- 설정 경로: [config.rs](https://github.com/lymvista/DeskDive/blob/v0.6.0-rc2/crates/deskdive-adapters/src/config.rs)
- 기록 저장과 녹화: [runtime.rs](https://github.com/lymvista/DeskDive/blob/v0.6.0-rc2/crates/deskdive/src/runtime.rs)
