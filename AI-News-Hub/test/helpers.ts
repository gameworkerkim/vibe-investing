import assert from 'node:assert/strict';
import { Db, type Row } from '../src/db.ts';
import { AppError, Service, type User } from '../src/service.ts';
import { seed } from '../src/seed.ts';
export function setup(path = ':memory:') {
  let t = Date.parse('2026-12-26T03:00:00Z');
  const db = new Db(path), s = new Service(db, () => t), u = seed(s);
  return { s, db, ...u, tick: (h: number) => { t += h * 3600_000; }, clock: () => t };
}
export const A = (n = 1) => ({ url: `https://official.example.com/${n}`, grade: 'A' });
export const B = (host: string) => ({ url: `https://${host}/n`, grade: 'B' });
export const CHECK = { checklist: { evidence: true, compare: true, harm: true }, reason: '근거 확인' };
let n = 0;
export function prop(s: Service, u: User, article: number, x: Row = {}) {
  const c = s.article(null, article).claims[x.seq ?? 1];
  return s.suggest(u, article, { claim_id: c.id, base_version: c.version, type: 'number', proposed_text: `노바라인은 내년 봄 ${100 + ++n}개 도시에서 첫 월드투어를 연다.`, rationale: '공식 공지와 다릅니다.', evidence: [A(n)], policy_ack: true, ...x });
}
export function approve(s: Service, who: User, id: number, x: Row = {}) { s.review(who, id, 'start', {}); return s.review(who, id, 'approve', { ...CHECK, ...x }); }
export const fails = (fn: () => unknown, code: string) => assert.throws(fn, (e: unknown) => { assert.ok(e instanceof AppError, String(e)); assert.equal(e.code, code); return true; });
