# Alice dev runner (P2)

Slack `!dev` 작업을 iMac에서 실행하는 호스트 프로세스입니다 (설계: `../doc/07`). 봇 컨테이너는 작업을 저장·보고만 하고, 이 러너가 Router 봇의 루프백 API(`127.0.0.1:8814`)에서 작업을 **당겨가** 실행합니다. 인바운드 연결은 없습니다.

P2 범위: `echo` 에이전트만. 저장소를 clone하지 않고 파일도 바꾸지 않으며, 지시를 그대로 돌려보내 큐·명령·Slack 왕복·상한을 검증합니다. 실제 코딩 CLI(Claude Code·opencode·Codex)는 P3에서 연결합니다.

## 준비 (1회, 사용자 승인 후)

1. 러너 토큰 복사. 봇이 데이터 볼륨에 `runner.token`(0600)을 만들어 둡니다. 값은 화면에 출력하지 말고 파일로만 옮깁니다.
   ```bash
   mkdir -p ~/.alice-runner && chmod 700 ~/.alice-runner
   docker compose -f "<bot 폴더>/compose.yaml" cp alice-openrouter:/data/runner.token ~/.alice-runner/runner.token
   chmod 600 ~/.alice-runner/runner.token
   ```
2. Router 봇 `.env`에 `DEV_QUEUE=true`, `DEV_REPOS=…`, `DEV_AGENTS=echo` 가 있어야 합니다 (`compose.env.example` 참조).

## 실행

```bash
/usr/bin/python3 -I runner/alice-runner.py --once        # 작업 하나만 처리하고 종료 (드릴)
/usr/bin/python3 -I runner/alice-runner.py               # 상주 (Ctrl-C / SIGTERM 으로 종료)
```

옵션: `--bot http://127.0.0.1:8814` (루프백만 허용), `--token-file`, `--runner-id`, `--agents echo`, `--poll 5`, `--max-jobs N`.

상주 실행(launchd)은 영구 설정이라 사용자 승인 후 별도 단계에서 추가합니다. 러너 로그는 JSON 한 줄씩 stdout 으로 나가며 토큰·지시 본문은 기록하지 않습니다.

## 보안 메모

- 토큰 파일은 0600 이어야 하며 아니면 기동을 거부합니다.
- `--bot` 이 `http://127.0.0.1:` 로 시작하지 않으면 기동을 거부합니다.
- 응답 본문 256KB 상한, 요청 15초 마감.
- 삭제 동작 없음(결정 3). P3 이후 에이전트의 삭제는 `_trash` 폴더 이동으로 대체됩니다.
