import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { build, outdated, partnerStrings } from '../scripts/lab-docs/build.ts';
import { LANGS, UI, type Lang } from '../scripts/lab-docs/labels.ts';
import { DOC_PAGES, DOC_ROUTES, docPath } from '../src/lab_docs_routes.ts';
import worker from '../src/worker.ts';
import type { ExecutionCtx, WorkerEnv } from '../src/worker_types.ts';

const root = new URL('../', import.meta.url), read = (p: string) => readFileSync(new URL(p, root), 'utf8');
const SPEC = 'Doc/llm-lab-integration/', ORIGIN = 'https://ainews.example';
const env = {
  ASSETS: { async fetch(r: Request) { try { return new Response(readFileSync(new URL('public' + new URL(r.url).pathname, root))); } catch { return new Response('nf', { status: 404 }); } } },
} as unknown as WorkerEnv;
const call = (path: string, method = 'GET') => worker.fetch(new Request(ORIGIN + path, { method, redirect: 'manual' }), env, { waitUntil() {} } as unknown as ExecutionCtx);
const codes = (s: string) => [...s.matchAll(/`([^`]+)`/g)].map(m => m[1]).sort();
const partnerText = () => partnerStrings(read('public/partners.js'));

test('연동 문서: 커밋된 페이지가 명세와 원고로 만든 결과와 같다', () => {
  assert.deepEqual(outdated(build()), [], 'npm run docs:build를 다시 실행해야 한다');
  for (const f of ['openapi.json', 'mcp-definitions.json']) assert.equal(read(`public/lab-docs/${f}`), read(SPEC + f));
});

test('연동 문서: 원고의 코드 표기는 모두 명세에 있고, 번역이 코드 표기를 바꾸지 않는다', () => {
  const spec = ['README.md', 'MCP.md', 'WEBHOOKS.md', 'openapi.json', 'mcp-definitions.json'].map(f => read(SPEC + f)).join('\n');
  const paths = Object.keys(JSON.parse(read(SPEC + 'openapi.json')).paths);
  for (const p of DOC_PAGES) for (const c of codes(read(`scripts/lab-docs/content/ko/${p}.md`))) {
    const [, method, path] = /^(GET|POST|PATCH|DELETE) (\/[^?]*)/.exec(c) ?? [];
    assert.ok(method ? paths.includes(path) : spec.includes(c), `${p}: 명세에 없는 표기 ${c}`);
  }
  for (const [en, t] of Object.entries(JSON.parse(read('scripts/lab-docs/strings.json')) as Record<string, Record<'ko' | 'zh', string>>)) {
    for (const l of ['ko', 'zh'] as const) { assert.ok(t[l]?.trim(), `${l}: ${en}`); assert.deepEqual(codes(t[l]), codes(en), `${l}: ${en}`); }
  }
});

test('연동 문서: 명세의 요금표가 파트너 페이지와 같다', () => {
  const en = partnerText().en, readme = read(SPEC + 'README.md'), num = (s: string) => Number(s.replace(/[^\d.]/g, '')) * (/M$/.test(s) ? 1e6 : /K$/.test(s) ? 1e3 : 1);
  const rows = (from: string, to: string) => readme.slice(readme.indexOf(from), readme.indexOf(to)).split('\n').filter(l => /^\| `(up_to|under|global)/.test(l)).map(l => l.split('|').slice(1, -1).map(c => c.trim()));
  const feed = rows('### 4.1', '### 4.2'), news = rows('### 4.2', '### 4.3');
  assert.equal(feed.length, 6); assert.equal(news.length, 6);
  feed.forEach((r, i) => assert.deepEqual(r.slice(2).map(num), ['price', 'quota', 'overage'].map(k => num(en[`row${i + 1}-${k}`]))));
  news.forEach((r, i) => assert.deepEqual(r.slice(1).map(num), ['add', 'docs'].map(k => num(en[`news${i + 1}-${k}`]))));
});

test('연동 문서: 모든 주소가 열리고 언어, 시험 환경 안내, 내부 링크가 맞다', async () => {
  const html: Record<string, string> = {};
  for (const [path, { type }] of Object.entries(DOC_ROUTES)) {
    const r = await call(path); assert.equal(r.status, 200, path);
    assert.equal(r.headers.get('content-type'), `${type}; charset=utf-8`); assert.match(r.headers.get('content-security-policy') ?? '', /script-src 'self'/);
    if (type === 'text/html') html[path] = await r.text();
  }
  for (const l of LANGS) for (const p of DOC_PAGES) {
    const path = docPath(p, l), h = html[path], md = await (await call(path + '.md')).text();
    assert.match(h, new RegExp(`<html lang="${UI.htmlLang[l]}">`)); assert.doesNotMatch(h, /\sstyle=|<script(?! type="application\/ld\+json">)|<form|undefined|\[object|doc:|\{\{/); assert.doesNotThrow(() => JSON.parse(/<script type="application\/ld\+json">(.*?)<\/script>/s.exec(h)![1]), `${path}: JSON-LD`);
    for (const text of [h, md]) { assert.ok(text.includes(UI.draftTitle[l])); assert.ok(text.includes(UI.draftBody[l])); }
    assert.doesNotMatch(md, /undefined|\[object|doc:|page:|\{\{/);
    for (const o of LANGS) assert.ok(h.includes(`hreflang="${UI.htmlLang[o]}" href="https://ainews.vibequant.cc${docPath(p, o)}"`));
    const ids = [...h.matchAll(/ id="([^"]+)"/g)].map(m => m[1]); assert.equal(new Set(ids).size, ids.length, `${path}: 중복 id`);
    for (const [, href] of h.matchAll(/<a [^>]*?href="([^"]+)"/g)) {
      if (href.startsWith('https://')) continue;
      const [target, id] = href.split('#'), page = target || path;
      if (target) assert.equal((await call(target)).status, 200, `${path} → ${href}`);
      if (id) assert.ok(html[page].includes(` id="${id}"`), `${path} → ${href}`);
    }
    for (const [, href, id] of md.matchAll(/\]\(https:\/\/ainews\.vibequant\.cc(\/LLMLab\/docs[^)#]*)(?:#([^)]+))?\)/g)) {
      const r = await call(href); assert.equal(r.status, 200, `${path}.md → ${href}`);
      if (id) assert.ok((await r.text()).includes(`<a id="${id}"></a>`), `${path}.md → ${href}#${id}`);
    }
  }
  assert.equal((await call('/llmlab/docs/api/en')).headers.get('location'), '/LLMLab/docs/api/en');
  assert.equal((await call('/LLMLab/docs', 'POST')).status, 405);
  assert.equal((await call('/LLMLab/docs/unknown')).status, 404);
});

test('연동 문서: 파트너 페이지에서 세 언어로 연결된다', () => {
  const text = partnerText(), page = read('public/partners.html');
  assert.equal([...page.matchAll(/data-docs href="\/LLMLab\/docs"/g)].length, 2);
  for (const l of LANGS) for (const k of ['docs-link', 'docs-note', 'docs-short']) assert.ok(text[l][k], `${l} ${k}`);
});
