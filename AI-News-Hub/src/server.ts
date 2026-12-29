import { createServer, type IncomingMessage } from 'node:http';
import { readFileSync } from 'node:fs';
import { Db, type Row } from './db.ts';
import { DOC_ROUTES, SANDBOX_ROUTES } from './lab_docs_routes.ts';
import { AppError, Service, TYPES, type User } from './service.ts';

const pub = new URL('../public/', import.meta.url);
const STATIC: Record<string, [string, string]> = {
  '/': ['index.html', 'text/html'], '/app.js': ['app.js', 'text/javascript'], '/style.css': ['style.css', 'text/css'],
  '/partners': ['partners.html', 'text/html'], '/partners.js': ['partners.js', 'text/javascript'], '/partners.css': ['partners.css', 'text/css'],
  '/LLMLab': ['partners.html', 'text/html'], '/news': ['index.html', 'text/html'], '/p/admin': ['index.html', 'text/html'], '/login': ['index.html', 'text/html'],
  '/teaser.html': ['teaser.html', 'text/html'], '/teaser.css': ['teaser.css', 'text/css'], '/teaser.js': ['teaser.js', 'text/javascript'],
  '/terms': ['terms.html', 'text/html'], '/terms/en': ['terms-en.html', 'text/html'], '/terms/zh': ['terms-zh.html', 'text/html'], '/terms.css': ['terms.css', 'text/css'],
  '/privacy': ['privacy.html', 'text/html'], '/privacy/en': ['privacy-en.html', 'text/html'], '/privacy/zh': ['privacy-zh.html', 'text/html'],
  '/motion.js': ['motion.js', 'text/javascript'], '/teaser-i18n.js': ['teaser-i18n.js', 'text/javascript'],
  '/robots.txt': ['robots.txt', 'text/plain'], '/sitemap.xml': ['sitemap.xml', 'application/xml'],
  '/flag-kr.svg': ['flag-kr.svg', 'image/svg+xml'], '/flag-us.svg': ['flag-us.svg', 'image/svg+xml'], '/flag-cn.svg': ['flag-cn.svg', 'image/svg+xml'],
  ...Object.fromEntries([...Object.entries(DOC_ROUTES), ...Object.entries(SANDBOX_ROUTES)].map(([path, { file, type }]) => [path, [file, type]])),
};
async function body(req: IncomingMessage): Promise<Row> {
  if (!/^application\/json\b/.test(req.headers['content-type'] ?? '')) throw new AppError(415, 'JSON_ONLY', 'JSON 형식만 받을 수 있습니다.');
  const declared = Number(req.headers['content-length'] ?? '');
  if (Number.isFinite(declared) && declared > 65536) throw new AppError(413, 'TOO_LARGE', '내용이 너무 깁니다.');
  const parts: Buffer[] = []; let n = 0;
  for await (const c of req) { n += c.length; if (n > 65536) throw new AppError(413, 'TOO_LARGE', '내용이 너무 깁니다.'); parts.push(c); }
  let v: unknown; try { v = JSON.parse(Buffer.concat(parts).toString('utf8') || '{}'); } catch { throw new AppError(400, 'INVALID', 'JSON 형식을 확인해 주세요.'); }
  if (!v || typeof v !== 'object' || Array.isArray(v)) throw new AppError(400, 'INVALID', '요청 형식을 확인해 주세요.');
  return v as Row;
}
type H = (u: User | null, id: number, b: Row, extra: string, q: Row) => unknown;
export function makeServer(s: Service, devLogin: boolean) {
  const R: [string, RegExp, H][] = [
    ['GET', /^\/api\/types$/, () => TYPES],
    ['GET', /^\/api\/articles$/, (u, _i, _b, _e, q) => s.listArticles(q, u)],
    ['GET', /^\/api\/articles\/(\d+)$/, (u, i) => s.article(u, i)],
    ['GET', /^\/api\/public\/sample-claims$/, () => s.publicClaims().slice(0, 20)],
    ['GET', /^\/api\/v1\/claims$/, () => s.publicClaims()],
    ['POST', /^\/api\/auth\/login$/, (_u, _i, b) => s.loginWithPassword(b.email, b.password)],
    ['POST', /^\/api\/auth\/logout$/, u => s.logout(u)],
    ['GET', /^\/api\/me$/, u => s.me(u)],
    ['POST', /^\/api\/articles\/(\d+)\/suggestions$/, (u, i, b) => s.suggest(u, i, b)],
    ['POST', /^\/api\/suggestions\/(\d+)\/appeal$/, (u, i, b) => s.appeal(u, i, b)],
    ['POST', /^\/api\/suggestions\/(\d+)\/evidence$/, (u, i, b) => s.addEvidence(u, i, b)],
    ['POST', /^\/api\/reports$/, (u, _i, b) => s.report(u, b)],
    ['POST', /^\/api\/partners\/inquiries$/, (_u, _i, b) => s.createInquiry(b)],
    ['GET', /^\/api\/admin\/sources$/, u => s.adminSources(u)],
    ['GET', /^\/api\/admin\/users$/, u => s.adminUsers(u)],
    ['GET', /^\/api\/admin\/suggestions$/, u => s.adminSuggestions(u)],
    ['GET', /^\/api\/admin\/settings$/, u => s.adminSettings(u)],
    ['GET', /^\/api\/admin\/inquiries$/, (u, _i, _b, _e, q) => s.listInquiries(u, q)],
    ['GET', /^\/api\/admin\/inquiries\/(\d+)$/, (u, i) => s.getInquiry(u, i)],
    ['POST', /^\/api\/admin\/inquiries\/(\d+)\/status$/, (u, i, b) => s.updateInquiryStatus(u, i, b)],
    ['GET', /^\/api\/review\/queue$/, u => s.queue(u)],
    ['GET', /^\/api\/review\/suggestions\/(\d+)$/, (u, i) => s.reviewDetail(u, i)],
    ['POST', /^\/api\/review\/suggestions\/(\d+)\/([a-z]+)$/, (u, i, b, x) => s.review(u, i, x, b)],
    ['POST', /^\/api\/admin\/sources$/, (u, _i, b) => s.addSource(u, b)],
    ['POST', /^\/api\/admin\/articles$/, (u, _i, b) => s.addArticle(u, b)],
    ['POST', /^\/api\/admin\/articles\/(\d+)\/([a-z]+)$/, (u, i, b, x) => s.articleAction(u, i, x, b)],
    ['POST', /^\/api\/admin\/suggestions\/(\d+)\/revert$/, (u, i, b) => s.revert(u, i, b)],
    ['GET', /^\/api\/admin\/dashboard$/, u => s.dashboard(u)], ['GET', /^\/api\/admin\/metrics$/, u => s.metrics(u)],
    ['GET', /^\/api\/admin\/points$/, u => s.ledger(u)], ['GET', /^\/api\/admin\/audit$/, u => s.auditList(u)], ['GET', /^\/api\/admin\/reports$/, u => s.reports(u)],
    ['POST', /^\/api\/admin\/points\/adjust$/, (u, _i, b) => s.adjust(u, b)], ['POST', /^\/api\/admin\/points\/confirm-due$/, u => s.confirmDue(u)],
    ['POST', /^\/api\/admin\/users\/(\d+)\/suspend$/, (u, i, b) => s.suspend(u, i, b)],
    ['POST', /^\/api\/admin\/reports\/(\d+)\/resolve$/, (u, i, b) => s.resolveReport(u, i, b)],
  ];
  return createServer(async (req, res) => {
    const send = (code: number, v: unknown) => { res.writeHead(code, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' }); res.end(JSON.stringify(v)); };
    res.setHeader('content-security-policy', "default-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'");
    res.setHeader('x-content-type-options', 'nosniff'); res.setHeader('referrer-policy', 'no-referrer');
    try {
      if (!/^(localhost|127\.0\.0\.1)(:\d+)?$/.test(req.headers.host ?? '')) throw new AppError(421, 'LOCAL_ONLY', '로컬에서만 접속할 수 있습니다.');
      const url = new URL(req.url ?? '/', 'http://localhost');
      if (req.method === 'GET' && Object.hasOwn(STATIC, url.pathname)) { const [f, t] = STATIC[url.pathname]; res.writeHead(200, { 'content-type': `${t}; charset=utf-8` }); res.end(readFileSync(new URL(f, pub))); return; }
      if (devLogin && url.pathname === '/api/dev/login' && req.method === 'POST') { send(200, s.login((await body(req)).handle)); return; }
      for (const [m, re, h] of R) {
        const x = m === req.method ? re.exec(url.pathname) : null; if (!x) continue;
        const u = s.auth(/^Bearer (.+)$/.exec(req.headers.authorization ?? '')?.[1] ?? null);
        send(200, h(u, Number(x[1] ?? 0), m === 'POST' ? await body(req) : {}, x[2] ?? '', Object.fromEntries(url.searchParams)) as unknown); return;
      }
      throw new AppError(404, 'NOT_FOUND', '주소를 찾을 수 없습니다.');
    } catch (e) {
      if (e instanceof AppError) send(e.status, { error: { code: e.code, message: e.message } });
      else { console.error('unexpected', (e as Error).message); send(500, { error: { code: 'INTERNAL', message: '처리하지 못했습니다. 잠시 후 다시 시도해 주세요.' } }); }
    }
  });
}
if (import.meta.main) {
  const dev = process.env.DEV_LOGIN === '1' && process.env.NODE_ENV !== 'production', port = Number(process.env.PORT ?? 8787);
  makeServer(new Service(new Db(process.env.DB_PATH ?? 'dev.sqlite')), dev).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port} 개발용 로그인 ${dev ? '열림' : '닫힘'}`));
}
