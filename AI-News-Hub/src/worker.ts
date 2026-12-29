import { handleApi } from './worker_api.ts';
import { DOC_ROUTES, SANDBOX_ROUTES } from './lab_docs_routes.ts';
import type { ExecutionCtx, WorkerEnv } from './worker_types.ts';

const HTML_CSP = "default-src 'self'; img-src 'self' data:; style-src 'self'; script-src 'self'; connect-src 'self'; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";
const BASE_HEADERS: Record<string, string> = {
  'content-security-policy': HTML_CSP,
  'x-content-type-options': 'nosniff',
  'referrer-policy': 'no-referrer',
  'x-frame-options': 'DENY',
  'permissions-policy': 'camera=(), microphone=(), geolocation=()',
};
const ASSETS: Record<string, { file: string; type: string; cache: string }> = {
  '/': { file: 'teaser.html', type: 'text/html', cache: 'no-store' },
  '/teaser.html': { file: 'teaser.html', type: 'text/html', cache: 'no-store' },
  '/teaser.css': { file: 'teaser.css', type: 'text/css', cache: 'public, max-age=300' },
  '/teaser.js': { file: 'teaser.js', type: 'text/javascript', cache: 'public, max-age=300' },
  '/terms': { file: 'terms.html', type: 'text/html', cache: 'no-store' },
  '/terms/': { file: 'terms.html', type: 'text/html', cache: 'no-store' },
  '/terms/en': { file: 'terms-en.html', type: 'text/html', cache: 'no-store' },
  '/terms/en/': { file: 'terms-en.html', type: 'text/html', cache: 'no-store' },
  '/terms/zh': { file: 'terms-zh.html', type: 'text/html', cache: 'no-store' },
  '/terms/zh/': { file: 'terms-zh.html', type: 'text/html', cache: 'no-store' },
  '/motion.js': { file: 'motion.js', type: 'text/javascript', cache: 'public, max-age=300' },
  '/teaser-i18n.js': { file: 'teaser-i18n.js', type: 'text/javascript', cache: 'public, max-age=300' },
  '/flag-kr.svg': { file: 'flag-kr.svg', type: 'image/svg+xml', cache: 'public, max-age=300' },
  '/flag-us.svg': { file: 'flag-us.svg', type: 'image/svg+xml', cache: 'public, max-age=300' },
  '/flag-cn.svg': { file: 'flag-cn.svg', type: 'image/svg+xml', cache: 'public, max-age=300' },
  '/privacy': { file: 'privacy.html', type: 'text/html', cache: 'no-store' },
  '/privacy/': { file: 'privacy.html', type: 'text/html', cache: 'no-store' },
  '/privacy/en': { file: 'privacy-en.html', type: 'text/html', cache: 'no-store' },
  '/privacy/en/': { file: 'privacy-en.html', type: 'text/html', cache: 'no-store' },
  '/privacy/zh': { file: 'privacy-zh.html', type: 'text/html', cache: 'no-store' },
  '/privacy/zh/': { file: 'privacy-zh.html', type: 'text/html', cache: 'no-store' },
  '/terms.css': { file: 'terms.css', type: 'text/css', cache: 'public, max-age=300' },
  '/LLMLab': { file: 'partners.html', type: 'text/html', cache: 'no-store' },
  '/LLMLab/': { file: 'partners.html', type: 'text/html', cache: 'no-store' },
  '/partners.html': { file: 'partners.html', type: 'text/html', cache: 'no-store' },
  '/partners.js': { file: 'partners.js', type: 'text/javascript', cache: 'public, max-age=300' },
  '/partners.css': { file: 'partners.css', type: 'text/css', cache: 'public, max-age=300' },
  '/news': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/news/': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/p/admin': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/p/admin/': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/login': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/index.html': { file: 'index.html', type: 'text/html', cache: 'no-store' },
  '/app.js': { file: 'app.js', type: 'text/javascript', cache: 'public, max-age=300' },
  '/style.css': { file: 'style.css', type: 'text/css', cache: 'public, max-age=300' },
  '/robots.txt': { file: 'robots.txt', type: 'text/plain', cache: 'public, max-age=3600' },
  '/sitemap.xml': { file: 'sitemap.xml', type: 'application/xml', cache: 'public, max-age=3600' },
};
for (const [path, { file, type }] of [...Object.entries(DOC_ROUTES), ...Object.entries(SANDBOX_ROUTES)]) ASSETS[path] = { file, type, cache: type === 'text/html' ? 'no-store' : 'public, max-age=300' };
function redirect(location: string, status = 308): Response {
  return new Response(null, { status, headers: { location, 'cache-control': 'no-store', ...BASE_HEADERS } });
}
async function serveAsset(request: Request, env: WorkerEnv, url: URL, asset: { file: string; type: string; cache: string }, noindex: boolean): Promise<Response> {
  const assetUrl = new URL('/' + asset.file, url.origin);
  const res = await env.ASSETS.fetch(new Request(assetUrl.toString(), { method: 'GET', headers: { accept: request.headers.get('accept') ?? '*/*' } }));
  if (!res.ok) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...BASE_HEADERS } });
  const headers: Record<string, string> = { ...BASE_HEADERS, 'content-type': `${asset.type}; charset=utf-8`, 'cache-control': asset.cache };
  if (noindex) headers['x-robots-tag'] = 'noindex, nofollow';
  return new Response(request.method === 'HEAD' ? null : res.body, { status: 200, headers });
}

export default {
  async fetch(request: Request, env: WorkerEnv, ctx: ExecutionCtx): Promise<Response> {
    const url = new URL(request.url), path = url.pathname, method = request.method;
    try {
      if (path.startsWith('/api/')) {
        const res = await handleApi(request, env, ctx);
        const headers = new Headers(res.headers);
        for (const [k, v] of Object.entries(BASE_HEADERS)) if (!headers.has(k)) headers.set(k, v);
        headers.set('x-robots-tag', 'noindex, nofollow');
        return new Response(res.body, { status: res.status, headers });
      }
      if (path === '/favicon.ico') return new Response(null, { status: 204, headers: { 'cache-control': 'public, max-age=86400' } });
      if (path === '/partners' || path === '/partners/') return redirect(`/LLMLab${url.search}`, 308);
      if (path === '/llmlab' || path === '/llmlab/') return redirect(`/LLMLab${url.search}`, 308);
      if (path.startsWith('/llmlab/docs')) return redirect(`/LLMLab/docs${path.slice('/llmlab/docs'.length)}${url.search}`, 308);
      if (path.startsWith('/llmlab/sandbox')) return redirect(`/LLMLab/sandbox${path.slice('/llmlab/sandbox'.length)}${url.search}`, 308);
      const asset = ASSETS[path];
      if (!asset) return new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8', 'cache-control': 'no-store', ...BASE_HEADERS } });
      if (method !== 'GET' && method !== 'HEAD') return new Response(JSON.stringify({ error: { code: 'METHOD_NOT_ALLOWED', message: 'GET 또는 HEAD만 허용됩니다.' } }), { status: 405, headers: { 'content-type': 'application/json; charset=utf-8', allow: 'GET, HEAD', ...BASE_HEADERS } });
      const noindex = path.startsWith('/p/admin') || path.startsWith('/login');
      return await serveAsset(request, env, url, asset, noindex);
    } catch (e) {
      console.error('worker error', e instanceof Error ? e.message : 'unknown');
      return new Response(JSON.stringify({ error: { code: 'INTERNAL', message: '처리하지 못했습니다.' } }), { status: 500, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...BASE_HEADERS } });
    }
  },
};
