#!/usr/bin/env python3 -I
"""Alice dev runner (P2, doc/07): host-side worker that pulls `!dev` jobs from
the Router bot's loopback API and runs a coding agent for each.

Trust model
- The runner initiates every connection (bot -> runner inbound: none).
- It talks only to 127.0.0.1:<port>; anything else in the URL is refused.
- It authenticates with the runner token, a 0600 file the operator copies once
  from the bot's data volume. The token is never logged or printed.
- P2 ships the `echo` agent only: it clones nothing and changes nothing; it
  reports the instruction back so the queue, the Slack round trip and the
  caps can be rehearsed end to end. Real agents arrive in P3 and are only
  enabled when both DEV_AGENTS (bot) and --agents (runner) list them.
- Deletions never happen here (decision 3): nothing in this file removes a
  file or a branch, and later agents move deletions to the _trash folder.

Standard library only; Python 3.9+.
"""
from __future__ import annotations

import argparse
import datetime as dt
import json
import os
import signal
import socket
import stat
import sys
import time
import urllib.error
import urllib.request

RUNNER_VERSION = "p2-echo-1"
MAX_RESPONSE_BYTES = 256 * 1024
TIMEOUT_S = 15


def log(message: str, **fields: object) -> None:
    payload = {"ts": dt.datetime.now(dt.timezone.utc).isoformat(timespec="seconds"), "message": message}
    payload.update({k: v for k, v in fields.items() if v is not None})
    print(json.dumps(payload, ensure_ascii=False), flush=True)


def read_token(path: str) -> str:
    st = os.stat(path)
    if stat.S_IMODE(st.st_mode) & 0o077:
        raise SystemExit(f"runner token file {path} must be 0600 (is {oct(stat.S_IMODE(st.st_mode))})")
    with open(path, "r", encoding="utf-8") as handle:
        token = handle.read().strip()
    if len(token) != 64 or any(c not in "0123456789abcdef" for c in token):
        raise SystemExit("runner token file does not look like the bot's runner.token")
    return token


class BotApi:
    def __init__(self, base: str, token: str, runner_id: str) -> None:
        if not base.startswith("http://127.0.0.1:"):
            raise SystemExit("--bot must be http://127.0.0.1:<port> (loopback only)")
        self.base = base.rstrip("/")
        self.token = token
        self.runner_id = runner_id

    def call(self, method: str, path: str, body: dict | None = None) -> tuple[int, dict]:
        data = json.dumps(body).encode("utf-8") if body is not None else None
        req = urllib.request.Request(self.base + path, data=data, method=method)
        req.add_header("x-alice-runner-token", self.token)
        req.add_header("x-alice-runner-id", self.runner_id)
        req.add_header("content-type", "application/json")
        req.add_header("user-agent", f"alice-runner/{RUNNER_VERSION}")
        try:
            with urllib.request.urlopen(req, timeout=TIMEOUT_S) as res:  # noqa: S310 (loopback only, checked above)
                raw = res.read(MAX_RESPONSE_BYTES + 1)
                if len(raw) > MAX_RESPONSE_BYTES:
                    raise RuntimeError("response too large")
                return res.status, json.loads(raw or b"{}")
        except urllib.error.HTTPError as error:
            raw = error.read(MAX_RESPONSE_BYTES)
            try:
                payload = json.loads(raw or b"{}")
            except json.JSONDecodeError:
                payload = {"error": "non_json"}
            return error.code, payload


# ---- agents ---------------------------------------------------------------

def agent_echo(job: dict, args: argparse.Namespace) -> dict:
    """No clone, no files, no model: proves the pipeline. Fails on purpose when
    the instruction starts with "fail" so the failure path can be rehearsed."""
    instruction = job.get("instruction", "")
    ok = not instruction.lower().startswith("fail")
    summary = (
        f"[echo] {job['repoAlias']} ({job['repoUrl']}) 에 대한 지시를 받았습니다:\n"
        f"> {instruction[:500]}\n"
        f"러너 {args.runner_id} / {RUNNER_VERSION}. 실제 코딩 에이전트는 P3에서 연결됩니다; 파일·저장소는 변경하지 않았습니다."
    )
    if not ok:
        summary = f"[echo] 요청대로 실패 경로를 재현했습니다: {instruction[:200]}"
    return {
        "ok": ok,
        "summary": summary,
        "branch": None,
        "changedFiles": [],
        "testsOk": None,
        "logTail": f"echo agent; job {job['id']}; instruction chars {len(instruction)}",
    }


AGENTS = {"echo": agent_echo}


# ---- loop -----------------------------------------------------------------

class Stop(Exception):
    pass


def main() -> int:
    parser = argparse.ArgumentParser(description="Alice dev runner (P2 echo)")
    parser.add_argument("--bot", default="http://127.0.0.1:8814", help="Router bot local listener (loopback only)")
    parser.add_argument("--token-file", default=os.path.expanduser("~/.alice-runner/runner.token"))
    parser.add_argument("--runner-id", default=f"{socket.gethostname().split('.')[0][:40]}-1")
    parser.add_argument("--agents", default="echo", help="comma list of agents this runner may run (P2: echo)")
    parser.add_argument("--poll", type=float, default=5.0, help="seconds between empty polls")
    parser.add_argument("--once", action="store_true", help="claim at most one job, then exit (for drills)")
    parser.add_argument("--max-jobs", type=int, default=0, help="exit after N jobs (0 = run until signalled)")
    args = parser.parse_args()

    allowed = {a.strip() for a in args.agents.split(",") if a.strip()}
    unknown = allowed - set(AGENTS)
    if unknown:
        raise SystemExit(f"unknown agents for this runner version: {sorted(unknown)} (available: {sorted(AGENTS)})")

    token = read_token(args.token_file)
    api = BotApi(args.bot, token, args.runner_id)

    status, info = api.call("GET", "/api/dev/status")
    if status != 200:
        raise SystemExit(f"bot refused runner: HTTP {status} {info.get('error')}")
    log("runner_start", runner=args.runner_id, version=RUNNER_VERSION, agents=sorted(allowed), limits=info.get("limits"), repos=sorted((info.get("repos") or {}).keys()))

    stopping = {"flag": False}

    def on_signal(signum, _frame):  # type: ignore[no-untyped-def]
        stopping["flag"] = True
        log("runner_signal", signal=signum)

    signal.signal(signal.SIGINT, on_signal)
    signal.signal(signal.SIGTERM, on_signal)

    handled = 0
    while not stopping["flag"]:
        status, payload = api.call("POST", "/api/dev/claim", {})
        if status != 200:
            log("claim_error", status=status, error=payload.get("error"))
            time.sleep(min(60, args.poll * 4))
            continue
        job = payload.get("job")
        if not job:
            if args.once:
                log("runner_idle_exit")
                return 0
            time.sleep(args.poll)
            continue

        agent = job.get("agent")
        log("job_claimed", job=job["id"], agent=agent, repo=job.get("repoAlias"))
        started = time.monotonic()
        if agent not in allowed:
            result = {"ok": False, "summary": f"이 러너는 에이전트 {agent} 을(를) 실행하도록 설정되지 않았습니다 (--agents {args.agents}).", "branch": None, "changedFiles": [], "testsOk": None, "logTail": ""}
        else:
            try:
                result = AGENTS[agent](job, args)
            except Exception as error:  # noqa: BLE001 — report, never crash the loop
                result = {"ok": False, "summary": f"러너 내부 오류: {type(error).__name__}", "branch": None, "changedFiles": [], "testsOk": None, "logTail": str(error)[-2000:]}

        status, reply = api.call("POST", f"/api/dev/jobs/{job['id']}/result", result)
        log("job_reported", job=job["id"], ok=result["ok"], http=status, error=reply.get("error"), seconds=round(time.monotonic() - started, 2))
        handled += 1
        if args.once or (args.max_jobs and handled >= args.max_jobs):
            return 0
    log("runner_stop", handled=handled)
    return 0


if __name__ == "__main__":
    sys.exit(main())
