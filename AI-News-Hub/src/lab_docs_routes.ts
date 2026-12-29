export const DOC_PAGES = ['overview', 'api', 'data', 'mcp', 'webhooks'] as const;
export type DocPage = typeof DOC_PAGES[number];
const LANGS = ['ko', 'en', 'zh'] as const;

export function docPath(page: DocPage, lang: typeof LANGS[number]): string {
  return '/LLMLab/docs' + (page === 'overview' ? '' : `/${page}`) + (lang === 'ko' ? '' : `/${lang}`);
}
export const DOC_ROUTES: Record<string, { file: string; type: string }> = {
  '/lab-docs.css': { file: 'lab-docs.css', type: 'text/css' },
  '/LLMLab/docs/openapi.json': { file: 'lab-docs/openapi.json', type: 'application/json' },
  '/LLMLab/docs/mcp-definitions.json': { file: 'lab-docs/mcp-definitions.json', type: 'application/json' },
  '/LLMLab/docs/llms.txt': { file: 'lab-docs/llms.txt', type: 'text/plain' },
};
for (const page of DOC_PAGES) for (const lang of LANGS) {
  const path = docPath(page, lang), file = `lab-docs/${lang}/${page}`;
  DOC_ROUTES[path] = DOC_ROUTES[path + '/'] = { file: `${file}.html`, type: 'text/html' };
  DOC_ROUTES[path + '.md'] = { file: `${file}.md`, type: 'text/markdown' };
}

/* Mock test page for partners: enter a test key and send requests to /api/v1. */
export const SANDBOX_ROUTES: Record<string, { file: string; type: string }> = {
  '/lab-sandbox.js': { file: 'lab-sandbox.js', type: 'text/javascript' },
  '/lab-sandbox.css': { file: 'lab-sandbox.css', type: 'text/css' },
};
for (const lang of LANGS) { const p = '/LLMLab/sandbox' + (lang === 'ko' ? '' : `/${lang}`); SANDBOX_ROUTES[p] = SANDBOX_ROUTES[p + '/'] = { file: 'lab-sandbox.html', type: 'text/html' }; }
