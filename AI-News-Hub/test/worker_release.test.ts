import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { handleApi } from '../src/worker_api.ts';

const ctx = { waitUntil() {}, passThroughOnException() {} } as any;
const login = () => new Request('https://ainews.vibequant.cc/api/auth/login', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ email: 'a@example.test', password: 'x' }) });

test('인증 설정이 없거나 장애이면 비밀번호 오류로 안내하지 않는다', async () => {
  const none = await handleApi(login(), { DB: {}, ASSETS: {} } as any, ctx);
  assert.equal(none.status, 503); assert.equal((await none.json() as any).error.code, 'AUTH_NOT_CONFIGURED');
  const env = { DB: {}, ASSETS: {}, SUPABASE_URL: 'https://proj.supabase.co', SUPABASE_PUBLISHABLE_KEY: 'pk' } as any;
  const signals: unknown[] = [];
  const down = await handleApi(login(), env, ctx, { fetchImpl: (async (_u: unknown, i: RequestInit) => { signals.push(i.signal); throw new Error('timeout'); }) as any });
  assert.equal(down.status, 502); assert.equal((await down.json() as any).error.code, 'AUTH_UNAVAILABLE');
  assert.ok(signals.length && signals.every(s => s instanceof AbortSignal));
});
test('개발용 계정 선택기는 로컬 주소에서만 화면에 넣는다', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /const dev = \['127\.0\.0\.1', 'localhost'\]\.includes\(location\.hostname\)/);
  assert.equal([...js.matchAll(/, who\b/g)].length, 0);
});


test('운영 배포 설정은 대시보드 변수를 보존하고 실제 D1을 사용한다', () => {
  const cfg = readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8');
  assert.match(cfg, /"keep_vars"\s*:\s*true/);
  assert.doesNotMatch(cfg, /REPLACE_WITH_AI_NEWS_HUB_PROD_D1_DATABASE_ID/);
  assert.match(cfg, /"database_id"\s*:\s*"[0-9a-f-]{36}"/);
});

test('문의 상태 저장은 바뀐 것이 있을 때만 켜지고 저장 뒤 새 상태를 알린다', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  assert.match(js, /btn\.disabled = st\.value === x\.status && !note\.value\.trim\(\)/);
  assert.match(js, /상태를 "\$\{\(INQ_STATUS\[r\.status\] \?\? \[r\.status\]\)\[0\]\}"\(으\)로 저장했습니다/);
  assert.doesNotMatch(js, /'문의 상태를 저장했습니다\.'/);
});

test('운영 화면 문구는 가상·비운영 안내를 노출하지 않는다', () => {
  const js = readFileSync(new URL('../public/app.js', import.meta.url), 'utf8');
  const html = readFileSync(new URL('../public/index.html', import.meta.url), 'utf8');
  assert.doesNotMatch(js, /데이터는 모두 가상입니다/);
  assert.doesNotMatch(js, /비운영 시험판/);
  assert.doesNotMatch(js, /위쪽에서 가상 계정을 고를 수 있습니다/);
  assert.match(js, /운영 환경입니다\. 표시되는 수치는 실제 저장된 데이터 기준입니다\./);
  assert.doesNotMatch(html, /\(비운영\)/);
});
