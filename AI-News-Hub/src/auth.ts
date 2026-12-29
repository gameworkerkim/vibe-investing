import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const N = 16384, R = 8, P = 1, KEYLEN = 32;
const DUMMY = `scrypt$${N}$${R}$${P}$${randomBytes(16).toString('base64url')}$${randomBytes(KEYLEN).toString('base64url')}`;

export function hashPassword(password: string): string {
  if (typeof password !== 'string' || password.length < 6 || password.length > 200) throw new Error('비밀번호는 6~200자여야 합니다.');
  const salt = randomBytes(16);
  const hash = scryptSync(password, salt, KEYLEN, { N, r: R, p: P });
  return `scrypt$${N}$${R}$${P}$${salt.toString('base64url')}$${hash.toString('base64url')}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  try {
    if (typeof password !== 'string' || password.length < 1 || password.length > 200) return false;
    const parts = stored.split('$');
    if (parts.length !== 6 || parts[0] !== 'scrypt') return false;
    const n = Number(parts[1]), r = Number(parts[2]), p = Number(parts[3]);
    if (n !== N || r !== R || p !== P) return false;
    const salt = Buffer.from(parts[4], 'base64url'), expected = Buffer.from(parts[5], 'base64url');
    if (salt.length < 16 || expected.length !== KEYLEN) return false;
    const actual = scryptSync(password, salt, KEYLEN, { N, r: R, p: P });
    return actual.length === expected.length && timingSafeEqual(actual, expected);
  } catch { return false; }
}

export function burnPasswordCheck(password: unknown): void {
  try { verifyPassword(typeof password === 'string' ? password.slice(0, 200) : '', DUMMY); } catch {}
}
