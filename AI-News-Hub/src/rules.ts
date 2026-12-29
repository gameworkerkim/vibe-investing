export class AppError extends Error {
  status: number; code: string;
  constructor(status: number, code: string, message: string) { super(message); this.status = status; this.code = code; }
}
export interface User { id: number; handle: string; role: 'contributor' | 'reviewer' | 'admin'; status: string; cohort: string; email?: string | null }

export const TYPES: Record<string, { label: string; severity: 'minor' | 'major' | 'critical' }> = {
  typo: { label: '오탈자', severity: 'minor' },
  translation: { label: '번역·표기', severity: 'major' }, work: { label: '작품', severity: 'major' }, fact: { label: '기타 사실', severity: 'major' },
  member: { label: '멤버·소속', severity: 'critical' }, profile: { label: '프로필', severity: 'critical' }, schedule: { label: '일정', severity: 'critical' },
  award: { label: '수상·기록', severity: 'critical' }, identity: { label: '동명이인', severity: 'critical' }, number: { label: '수치', severity: 'critical' }, quote: { label: '인용', severity: 'critical' },
};
export const POLICY = { base: 200, officialSource: 50, typo: 25, dailyCap: 500, monthlyCap: 3000, dailySuggestions: 5, holdDays: 7, appealDays: 7, burstUsers: 3 };
export const BADGES = [
  { key: 'first', label: '첫 정정', goal: 1, unit: '승인된 수정' }, { key: 'checker', label: '팩트체커', goal: 5, unit: '승인된 수정' },
  { key: 'culture', label: '문화 길잡이', goal: 10, unit: '문화·생활 분야 승인' }, { key: 'multilingual', label: '다국어 검증자', goal: 2, unit: '승인된 언어' },
] as const;

export const bad = (m: string) => new AppError(400, 'INVALID', m);
export const conflict = (code: string, m: string) => new AppError(409, code, m);
export const forbid = (m: string) => new AppError(403, 'FORBIDDEN', m);

export function str(v: unknown, name: string, max: number, min = 1): string {
  if (typeof v !== 'string') throw bad(`${name}을(를) 입력해 주세요.`);
  const s = v.normalize('NFC').trim();
  if (s.length < min) throw bad(`${name}을(를) 입력해 주세요.`);
  if (s.length > max) throw bad(`${name}은(는) ${max}자까지 입력할 수 있습니다.`);
  return s;
}
export function link(v: unknown): { url: string; host: string } {
  const s = str(v, '링크', 500); let u: URL;
  try { u = new URL(s); } catch { throw bad('링크 형식을 확인해 주세요.'); }
  if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw bad('http 또는 https 링크만 사용할 수 있습니다.');
  u.hash = '';
  return { url: u.href, host: u.hostname.toLowerCase().replace(/^www\./, '') };
}
export const int = (v: unknown, name: string): number => { if (typeof v !== 'number' || !Number.isSafeInteger(v)) throw bad(`${name} 값을 확인해 주세요.`); return v; };
