#!/usr/bin/env python3
"""Compare bot/.env with compose.env.example before (re)starting the containers.

Read-only and offline. Prints key names, and values only for limits and
switches, never for anything else. Exit code 1 if something must be fixed.
"""
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent
BOTS = ("CLAUDE", "GROK", "GATEWAY", "ROUTER")
EXPECTED = {
    "DAILY_BUDGET_USD": "100",
    "DAILY_TOKEN_LIMIT": "20000000",
    "DAILY_CALL_LIMIT": "500",
    "MAX_OUTPUT_TOKENS": "unlimited",
}
SECRET = re.compile(r"xox[a-z]-|xapp-|sk-[A-Za-z0-9]|xai-[A-Za-z0-9]")


def load(path):
    values = {}
    for line in path.read_text(encoding="utf-8").splitlines():
        line = line.strip()
        if line and not line.startswith("#") and "=" in line:
            key, value = line.split("=", 1)
            values[key.strip()] = value.strip().strip("\"'")
    return values


def check(env, example):
    problems, notes = [], []
    for key, value in env.items():
        if SECRET.search(value):
            problems.append(f"{key}: 토큰이나 키로 보이는 값이 있음. 지우고 대시보드에만 저장")
    for bot in BOTS:
        for suffix, want in EXPECTED.items():
            key = f"{bot}_{suffix}"
            got = env.get(key, "")
            if got != want:
                problems.append(f"{key}: {got or '없음'} -> {want}")
    for key in ("MAX_INPUT_CHARS", "MAX_SLACK_CHARS", "PROVIDER_TIMEOUT_MS"):
        if env.get(key, "") != example[key]:
            problems.append(f"{key}: {env.get(key) or '없음'} -> {example[key]}")
    for key in ("SLACK_TEAM_ID", "ALLOWED_CHANNEL_IDS", "ALLOWED_USER_IDS", "ADMIN_USER_IDS", "ALICE_SLACK_APP_ID", "ALICE_BOT_USER_ID"):
        if not env.get(key) or "FILL_ME" in env[key]:
            problems.append(f"{key}: 비어 있음")
    channels = [c.strip() for c in env.get("ALLOWED_CHANNEL_IDS", "").split(",") if c.strip()]
    alert = env.get("ALICE_ALERT_CHANNEL_ID", "")
    if alert and alert not in channels:
        problems.append("ALICE_ALERT_CHANNEL_ID: ALLOWED_CHANNEL_IDS에 없는 채널. 비워 두면 봇 채널을 씀")
    elif not alert and len(channels) > 1:
        notes.append("허용 채널이 여러 개라 알람은 ALLOWED_CHANNEL_IDS의 첫 채널로 감")
    supervisors = [s.strip() for s in (env.get("ALICE_SUPERVISORS") or "claude,grok,router").split(",")]
    if any(s not in ("claude", "grok", "gateway", "router") for s in supervisors):
        problems.append("ALICE_SUPERVISORS: claude, grok, gateway, router만 쓸 수 있음")
    live = [env.get(k, "") == v for k, v in (("ALICE_ORCH_MOCK", "false"), ("ALICE_ALLOW_LIVE_SOCKET", "true"), ("ALICE_SLACK_POST", "true"))]
    notes.append("Alice: " + ("실연결 설정" if all(live) else "모의 설정" if not any(live) else "일부만 실연결 (doc/05 §2의 6번 확인)"))
    return problems, notes


def main():
    path = Path(sys.argv[1]) if len(sys.argv) > 1 else HERE / ".env"
    if not path.exists():
        print(f"{path} 없음")
        return 1
    problems, notes = check(load(path), load(HERE / "compose.env.example"))
    for text in problems:
        print("고칠 것 ", text)
    for text in notes:
        print("참고    ", text)
    print("이상 없음" if not problems else f"{len(problems)}건을 고친 뒤 다시 실행하세요")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
