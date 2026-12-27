# Git hooks (security gate)

`pre-commit` and `pre-push` run `scripts/security_precommit.py` (Python 3 stdlib, no install).
It blocks: forbidden files (.env, keys, certs, tunnel/cloudflared credentials, secret stores),
credential-looking lines (Slack/Anthropic/OpenRouter/xAI/OpenAI/GitHub/AWS/Google tokens,
private keys, JWTs, generic `key = "…"`), and dangerous code patterns (eval, shell=True,
TLS verification off, ports published to 0.0.0.0, privileged containers, hardcoded bearer,
`--no-verify`).

Enable once per clone:

    git config core.hooksPath .githooks

Manual audit of files: `python3 -I scripts/security_precommit.py --paths <files>`.
A confirmed false positive is accepted with `security-ok: <reason>` on that line.
The hook is never bypassed with `--no-verify`.
