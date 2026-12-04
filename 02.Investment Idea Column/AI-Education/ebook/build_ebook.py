#!/usr/bin/env python3
"""Open-weight column ebook: print PDF and EPUB.

Each substantial table is kept on a single page. Header rows are centered.
The author page uses the supplied biography, with the essay's aim under it.
"""

from __future__ import annotations

import html
import re
import shutil
import subprocess
import zipfile
from pathlib import Path

import fitz
import markdown
from bs4 import BeautifulSoup, NavigableString
from lxml import html as lhtml
from PIL import Image

ROOT = Path("/Users/dennis/vibe-investing/02.Investment Idea Column/AI-Education")
SRC = Path(
    "/Users/dennis/.cursor/worktrees/openweight-column/"
    "02.Investment Idea Column/AI-Education/OpenWeight.md"
)
PHOTO = Path(
    "/Users/dennis/.cursor/worktrees/openweight-column/"
    "02.Investment Idea Column/AI-Education/images/open-weight-china-lens.jpg"
)
WORK = ROOT / "ebook"
BUILD = WORK / "build"
IMG = BUILD / "images"
CHROME = "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
BOOK_ID = "urn:uuid:6f3c1a40-9a2e-4d7b-8c11-0e5b7a2d44c8"
TITLE = "중국 렌즈의 역습과 미·중 AI 대전의 평행이론"
RUNNING = "중국 렌즈와 오픈웨이트"
AIM = (
    "중국의 오픈웨이트 전략이 가지고 오는 인공지능 시대의 패러다임 변화에 대해서 "
    "카메라 렌즈 시장을 공략하고 있는 중국 렌즈 시장과 비교하여 "
    "중국의 인공지능 패권 전략을 설명하고자 했다."
)

PRINT_CSS = r"""
* { -webkit-print-color-adjust: exact; print-color-adjust: exact; box-sizing: border-box; }
@page {
  size: A4;
  margin: 16mm 15mm 16mm 15mm;
  @top-right {
    content: "중국 렌즈와 오픈웨이트";
    font-family: "Apple SD Gothic Neo", "Nanum Gothic", sans-serif;
    font-size: 8.5pt;
    color: #8a8178;
  }
  @bottom-center {
    content: counter(page);
    font-family: "Apple SD Gothic Neo", "Nanum Gothic", sans-serif;
    font-size: 10pt;
    color: #3a3a3a;
  }
}
@page :first {
  margin: 0;
  @top-right { content: none; }
  @bottom-center { content: none; }
}
@page wide {
  size: A4 landscape;
  margin: 13mm 12mm 14mm 12mm;
  @top-right {
    content: "중국 렌즈와 오픈웨이트";
    font-family: "Apple SD Gothic Neo", "Nanum Gothic", sans-serif;
    font-size: 8.5pt;
    color: #8a8178;
  }
  @bottom-center {
    content: counter(page);
    font-family: "Apple SD Gothic Neo", "Nanum Gothic", sans-serif;
    font-size: 10pt;
    color: #3a3a3a;
  }
}
html, body {
  margin: 0;
  padding: 0;
  font-family: "Apple SD Gothic Neo", "Nanum Gothic", sans-serif;
  font-size: 10.6pt;
  line-height: 1.72;
  color: #1c1c1c;
  word-break: keep-all;
}
p { margin: 0.42em 0 0.72em; orphans: 3; widows: 3; }
strong { font-weight: 750; }
a { color: #153e75; text-decoration: none; overflow-wrap: anywhere; }
h1.chapter {
  break-before: page;
  page-break-before: always;
  break-after: avoid;
  font-size: 18.5pt;
  line-height: 1.28;
  font-weight: 800;
  letter-spacing: -0.025em;
  margin: 0 0 0.35em;
  padding-bottom: 0.16em;
  border-bottom: 2.6px solid #9a3412;
}
h1.front-title {
  font-size: 20pt;
  line-height: 1.25;
  font-weight: 800;
  margin: 0 0 0.15em;
  padding-bottom: 0.22em;
  border-bottom: 2.4px solid #9a3412;
}
h2 {
  break-after: avoid;
  page-break-after: avoid;
  font-size: 13.6pt;
  line-height: 1.35;
  font-weight: 800;
  margin: 1.2em 0 0.38em;
  letter-spacing: -0.02em;
}
h3 {
  break-after: avoid;
  page-break-after: avoid;
  font-size: 12pt;
  line-height: 1.4;
  font-weight: 750;
  margin: 1.05em 0 0.32em;
}
ul, ol { margin: 0.3em 0 0.75em; padding-left: 1.2em; }
li { margin: 0.16em 0; }
hr { border: 0; border-top: 0.6pt solid #e6e0d8; margin: 0.9em 0; }
.dek {
  font-size: 12pt;
  font-weight: 700;
  line-height: 1.45;
  margin: 0.15em 0 0.35em;
}
.byline { color: #5c564f; font-size: 10pt; margin-top: 0; }
.lead-photo { margin: 0.35em 0 0.85em; }
.lead-photo img { width: 100%; height: auto; max-height: 78mm; object-fit: cover; object-position: 72% 45%; }
.table-sheet {
  break-before: page;
  page-break-before: always;
  break-inside: avoid;
  page-break-inside: avoid;
  break-after: avoid;
}
.table-sheet.land { page: wide; }
.table-sheet h2 { margin-top: 0; }
.table-sheet h3 { margin-top: 0.15em; }
.keep { break-inside: avoid; page-break-inside: avoid; margin: 0.7em 0 0.9em; }
table {
  width: 100%;
  border-collapse: collapse;
  table-layout: fixed;
  margin: 0.15em 0 0;
  font-size: 9pt;
  line-height: 1.42;
}
.table-sheet table { font-size: 9.15pt; }
.table-sheet.dense table { font-size: 8.15pt; line-height: 1.36; }
.table-sheet.land table { font-size: 8.3pt; line-height: 1.38; }
thead { display: table-header-group; }
th {
  background: #1c140f;
  color: #fff;
  font-weight: 700;
  text-align: center;
  vertical-align: middle;
}
th.nowrap { white-space: nowrap; }
td, th {
  border: 0.45pt solid #d9d3cb;
  padding: 4px 6px;
  vertical-align: top;
  word-break: keep-all;
  line-break: strict;
  overflow-wrap: break-word;
}
.table-sheet.dense td, .table-sheet.dense th,
.table-sheet.land td, .table-sheet.land th { padding: 3px 4.5px; }
tbody tr:nth-child(even) td { background: #f7f4ef; }
tr { break-inside: avoid; page-break-inside: avoid; }
td code, th code { word-break: break-all; }
.cover {
  width: 210mm;
  height: 297mm;
  position: relative;
  overflow: hidden;
  background: #140e0b;
  color: #fff;
  break-after: page;
  page-break-after: always;
}
.cover-photo {
  position: absolute;
  inset: 0;
  width: 210mm;
  height: 297mm;
  object-fit: cover;
  object-position: 78% 38%;
}
.cover-shade {
  position: absolute;
  inset: 0;
  background: linear-gradient(180deg, rgba(10,7,5,0.18) 0%, rgba(10,7,5,0.02) 34%, rgba(10,7,5,0.55) 62%, rgba(10,7,5,0.9) 100%);
}
.cover-inner {
  position: absolute;
  left: 16mm;
  right: 16mm;
  bottom: 18mm;
  z-index: 1;
}
.kicker {
  color: #f0d7a4;
  font-size: 10.5pt;
  font-weight: 650;
  letter-spacing: 0.22em;
  margin: 0 0 5mm;
}
.cover-title {
  margin: 0;
  font-size: 32pt;
  font-weight: 800;
  line-height: 1.18;
  letter-spacing: -0.03em;
}
.cover-deck {
  margin: 5mm 0 0;
  font-size: 12pt;
  font-weight: 600;
  line-height: 1.5;
  color: #f4efe8;
}
.cover-by {
  margin: 8mm 0 0;
  color: #f0d7a4;
  font-size: 14pt;
  font-weight: 750;
}
.cover-meta {
  margin: 1.5mm 0 0;
  font-size: 10.5pt;
  color: #e7e0d6;
}
.author-page { break-after: page; page-break-after: always; }
.toc-page { break-after: page; page-break-after: always; }
.author-page h2.who {
  font-size: 14pt;
  margin: 0.85em 0 0.4em;
  border: 0;
  font-weight: 800;
}
.author-page li { margin: 0.28em 0; line-height: 1.55; }
.aim {
  margin-top: 1.35em;
  padding-top: 0.85em;
  border-top: 0.8pt solid #e4ddd4;
  font-size: 11.2pt;
  line-height: 1.75;
}
.toc a.row {
  display: flex;
  align-items: baseline;
  color: #1a1a1a;
  text-decoration: none;
  padding: 1px 0;
}
.toc ol { list-style: none; margin: 0; padding: 0; }
.toc .lv1 { font-weight: 750; font-size: 10.6pt; margin-top: 0.45em; }
.toc .lv2 { font-weight: 650; font-size: 10.2pt; margin-top: 0.28em; }
.toc .lv3 { font-weight: 450; font-size: 9.6pt; color: #333; padding-left: 0.85em; }
.toc .dots {
  flex: 1 1 auto;
  border-bottom: 1px dotted #b5b5b5;
  margin: 0 4px 0.22em;
  min-width: 8px;
}
.toc .pageno {
  flex: 0 0 9mm;
  width: 9mm;
  text-align: right;
  font-variant-numeric: tabular-nums;
}
.refs { font-size: 9pt; line-height: 1.5; }
.refs li { margin: 0.28em 0; overflow-wrap: anywhere; }
"""

EPUB_CSS = r"""
body { font-family: "Nanum Gothic", sans-serif; line-height: 1.75; color: #1c1c1c; margin: 0; }
h1 { font-size: 1.45em; line-height: 1.3; border-bottom: 3px solid #9a3412; padding-bottom: 0.15em; margin: 0 0 0.6em; }
h2 { font-size: 1.2em; margin: 1.3em 0 0.4em; }
h3 { font-size: 1.08em; margin: 1.1em 0 0.3em; }
p { margin: 0.4em 0 0.7em; }
a { color: #153e75; }
img { max-width: 100%; height: auto; }
table { width: 100%; border-collapse: collapse; font-size: 0.92em; margin: 0.8em 0 1em; page-break-inside: avoid; break-inside: avoid; }
th { background: #1c140f; color: #fff; text-align: center; vertical-align: middle; font-weight: 700; }
th.nowrap { white-space: nowrap; }
td, th { border: 1px solid #d9d3cb; padding: 0.35em 0.45em; vertical-align: top; word-break: keep-all; overflow-wrap: break-word; }
tr { page-break-inside: avoid; break-inside: avoid; }
.aim { margin-top: 1.4em; padding-top: 0.8em; border-top: 1px solid #e4ddd4; }
.cover-page { margin: 0; text-align: center; }
.cover-page img { width: 100%; height: auto; }
ul, ol { padding-left: 1.2em; }
"""


def norm(text: str) -> str:
    text = html.unescape(text)
    return re.sub(r"\s+", " ", text).strip()


def prepare_images() -> None:
    if IMG.exists():
        shutil.rmtree(IMG)
    IMG.mkdir(parents=True)
    dest = IMG / "open-weight-china-lens.jpg"
    im = Image.open(PHOTO).convert("RGB")
    im.save(dest, "JPEG", quality=88, optimize=True)


def body_markdown() -> str:
    text = SRC.read_text(encoding="utf-8")
    if text.startswith("---"):
        end = text.find("\n---", 3)
        text = text[end + 4 :]
    text = text.replace("\r\n", "\n").lstrip()
    text = re.sub(
        r"^# .+\n+",
        "",
        text,
        count=1,
    )
    text = re.sub(
        r"^\*\*(.+?)\*\*\n+",
        r'<p class="dek">\1</p>\n\n',
        text,
        count=1,
    )
    text = re.sub(
        r"^글 김호광\(Dennis Kim\).+\n+",
        '<p class="byline">글 김호광(Dennis Kim) · 2026년 12월 · 최종판 (12월 3일 보강)</p>\n\n',
        text,
        count=1,
    )
    text = text.replace(
        "![어두운 나무 테이블 위에 놓인 빈티지 필름 카메라. 닫힌 렌즈 마운트와 오픈웨이트 AI의 평행이론](images/open-weight-china-lens.jpg)",
        '<figure class="lead-photo"><img src="images/open-weight-china-lens.jpg" alt="어두운 나무 테이블 위에 놓인 빈티지 필름 카메라. 닫힌 렌즈 마운트와 오픈웨이트 AI의 평행이론"/></figure>',
    )
    return text


def prev_tag(node):
    cur = node.previous_sibling
    while cur is not None and (isinstance(cur, NavigableString) and not str(cur).strip()):
        cur = cur.previous_sibling
    if cur is not None and not getattr(cur, "name", None):
        return None
    return cur


def plain_len(node) -> int:
    return len(re.sub(r"\s+", "", node.get_text()))


def add_colgroup(soup: BeautifulSoup, table) -> None:
    rows = table.find_all("tr")
    if not rows:
        return
    cols = len(rows[0].find_all(["th", "td"]))
    weights = []
    for c in range(cols):
        short = []
        long_cap = 12
        seen = 0
        short_n = 0
        for tr in rows:
            cells = tr.find_all(["th", "td"])
            if c >= len(cells):
                continue
            n = plain_len(cells[c])
            seen += 1
            if n <= 12:
                short.append(n)
                short_n += 1
            else:
                long_cap = max(long_cap, min(n, 26))
        if seen and short_n / seen >= 0.55:
            weights.append(max(short or [2]) + 7)
        else:
            weights.append(long_cap)
    total = sum(weights) or 1
    pcts = [max(11, round(100 * w / total)) for w in weights]
    pcts[-1] += 100 - sum(pcts)
    if pcts[-1] < 12:
        extra = 12 - pcts[-1]
        pcts[-1] = 12
        pcts[0] = max(11, pcts[0] - extra)
    group = soup.new_tag("colgroup")
    for pct in pcts:
        col = soup.new_tag("col")
        col["style"] = f"width:{pct}%"
        group.append(col)
    table.insert(0, group)
    for th in table.find_all("th"):
        if plain_len(th) <= 12:
            th["class"] = (th.get("class") or []) + ["nowrap"]


def render_body(md: str) -> tuple[str, list[dict]]:
    raw = markdown.markdown(
        md,
        extensions=["tables", "sane_lists", "smarty"],
        output_format="html5",
    )
    # The dek/byline/figure were injected as raw HTML; markdown leaves them.
    soup = BeautifulSoup(raw, "html.parser")
    headings: list[dict] = []
    n = 0
    for tag in soup.find_all(["h1", "h2", "h3"]):
        n += 1
        hid = f"h{n}"
        tag["id"] = hid
        if tag.name == "h1":
            tag["class"] = ["chapter"]
        headings.append(
            {"id": hid, "level": int(tag.name[1]), "title": norm(tag.get_text(" ", strip=True))}
        )
    # The essay title is supplied by the chapter heading we add outside markdown.
    for table in list(soup.find_all("table")):
        add_colgroup(soup, table)
        rows = table.find_all("tr")
        cols = len(rows[0].find_all(["th", "td"])) if rows else 0
        text_len = len(table.get_text(" ", strip=True))
        large = cols >= 4 or len(rows) >= 6 or text_len > 380
        nodes = [table]
        prev = prev_tag(table)
        if prev is not None and prev.name == "p" and len(prev.get_text()) < 160:
            nodes.insert(0, prev)
            prev = prev_tag(prev)
        if prev is not None and prev.name in {"h2", "h3"}:
            nodes.insert(0, prev)
        wrap = soup.new_tag("section" if large else "div")
        classes = ["table-sheet"] if large else ["keep"]
        if large and cols >= 5:
            classes.append("land")
        if large and text_len > 1100:
            classes.append("dense")
        wrap["class"] = classes
        nodes[0].insert_before(wrap)
        for node in nodes:
            wrap.append(node)
    refs = None
    for h2 in soup.find_all("h2"):
        if norm(h2.get_text()) == "참고 자료":
            refs = h2
            break
    if refs is not None:
        box = soup.new_tag("div")
        box["class"] = ["refs"]
        refs.insert_before(box)
        box.append(refs)
        nxt = box.next_sibling
        while nxt is not None:
            follow = nxt.next_sibling
            box.append(nxt)
            nxt = follow
    return str(soup), headings


def cover_html() -> str:
    return """
<section class="cover">
  <img class="cover-photo" src="images/open-weight-china-lens.jpg" alt=""/>
  <div class="cover-shade"></div>
  <div class="cover-inner">
    <p class="kicker">VIBEQUANT · 투자 칼럼</p>
    <h1 class="cover-title">중국 렌즈의 역습과<br/>미·중 AI 대전의 평행이론</h1>
    <p class="cover-deck">닫힌 마운트와 닫힌 API, 그리고 옆문으로 들어온<br/>‘충분히 좋은’ 도전자들</p>
    <p class="cover-by">김호광</p>
    <p class="cover-meta">2026년 12월 · 최종판</p>
  </div>
</section>
"""


def author_html() -> str:
    aim = html.escape(AIM)
    return f"""
<section class="author-page" id="author">
  <h1 class="front-title">저자 소개</h1>
  <h2 class="who">김호광 (Dennis Kim)</h2>
  <ul>
    <li>前 싸이월드 대표 — 한국의 대표 소셜 플랫폼, 3,500만 회원</li>
    <li>게임 보안, 소셜 플랫폼, 블록체인 분야 28년 이상의 개발 경력</li>
    <li>Microsoft Azure MVP 9년 연속 (2015-2023)</li>
    <li>사이버 위협 인텔리전스(CTI) · AI 기반 퀀트 투자 · Web3를 연구하는 독립 연구자</li>
    <li>원본 취약점 연구: 텔레그램 0-click RCE (ZDI-CAN-30207, CVSS 9.8 Critical)</li>
    <li>한국어·영어·일본어·중국어 4개 국어 콘텐츠 발행</li>
    <li>오픈 리서치 플랫폼 VibeQuant 운영: AI 퀀트 · 사이버 위협 인텔리전스 · Web3, 투자 칼럼 380여 편</li>
    <li>공개: vibequant.cc</li>
  </ul>
  <p class="aim">{aim}</p>
</section>
"""


def toc_html(entries: list[dict], pages: dict[str, int] | None) -> str:
    items = []
    for ent in entries:
        label = html.escape(ent["title"])
        num = str(pages[ent["id"]]) if pages and ent["id"] in pages else ""
        items.append(
            f'<li class="lv{ent["level"]}"><a class="row" href="#{ent["id"]}">'
            f'<span class="ttl">{label}</span><span class="dots"></span>'
            f'<span class="pageno">{num}</span></a></li>'
        )
    return (
        '<section class="toc-page" id="toc">'
        '<h1 class="front-title">목차</h1>'
        f'<nav class="toc"><ol>{"".join(items)}</ol></nav>'
        "</section>"
    )


def full_html(body: str, entries: list[dict], pages: dict[str, int] | None) -> str:
    chapter = '<h1 class="chapter" id="essay">중국 렌즈의 역습과 미·중 AI 대전의 평행이론</h1>'
    return f"""<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8"/>
<title>{html.escape(TITLE)}</title>
<style>{PRINT_CSS}</style>
</head>
<body>
{cover_html()}
{author_html()}
{toc_html(entries, pages)}
<article id="body">
{chapter}
{body}
</article>
</body>
</html>
"""


def print_pdf(html_path: Path, pdf_path: Path) -> None:
    profile = BUILD / "_chrome"
    if profile.exists():
        shutil.rmtree(profile, ignore_errors=True)
    profile.mkdir(parents=True)
    if pdf_path.exists():
        pdf_path.unlink()
    subprocess.run(
        [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--no-pdf-header-footer",
            "--no-first-run",
            "--disable-extensions",
            "--allow-file-access-from-files",
            f"--user-data-dir={profile}",
            f"--print-to-pdf={pdf_path}",
            html_path.as_uri(),
        ],
        check=True,
        timeout=180,
    )


def line_matches(line: str, title: str) -> bool:
    line, title = norm(line), norm(title)
    if len(line) < 4 or len(title) < 4:
        return False
    n = min(len(line), len(title), 22)
    if n < 6:
        return line == title
    return line[:n] == title[:n]


def large_lines(page: fitz.Page) -> list[tuple[float, str, float]]:
    out = []
    for block in page.get_text("dict").get("blocks", []):
        if block.get("type") != 0:
            continue
        for line in block.get("lines", []):
            spans = line.get("spans") or []
            if not spans:
                continue
            text = norm("".join(s.get("text", "") for s in spans))
            size = max(s.get("size", 0) for s in spans)
            if text and size >= 11.2:
                out.append((line["bbox"][1], text, size))
    out.sort(key=lambda x: x[0])
    return out


def locate_headings(doc: fitz.Document, headings: list[dict]) -> tuple[dict[str, int], dict[str, float]]:
    pages: dict[str, int] = {}
    ys: dict[str, float] = {}
    cursor = (0, -1.0)
    for ent in headings:
        found = False
        for pi in range(cursor[0], doc.page_count):
            for y, text, _size in large_lines(doc[pi]):
                if pi == cursor[0] and y <= cursor[1] + 0.6:
                    continue
                if line_matches(text, ent["title"]):
                    pages[ent["id"]] = pi + 1
                    ys[ent["id"]] = y
                    cursor = (pi, y)
                    found = True
                    break
            if found:
                break
        if not found:
            print(f"  miss: {ent['title']}")
    return pages, ys


def stamp_pdf(pdf_path: Path, headings: list[dict], pages: dict[str, int]) -> None:
    doc = fitz.open(pdf_path)
    toc = [[1, "표지", 1], [1, "저자 소개", pages.get("author", 2)], [1, "목차", pages.get("toc", 3)]]
    prev = 1
    for ent in headings:
        pg = pages.get(ent["id"])
        if not pg:
            continue
        level = 1 if ent["level"] == 1 else min(ent["level"], prev + 1)
        toc.append([level, ent["title"][:80], pg])
        prev = level
    doc.set_toc(toc)
    doc.set_metadata(
        {
            "title": TITLE,
            "author": "김호광 (Dennis Kim)",
            "subject": AIM,
            "keywords": "오픈웨이트, 중국 렌즈, 빌트록스, 딥시크, 미중 AI",
            "creator": "VibeQuant ebook builder",
        }
    )
    tmp = pdf_path.with_suffix(".tmp.pdf")
    doc.save(tmp, garbage=4, deflate=True)
    doc.close()
    tmp.replace(pdf_path)


def audit(pdf_path: Path) -> list[int]:
    doc = fitz.open(pdf_path)
    print(f"pages {doc.page_count}")
    blanks = []
    for i, page in enumerate(doc):
        text = page.get_text().strip()
        if i > 0 and len(text) < 40:
            blanks.append(i + 1)
            print(f"  thin p{i+1} chars={len(text)}")
    # Header row of a table should share a page with its last body row.
    # Detect a split by a page that ends mid-table: many ruled lines and the
    # next page also opens with ruled lines near the top.
    splits = []
    for i in range(doc.page_count - 1):
        a = doc[i]
        b = doc[i + 1]
        def rules(page: fitz.Page, y0: float, y1: float) -> int:
            n = 0
            for d in page.get_drawings():
                rect = fitz.Rect(d["rect"])
                if y0 <= rect.y0 <= y1 and rect.width > page.rect.width * 0.45 and rect.height < 3:
                    n += 1
            return n
        if rules(a, a.rect.height - 28, a.rect.height - 8) >= 2 and rules(b, 36, 70) >= 2:
            splits.append(i + 1)
    if splits:
        print("possible table split before pages", [s + 1 for s in splits])
    else:
        print("no obvious table split")
    doc.close()
    return blanks


def xhtml_fragment(fragment: str) -> str:
    root = lhtml.fromstring(f'<div xmlns="http://www.w3.org/1999/xhtml">{fragment}</div>')
    return "\n".join(
        lhtml.tostring(child, encoding="unicode", method="xml") for child in root
    )


def epub_page(title: str, body: str) -> str:
    return f"""<?xml version="1.0" encoding="UTF-8"?>
<html xmlns="http://www.w3.org/1999/xhtml" xml:lang="ko" lang="ko">
<head>
  <title>{html.escape(title)}</title>
  <link rel="stylesheet" type="text/css" href="style.css"/>
</head>
<body>
{xhtml_fragment(body)}
</body>
</html>
"""


def build_epub(body: str, entries: list[dict], cover_png: Path) -> None:
    oebps = BUILD / "epub" / "OEBPS"
    if oebps.exists():
        shutil.rmtree(oebps.parent)
    (oebps / "images").mkdir(parents=True)
    meta = BUILD / "epub" / "META-INF"
    meta.mkdir(parents=True)
    (meta / "container.xml").write_text(
        """<?xml version="1.0" encoding="UTF-8"?>
<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container">
  <rootfiles>
    <rootfile full-path="OEBPS/content.opf" media-type="application/oebps-package+xml"/>
  </rootfiles>
</container>
""",
        encoding="utf-8",
    )
    shutil.copy(cover_png, oebps / "images" / "cover.png")
    shutil.copy(IMG / "open-weight-china-lens.jpg", oebps / "images" / "open-weight-china-lens.jpg")
    (oebps / "style.css").write_text(EPUB_CSS, encoding="utf-8")
    (oebps / "cover.xhtml").write_text(
        epub_page(TITLE, '<section class="cover-page"><img src="images/cover.png" alt="표지"/></section>'),
        encoding="utf-8",
    )
    author = author_html().replace('class="front-title"', 'class="front-title"')
    (oebps / "author.xhtml").write_text(epub_page("저자 소개", author), encoding="utf-8")
    toc_items = []
    for ent in entries:
        toc_items.append(f'<li><a href="book.xhtml#{ent["id"]}">{html.escape(ent["title"])}</a></li>')
    (oebps / "nav.xhtml").write_text(
        epub_page("목차", f'<nav><h1>목차</h1><ol>{"".join(toc_items)}</ol></nav>'),
        encoding="utf-8",
    )
    chapter = '<h1 id="essay">중국 렌즈의 역습과 미·중 AI 대전의 평행이론</h1>'
    (oebps / "book.xhtml").write_text(epub_page(TITLE, chapter + body), encoding="utf-8")
    manifest = """
<item id="css" href="style.css" media-type="text/css"/>
<item id="cover-image" href="images/cover.png" media-type="image/png" properties="cover-image"/>
<item id="photo" href="images/open-weight-china-lens.jpg" media-type="image/jpeg"/>
<item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/>
<item id="cover" href="cover.xhtml" media-type="application/xhtml+xml"/>
<item id="author" href="author.xhtml" media-type="application/xhtml+xml"/>
<item id="book" href="book.xhtml" media-type="application/xhtml+xml"/>
"""
    (oebps / "content.opf").write_text(
        f"""<?xml version="1.0" encoding="UTF-8"?>
<package xmlns="http://www.idpf.org/2007/opf" unique-identifier="bookid" version="3.0" xml:lang="ko">
  <metadata xmlns:dc="http://purl.org/dc/elements/1.1/">
    <dc:identifier id="bookid">{BOOK_ID}</dc:identifier>
    <dc:title>{html.escape(TITLE)}</dc:title>
    <dc:creator>김호광</dc:creator>
    <dc:language>ko</dc:language>
    <dc:date>2026-12-03</dc:date>
    <dc:description>{html.escape(AIM)}</dc:description>
    <meta name="cover" content="cover-image"/>
  </metadata>
  <manifest>{manifest}</manifest>
  <spine>
    <itemref idref="cover"/>
    <itemref idref="author"/>
    <itemref idref="book"/>
  </spine>
</package>
""",
        encoding="utf-8",
    )
    epub_path = WORK / "중국-렌즈와-오픈웨이트.epub"
    if epub_path.exists():
        epub_path.unlink()
    root = BUILD / "epub"
    with zipfile.ZipFile(epub_path, "w") as zf:
        zf.writestr("mimetype", "application/epub+zip", compress_type=zipfile.ZIP_STORED)
        for path in sorted(root.rglob("*")):
            if path.is_file():
                zf.write(path, path.relative_to(root).as_posix(), compress_type=zipfile.ZIP_DEFLATED)
    print("epub", epub_path, epub_path.stat().st_size)


def export_cover(pdf_path: Path) -> Path:
    doc = fitz.open(pdf_path)
    pix = doc[0].get_pixmap(matrix=fitz.Matrix(2, 2), alpha=False)
    dest = WORK / "cover.png"
    pix.save(str(dest))
    doc.close()
    return dest


def main() -> None:
    WORK.mkdir(exist_ok=True)
    prepare_images()
    body, headings = render_body(body_markdown())
    entries = [{"id": "author", "level": 1, "title": "저자 소개"}] + [
        {"id": "essay", "level": 1, "title": TITLE}
    ] + headings
    scan = [{"id": "author", "level": 1, "title": "저자 소개"}, {"id": "toc", "level": 1, "title": "목차"}] + [
        {"id": "essay", "level": 1, "title": TITLE}
    ] + headings
    html_path = BUILD / "book.html"
    pdf_path = WORK / "중국-렌즈와-오픈웨이트.pdf"
    pages: dict[str, int] = {}
    for attempt in range(1, 4):
        html_path.write_text(full_html(body, entries, pages or None), encoding="utf-8")
        print(f"pass {attempt}")
        print_pdf(html_path, pdf_path)
        doc = fitz.open(pdf_path)
        found, _ys = locate_headings(doc, scan)
        doc.close()
        print(f"located {len(found)}/{len(scan)}")
        if found == pages and pages:
            break
        pages = found
    stamp_pdf(pdf_path, headings, pages)
    audit(pdf_path)
    cover = export_cover(pdf_path)
    build_epub(body, entries, cover)
    print("pdf", pdf_path, pdf_path.stat().st_size)


if __name__ == "__main__":
    main()
