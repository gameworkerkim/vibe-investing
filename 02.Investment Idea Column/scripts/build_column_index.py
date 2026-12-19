#!/usr/bin/env python3
"""칼럼 인덱스(Readme.MD)의 자동 생성 블록을 갱신한다.

원본: VibeQuant/pages/columns/catalog.json (vibequant.cc/columns 사이트 카탈로그)
     카탈로그가 오래됐으면 먼저 `node VibeQuant/content/build.mjs` 로 다시 만든다.
대상: 02.Investment Idea Column/Readme.MD 의
     <!-- AUTO:RECENT:START --> ... <!-- AUTO:RECENT:END -->
     <!-- AUTO:CATALOG:START --> ... <!-- AUTO:CATALOG:END -->
     <!-- AUTO:STATS:START --> ... <!-- AUTO:STATS:END -->
     블록만 다시 쓰고, 손으로 쓴 큐레이션(페르소나·티어·요약)은 건드리지 않는다.

링크는 git에 커밋된 실제 경로(바이트 그대로)로 만든다. macOS에서 만든 한글 파일명은
NFD로 저장된 경우가 있어, 카탈로그의 NFC 경로를 그대로 쓰면 GitHub에서 404가 난다.
커밋되지 않은 파일은 링크하지 않는다.

사용: python3 "02.Investment Idea Column/scripts/build_column_index.py" [--check]
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import unicodedata
from collections import defaultdict
from pathlib import Path
from urllib.parse import quote

REPO = Path(__file__).resolve().parents[2]
CATALOG = REPO / "VibeQuant/pages/columns/catalog.json"
INDEX = REPO / "02.Investment Idea Column/Readme.MD"
BLOB = "https://github.com/gameworkerkim/vibe-investing/blob/main/"
ROOTS = {"column": "02.Investment Idea Column/", "media": "03. Media-Column/"}
LANG_ORDER = ["KR", "EN", "JP", "CN"]
LANG_LABEL = {"KR": "KO", "EN": "EN", "JP": "JA", "CN": "ZH"}
RECENT_N = 30
DESC_MAX = 90
# 칼럼이 아닌 보조 문서: 폴더 readme, 변경 이력, 데이터·스크립트 설명, 템플릿, OpenRDHx 장별 원고
NOT_COLUMN = re.compile(
    r"(?i)(^|/)(readme|changelog|checklist|description|descsiption|data_dictionary|figures_guide|result|"
    r"column_|ideanote|fix_history)[^/]*\.md$|/(templates|prompt|docs|data|figures|paper|script|scripts)/|"
    r"OpenRDHx/\d\d_"
)


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


def tracked_paths() -> dict[str, str]:
    out = subprocess.run(
        ["git", "-c", "core.quotepath=off", "ls-files", "-z", "--", *ROOTS.values()],
        cwd=REPO, capture_output=True, check=True,
    ).stdout.decode("utf-8")
    return {nfc(p): p for p in out.split("\0") if p}


def cell(s: str) -> str:
    return re.sub(r"\s+", " ", (s or "")).replace("|", "\\|").strip()


def short(s: str, n: int = DESC_MAX) -> str:
    s = cell(s)
    return s if len(s) <= n else s[: n - 1].rstrip() + "…"


def main() -> int:
    cat = json.loads(CATALOG.read_text(encoding="utf-8"))
    tracked = tracked_paths()
    groups = {g["id"]: g for g in cat["groups"]}

    def repo_path(item) -> str | None:
        root = ROOTS["media"] if item["path"].startswith("media/") else ROOTS["column"]
        return tracked.get(nfc(root + item["relPath"]))

    by_slug = {i["slug"]: i for i in cat["items"]}
    for i in cat["items"]:
        i["_path"] = repo_path(i)

    # 언어 가족(family)마다 대표 1편: KR 원문 우선, 없으면 첫 언어.
    primaries, seen = [], set()
    for i in cat["items"]:
        if i["_path"] is None:
            continue
        langs = i.get("langs") or {i["lang"]: i["slug"]}
        key = tuple(sorted(langs.values()))
        if key in seen:
            continue
        seen.add(key)
        lead_lang = next((l for l in LANG_ORDER if l in langs), i["lang"])
        lead = by_slug.get(langs.get(lead_lang), i)
        if lead.get("_path") is None:
            lead = i
        variants = []
        for l in LANG_ORDER:
            v = by_slug.get(langs.get(l, ""))
            if v and v.get("_path"):
                variants.append((LANG_LABEL[l], v["_path"]))
        primaries.append((lead, variants))

    skipped = sum(1 for i in cat["items"] if i["_path"] is None)

    def link(path: str) -> str:
        return BLOB + quote(path, safe="/")

    def title_link(item) -> str:
        return f"[{cell(item['title'])}]({link(item['_path'])})"

    def badges(variants) -> str:
        if len(variants) <= 1:
            return variants[0][0] if variants else ""
        return " · ".join(f"[{lab}]({link(p)})" for lab, p in variants)

    def d(item) -> str:
        return item.get("datePublished") or ""

    # --- 최근 업데이트 ---
    recent = sorted(primaries, key=lambda x: d(x[0]), reverse=True)[:RECENT_N]
    rec = [
        f"최근 발행된 칼럼 {RECENT_N}편 (최신순, `catalog.json` 기준 자동 생성).",
        "",
        "| 날짜 | 칼럼 | 분류 | 언어 |",
        "| --- | --- | --- | --- |",
    ]
    for item, vs in recent:
        g = groups.get(item["group"], {}).get("title_ko", item["group"])
        rec.append(f"| {d(item)} | {title_link(item)} | {g} | {badges(vs)} |")

    # --- 전체 카탈로그 (분류별 접기) ---
    bucket = defaultdict(list)
    for item, vs in primaries:
        bucket[item["group"]].append((item, vs))
    order = [g["id"] for g in cat["groups"] if not g["id"].startswith("media")] + [
        g["id"] for g in cat["groups"] if g["id"].startswith("media")
    ]
    catl = [
        "분류를 펼치면 해당 분류의 칼럼이 최신순으로 보입니다. "
        "`미디어 ·` 분류는 외부 매체에 기고한 글(`03. Media-Column/`)입니다.",
        "",
    ]
    for gid in order:
        rows = sorted(bucket.get(gid, []), key=lambda x: d(x[0]), reverse=True)
        if not rows:
            continue
        g = groups[gid]
        media = gid.startswith("media")
        catl.append(f"<details>\n<summary><b>{g['title_ko']}</b> ({g['title_en']}) — {len(rows)}편</summary>\n")
        if media:
            catl += ["| 날짜 | 칼럼 | 매체 | 한 줄 요약 |", "| --- | --- | --- | --- |"]
        else:
            catl += ["| 날짜 | 칼럼 | 한 줄 요약 | 언어 |", "| --- | --- | --- | --- |"]
        for item, vs in rows:
            if media:
                catl.append(f"| {d(item)} | {title_link(item)} | {cell(item.get('media'))} | {short(item.get('description'))} |")
            else:
                catl.append(f"| {d(item)} | {title_link(item)} | {short(item.get('description'))} | {badges(vs)} |")
        catl.append("\n</details>\n")

    # 커밋됐지만 카탈로그에 아직 없는 칼럼 (build.mjs를 다시 돌리면 사라진다)
    in_cat = {nfc(i["_path"]) for i in cat["items"] if i["_path"]}
    extras = []
    for key, real in tracked.items():
        if not key.lower().endswith(".md") or key in in_cat or NOT_COLUMN.search(key):
            continue
        h1 = next((l[2:].strip() for l in (REPO / real).read_text(encoding="utf-8", errors="ignore").splitlines()
                   if l.startswith("# ")), Path(real).stem)
        extras.append((h1, real))
    if extras:
        catl.append(f"<details>\n<summary><b>카탈로그 미반영</b> (not yet in site catalog) — {len(extras)}편</summary>\n")
        catl += ["| 칼럼 | 경로 |", "| --- | --- |"]
        for h1, real in sorted(extras, key=lambda x: x[1]):
            catl.append(f"| [{cell(h1)}]({link(real)}) | `{cell(real)}` |")
        catl.append("\n</details>\n")

    n_col = sum(1 for i, _ in primaries if not i["group"].startswith("media"))
    n_med = len(primaries) - n_col
    n_tr = sum(len(vs) - 1 for _, vs in primaries if len(vs) > 1)
    stats = [
        f"> **총 {len(primaries)}편** — 투자 칼럼 {n_col}편 · 외부 매체 기고 {n_med}편 "
        f"(번역본 {n_tr}편 별도) · 최신 발행일 {max(d(i) for i, _ in primaries)}"
    ]

    text = INDEX.read_text(encoding="utf-8")
    for name, body in (("RECENT", rec), ("CATALOG", catl), ("STATS", stats)):
        pat = re.compile(rf"(<!-- AUTO:{name}:START -->\n).*?(<!-- AUTO:{name}:END -->)", re.S)
        if not pat.search(text):
            print(f"marker AUTO:{name} not found in {INDEX}", file=sys.stderr)
            return 1
        text = pat.sub(lambda m: m.group(1) + "\n".join(body) + "\n" + m.group(2), text)

    if "--check" in sys.argv:
        changed = text != INDEX.read_text(encoding="utf-8")
        print("index is stale" if changed else "index is up to date")
        return 1 if changed else 0
    INDEX.write_text(text, encoding="utf-8")
    print(f"wrote {INDEX.relative_to(REPO)}: {len(primaries)} columns "
          f"({n_col} column + {n_med} media, {n_tr} translations), {skipped} untracked skipped")
    return 0


if __name__ == "__main__":
    sys.exit(main())
