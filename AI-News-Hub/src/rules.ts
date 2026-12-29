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

export const PARTNER_LANGS = ['ko', 'en', 'zh'] as const;
export const PARTNER_PRODUCTS = ['k_culture_feed', 'news_grounding', 'multilingual', 'evaluation', 'other'] as const;
export const INQUIRY_STATUSES = ['new', 'contacted', 'closed'] as const;

const CONTROL_ONE = /[\u0000-\u001F\u007F]/;
const CONTROL_MULTI = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/;
const TAG_NAMES = 'a|abbr|address|applet|area|article|aside|audio|b|base|bdi|bdo|big|blink|blockquote|body|br|button|canvas|caption|center|cite|code|col|colgroup|data|datalist|dd|del|details|dfn|dialog|dir|div|dl|dt|em|embed|fieldset|figcaption|figure|font|footer|form|frame|frameset|h1|h2|h3|h4|h5|h6|head|header|hgroup|hr|html|i|iframe|img|image|input|ins|isindex|kbd|keygen|label|layer|legend|li|link|listing|main|map|mark|marquee|math|menu|menuitem|meta|meter|nav|nobr|noscript|object|ol|optgroup|option|output|p|param|picture|plaintext|portal|pre|progress|q|rp|rt|ruby|s|samp|script|section|select|slot|small|source|span|strike|strong|style|sub|summary|sup|svg|table|tbody|td|template|textarea|tfoot|th|thead|time|title|tr|track|tt|u|ul|use|var|video|wbr|xmp|xml';
const TAG_RE = new RegExp(`<\\/?(${TAG_NAMES})(?=[\\s/>])[^<>]*>`, 'i');
const ACTIVE_TAG_START_RE = /<\/?(?:script|iframe|object|embed|applet|svg|math|style|link|meta|form|base|body|html|frameset|frame|portal|template|noscript|marquee|img|image|input|button|textarea|select|video|audio|source|canvas|details|dialog)\b/i;
const EVENT_ATTR_RE = /<\/?[a-z][a-z0-9-]*\s[^<>]*\bon[a-z]+\s*=/i;
const MARKUP_DECL_RE = /<!--|<!\[CDATA\[|<!doctype\b|<\?/i;
export function hasActiveContent(s: string): boolean {
  return TAG_RE.test(s) || ACTIVE_TAG_START_RE.test(s) || EVENT_ATTR_RE.test(s) || MARKUP_DECL_RE.test(s);
}

/* SQL처럼 보이는 글은 막지 않는다. 모든 값은 바인딩되어 글자로만 저장되고, 문자열 필터는 공격은 놓치면서
   "true or false", '"APT." #1' 같은 정상 문의를 거절했다. */
export function plainText(v: unknown, name: string, max: number, opts: { multiline?: boolean } = {}): string {
  const s = str(v, name, max).replace(/\r\n?/g, '\n');
  if (s.length > max) throw bad(`${name}은(는) ${max}자까지 입력할 수 있습니다.`);
  if ((opts.multiline ? CONTROL_MULTI : CONTROL_ONE).test(s)) throw bad(`${name}에 사용할 수 없는 문자가 포함되어 있습니다.`);
  if (hasActiveContent(s)) throw bad(`${name}에 실행 코드나 마크업은 포함할 수 없습니다.`);
  return s;
}

/* o'brien@, kim_@ 같은 실제 주소를 받는다. ?, &, %는 mailto 링크를 바꿀 수 있어 받지 않는다. */
const EMAIL_RE = /^[a-z0-9_'+-]+(?:\.[a-z0-9_'+-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+(?:[a-z]{2,63}|xn--[a-z0-9-]{1,59})$/;
export function normalizeEmail(v: unknown, name = '이메일'): string {
  let s = str(v, name, 200).toLowerCase();
  const at = s.lastIndexOf('@');
  /* 한글 등 국제 도메인은 메일 서버가 쓰는 xn-- 표기로 바꿔 저장한다. */
  if (at > 0 && /[^\x00-\x7f]/.test(s.slice(at + 1))) { try { s = s.slice(0, at + 1) + new URL('http://' + s.slice(at + 1)).hostname; } catch { throw bad(`${name} 형식을 확인해 주세요.`); } }
  if (!EMAIL_RE.test(s)) throw bad(`${name} 형식을 확인해 주세요.`);
  const [local, domain] = s.split('@');
  if (local.length > 64 || domain.split('.').some(label => label.length > 63)) throw bad(`${name} 형식을 확인해 주세요.`);
  return s;
}

export function idOf(v: unknown, name = '대상 번호'): number {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0) throw bad(`${name}를 확인해 주세요.`);
  return v;
}
