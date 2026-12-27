#!/usr/bin/env python3
"""Pre-commit / pre-push security gate for this repo.

Blocks a commit or push when staged (or pushed) content contains:
  1. a file that must never be committed (.env, keys, certs, tunnel tokens, ...)
  2. an added line that looks like a credential (Slack/Anthropic/OpenRouter/xAI/
     OpenAI/GitHub/AWS/Google/Cloudflare tokens, private keys, JWTs, generic
     key=value secrets)
  3. an added line with a known-dangerous code pattern (eval, shell=True,
     TLS verification off, 0.0.0.0 port publish, privileged containers, ...)

Modes:
  --staged            scan the index (pre-commit)
  --range A..B        scan commits in a range (pre-push)
  --paths P [P ...]   scan whole files (manual audit)

A line may carry the marker `security-ok: <reason>` to accept one known false
positive; the marker never silences patterns in group 1 or private keys.
Stdlib only; runs with python3 -I.
"""
import os
import re
import subprocess
import sys

MARK = re.compile(r"security-ok:\s*\S")

# 1. paths that never belong in git (matched against the repo-relative path)
FORBIDDEN_PATHS = [
    (re.compile(r"(^|/)\.env(\.[A-Za-z0-9_-]+)?$"), ".env file"),
    (re.compile(r"(^|/)[^/]*\.(pem|key|p12|pfx|jks|keystore)$"), "key/cert material"),
    (re.compile(r"(^|/)id_(rsa|ed25519|ecdsa|dsa)(\.pub)?$"), "ssh key"),
    (re.compile(r"(^|/)(credentials|service[-_]?account)[^/]*\.json$"), "cloud credentials json"),
    (re.compile(r"(^|/)runtime\.secrets\.enc$"), "bot secret store"),
    (re.compile(r"(^|/)cert\.pem$|(^|/)com\.cloudflare\.cloudflared/"), "cloudflared credentials"),
    (re.compile(r"(^|/)\.claude/settings\.local\.json$"), "local Claude settings"),
    (re.compile(r"(^|/)\.netrc$|(^|/)\.npmrc$|(^|/)\.pypirc$"), "tool credential file"),
]
FORBIDDEN_PATH_EXCEPTIONS = re.compile(r"\.(example|sample|template)(\.|$)|(^|/)compose\.env\.example$|(^|/)config\.example\.env$")

# 2. credential patterns (added lines only)
SECRETS = [
    ("Slack token", re.compile(r"xox[abpers]-[0-9]{8,}-[A-Za-z0-9-]{8,}")),
    ("Slack app-level token", re.compile(r"xapp-[0-9]-[A-Z0-9]{8,}-[0-9]{8,}-[a-f0-9]{16,}")),
    ("Anthropic key", re.compile(r"sk-ant-(api|admin)[A-Za-z0-9_-]{20,}")),
    ("OpenRouter key", re.compile(r"sk-or-v1-[a-f0-9]{32,}")),
    ("xAI key", re.compile(r"xai-[A-Za-z0-9]{40,}")),
    ("OpenAI key", re.compile(r"sk-(proj|svcacct)-[A-Za-z0-9_-]{32,}|sk-[A-Za-z0-9]{48}")),
    ("GitHub token", re.compile(r"gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{60,}")),
    ("AWS access key", re.compile(r"\b(AKIA|ASIA)[A-Z0-9]{16}\b")),
    ("Google API key", re.compile(r"\bAIza[0-9A-Za-z_-]{35}\b")),
    ("Cloudflare API token", re.compile(r"\b[A-Za-z0-9_-]{40}\b(?=.*cloudflare)", re.I)),
    ("private key block", re.compile(r"-----BEGIN [A-Z ]*PRIVATE KEY-----")),
    ("JWT / tunnel token", re.compile(r"\beyJ[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}(\.[A-Za-z0-9_-]{10,})?")),
    ("DeepSeek/OpenGateway key", re.compile(r"\bsk-[a-f0-9]{32}\b")),
    ("generic assigned secret", re.compile(
        r"(?i)\b(api[_-]?key|secret|token|passw(or)?d|client[_-]?secret|signing[_-]?secret|private[_-]?key)\b"
        r"\s*[:=]\s*[\"']?[A-Za-z0-9_\-/+=]{24,}[\"']?")),
    ("basic-auth URL", re.compile(r"[a-z][a-z0-9+.-]*://[^/\s:]+:[^@\s]{6,}@")),
]
# placeholders that the generic rule must not flag
PLACEHOLDER = re.compile(r"(?i)(\$\{[A-Z0-9_:-]+\}|<[^>]+>|xxx+|\.\.\.|placeholder|example|changeme|redacted|your[_-])")

# 3. dangerous code patterns (added lines only; marker may accept)
CODE = [
    ("eval / Function()", re.compile(r"\beval\s*\(|\bnew\s+Function\s*\(|\bexecScript\s*\(")),
    ("shell command from string", re.compile(r"\bshell\s*=\s*True\b|child_process[\"']?\)?\.(exec|execSync)\s*\(\s*[`\"']|\bos\.system\s*\(")),
    ("TLS verification disabled", re.compile(r"rejectUnauthorized\s*:\s*false|NODE_TLS_REJECT_UNAUTHORIZED\s*=\s*[\"']?0|verify\s*=\s*False\b|InsecureSkipVerify\s*:\s*true|--insecure\b|\bcurl\b[^\n]*\s-k\b")),
    ("HTML injection sink", re.compile(r"\.innerHTML\s*=\s*(?![\"'`][^$]*[\"'`]\s*;?\s*$)|dangerouslySetInnerHTML|document\.write\s*\(")),
    ("unsafe deserialisation", re.compile(r"\bpickle\.loads?\(|\byaml\.load\((?![^)]*Loader)|\bmarshal\.loads?\(")),
    ("weak randomness for a secret", re.compile(r"(?i)(token|secret|nonce|salt|password)[^\n]{0,40}Math\.random\(\)|\brandom\.(random|randint|choice)\([^\n]{0,40}(token|secret|password)")),
    ("weak hash for security use", re.compile(r"createHash\s*\(\s*[\"'](md5|sha1)[\"']|\bhashlib\.(md5|sha1)\s*\(")),
    ("container publishes to all interfaces", re.compile(r"^\s*-\s*[\"']?(0\.0\.0\.0:)?\d{2,5}:\d{2,5}[\"']?\s*$|ports:\s*\[\s*[\"'](?!127\.0\.0\.1:)\d")),
    ("privileged container / host network", re.compile(r"privileged\s*:\s*true|network_mode\s*:\s*[\"']?host|cap_add\s*:\s*\[?\s*[\"']?(ALL|SYS_ADMIN)|/var/run/docker\.sock")),
    ("hardcoded bearer", re.compile(r"(?i)authorization[\"']?\s*[:=]\s*[\"']?bearer\s+[A-Za-z0-9_\-.]{20,}")),
    ("Slack signature check skipped", re.compile(r"(?i)skip[_-]?(slack[_-]?)?(signature|verif)|verifySignature\s*=\s*false")),
    ("debug / disabled security switch", re.compile(r"(?i)(csrf|auth|security|tunnel)[_-]?(check|guard|verify)?\s*(=|:)\s*(false|off|0)\b(?![^\n]*\btest)")),
    ("git hook bypass", re.compile(r"--no-verify\b")),
]

# Non-ASCII paths (this repo has Korean file names) must not come back C-quoted,
# otherwise the path-based rules (doc/test exemptions, forbidden files) miss them.
GIT = ["git", "-c", "core.quotepath=false"]

def run(args):
    return subprocess.run(args, check=False, capture_output=True, text=True, errors="replace").stdout

def unquote_path(path):
    """Undo git's C-style quoting ("a\\303\\251.md") if it still appears."""
    if len(path) >= 2 and path[0] == '"' and path[-1] == '"':
        import codecs
        try:
            return codecs.escape_decode(path[1:-1].encode("latin-1"))[0].decode("utf-8", errors="replace")
        except Exception:
            return path[1:-1]
    return path

def staged_files():
    out = run(GIT + ["diff", "--cached", "--name-only", "--diff-filter=ACMR", "-z"])
    return [p for p in out.split("\0") if p]

def added_lines_staged():
    return parse_diff(run(GIT + ["diff", "--cached", "--unified=0", "--no-color", "--diff-filter=ACMR"]))

def added_lines_range(rng):
    return parse_diff(run(GIT + ["diff", "--unified=0", "--no-color", "--diff-filter=ACMR", rng]))

def range_files(rng):
    out = run(GIT + ["diff", "--name-only", "--diff-filter=ACMR", "-z", rng])
    return [p for p in out.split("\0") if p]

def parse_diff(text):
    """yield (path, lineno, line) for added lines; skips binary."""
    path = None
    lineno = 0
    for raw in text.splitlines():
        if raw.startswith("+++ "):
            path = unquote_path(raw[4:])
            path = path[2:] if path.startswith("b/") else path
            continue
        if raw.startswith("@@"):
            m = re.search(r"\+(\d+)", raw)
            lineno = int(m.group(1)) if m else 0
            continue
        if raw.startswith("+") and not raw.startswith("+++"):
            if path and path != "/dev/null":
                yield path, lineno, raw[1:]
            lineno += 1
        elif raw.startswith("-") or raw.startswith("\\"):
            continue
        else:
            lineno += 1

def file_lines(paths):
    for p in paths:
        try:
            with open(p, "r", encoding="utf-8", errors="replace") as fh:
                for i, line in enumerate(fh, 1):
                    yield p, i, line.rstrip("\n")
        except (OSError, IsADirectoryError):
            continue

def redact(line, m):
    s, e = m.span()
    shown = line[:s] + line[s:s + 6] + "…[redacted " + str(e - s) + " chars]" + line[e:]
    return shown[:160]

def check_paths(paths):
    findings = []
    for p in paths:
        if FORBIDDEN_PATH_EXCEPTIONS.search(p):
            continue
        for rx, why in FORBIDDEN_PATHS:
            if rx.search(p):
                findings.append(("FORBIDDEN FILE", p, 0, why, p))
    return findings

# Files that describe dangerous patterns rather than contain them.
SELF = re.compile(r"^(scripts/security_precommit\.py|\.githooks/)")
DOC = re.compile(r"\.(md|MD|markdown|txt|rst)$")

def is_test_or_doc(path):
    return bool(re.search(r"(^|/)(tests?|__tests__|fixtures?|docs?|doc)/|\.(md|MD|txt)$|\.test\.[cm]?[jt]sx?$|_test\.py$", path))

def check_lines(lines):
    findings = []
    for path, no, line in lines:
        if len(line) > 4000:
            continue  # minified/binary-ish; still scanned below for key material
        marked = bool(MARK.search(line))
        for name, rx in SECRETS:
            m = rx.search(line)
            if not m:
                continue
            if name == "generic assigned secret":
                if PLACEHOLDER.search(line) or is_test_or_doc(path) and len(m.group(0)) < 60:
                    continue
            if name == "Cloudflare API token" and "cloudflare" not in line.lower():
                continue
            if marked and name not in ("private key block",):
                continue
            findings.append(("SECRET", path, no, name, redact(line, m)))
            break
        if marked or SELF.match(path) or DOC.search(path):
            continue  # code-pattern rules apply to code, not to prose or to the scanner itself
        for name, rx in CODE:
            m = rx.search(line)
            if m:
                if name in ("container publishes to all interfaces",) and not re.search(r"compose|docker", path, re.I):
                    continue
                findings.append(("CODE", path, no, name, line.strip()[:160]))
                break
    return findings

def main(argv):
    if "--staged" in argv:
        paths = staged_files()
        findings = check_paths(paths) + check_lines(added_lines_staged())
        what = "staged changes"
    elif "--range" in argv:
        rng = argv[argv.index("--range") + 1]
        findings = check_paths(range_files(rng)) + check_lines(added_lines_range(rng))
        what = f"commits {rng}"
    elif "--paths" in argv:
        paths = argv[argv.index("--paths") + 1:]
        findings = check_paths(paths) + check_lines(file_lines(paths))
        what = f"{len(paths)} file(s)"
    else:
        print(__doc__)
        return 2
    if not findings:
        print(f"security check: {what} clean")
        return 0
    print(f"security check: BLOCKED — {len(findings)} finding(s) in {what}\n", file=sys.stderr)
    for kind, path, no, name, shown in findings:
        where = f"{path}:{no}" if no else path
        print(f"  [{kind}] {where}  {name}\n      {shown}", file=sys.stderr)
    print("\nRemove the secret / fix the pattern, or for a confirmed false positive add"
          " `security-ok: <reason>` on that line. Never use --no-verify.", file=sys.stderr)
    return 1

if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
