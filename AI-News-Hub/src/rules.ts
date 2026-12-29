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
const EXEC_SCHEME_RE = /\b(?:javascript|vbscript)\s*:|\bdata\s*:\s*(?:text\/html|image\/svg\+xml|application\/(?:xhtml\+xml|javascript))/i;
const CSS_EXPR_RE = /\bexpression\s*\(/i;

export function hasActiveContent(s: string): boolean {
  return TAG_RE.test(s) || ACTIVE_TAG_START_RE.test(s) || EVENT_ATTR_RE.test(s) || MARKUP_DECL_RE.test(s) || EXEC_SCHEME_RE.test(s) || CSS_EXPR_RE.test(s);
}

const SQLI_PATTERNS: RegExp[] = [
  /\b(?:or|and)\s+\(*\s*(?:\d+\s*=\s*\d+|'[^']*'\s*(?:=|like)\s*'[^']*|"[^"]*"\s*(?:=|like)\s*"[^"]*|`[^`]*`\s*(?:=|like)\s*`[^`]*|true\b|false\b)/i,
  /\bunion\s+(?:all\s+)?select\b/i,
  /['"`)]\s*;?\s*(?:--|#|\/\*)/i,
  /['"`)]\s*;\s*(?:select|drop|truncate|delete|insert|update|alter|create|grant|revoke|exec|execute|call)\b/i,
  /;\s*(?:(?:drop|truncate)\s+(?:table|database|schema|view|index|trigger|user)\b|delete\s+from\b|insert\s+into\b|update\s+[a-z0-9_`".]+\s+set\b|alter\s+(?:table|database|user)\b|create\s+(?:table|database|user|index|view|trigger|procedure|function)\b|grant\s+\S+\s+on\b|revoke\s+\S+\s+on\b|exec(?:ute)?\s+\S+|call\s+\w+\s*\()/i,
  /\b(?:drop|truncate)\s+(?:table|database|schema|view|index|trigger|user)\s+[a-z0-9_`".]+\s*(?:;|--|#)/i,
  /\bdelete\s+from\s+[a-z0-9_`".]+\s*(?:;|--|#|\bwhere\b)/i,
  /\binsert\s+into\s+[a-z0-9_`".]+\s*(?:\(|values\b|;|--|#)/i,
  /\bupdate\s+[a-z0-9_`".]+\s+set\s+[a-z0-9_`".]+\s*=/i,
  /\b(?:sleep|pg_sleep|benchmark|load_file)\s*\(/i,
  /\bwaitfor\s+delay\b/i,
  /\bxp_cmdshell\b/i,
  /\binto\s+(?:outfile|dumpfile)\b/i,
  /\/\*!\d*/i,
];

export function hasSqlInjectionPattern(s: string): boolean {
  const probe = s.replace(/\/\*[\s\S]*?\*\//g, ' ');
  return SQLI_PATTERNS.some(re => re.test(s) || (probe !== s && re.test(probe)));
}

export function plainText(v: unknown, name: string, max: number, opts: { multiline?: boolean } = {}): string {
  const s = str(v, name, max).replace(/\r\n?/g, '\n');
  if (s.length > max) throw bad(`${name}은(는) ${max}자까지 입력할 수 있습니다.`);
  if ((opts.multiline ? CONTROL_MULTI : CONTROL_ONE).test(s)) throw bad(`${name}에 사용할 수 없는 문자가 포함되어 있습니다.`);
  if (hasActiveContent(s)) throw bad(`${name}에 실행 코드나 마크업은 포함할 수 없습니다.`);
  if (hasSqlInjectionPattern(s)) throw bad(`${name}에 SQL 주입으로 보이는 문자열은 포함할 수 없습니다.`);
  return s;
}

const EMAIL_RE = /^[a-z0-9]+(?:[._+-][a-z0-9]+)*@[a-z0-9]+(?:-[a-z0-9]+)*(?:\.[a-z0-9]+(?:-[a-z0-9]+)*)*\.[a-z]{2,63}$/;
export function normalizeEmail(v: unknown, name = '이메일'): string {
  const s = str(v, name, 200).toLowerCase();
  if (!EMAIL_RE.test(s)) throw bad(`${name} 형식을 확인해 주세요.`);
  const [local, domain] = s.split('@');
  if (local.length > 64 || domain.split('.').some(label => label.length > 63)) throw bad(`${name} 형식을 확인해 주세요.`);
  return s;
}

export function idOf(v: unknown, name = '대상 번호'): number {
  if (typeof v !== 'number' || !Number.isSafeInteger(v) || v <= 0) throw bad(`${name}를 확인해 주세요.`);
  return v;
}
