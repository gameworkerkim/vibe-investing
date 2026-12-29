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
