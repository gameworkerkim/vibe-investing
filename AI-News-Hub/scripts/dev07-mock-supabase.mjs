import http from 'node:http';
import { createHash } from 'node:crypto';

const PORT = Number(process.env.MOCK_PORT || 8799);
const ISSUER = `http://127.0.0.1:${PORT}/auth/v1`;
const PASSWORD = 'audit-pass-123';
const PUBLISHABLE = process.env.MOCK_PUBLISHABLE_KEY || 'sb_publishable_local_test';
const SECRET = process.env.MOCK_SECRET_KEY || 'sb_secret_local_test';
const logs = [];
const webhooks = [];
const refreshMap = new Map();
const enc = new TextEncoder();
const b64u = buf => Buffer.from(buf).toString('base64url');
const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']);
const pubJwk = { ...await crypto.subtle.exportKey('jwk', kp.publicKey), kid: 'dev07-key', alg: 'ES256', use: 'sig' };

function uuidFor(email) {
  const h = createHash('sha256').update(email).digest('hex');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
}
async function sign(email, aal) {
  const now = Math.floor(Date.now() / 1000);
  const payload = { sub: uuidFor(email), email, aud: 'authenticated', iss: ISSUER, iat: now, exp: now + 3600, aal, amr: [{ method: aal === 'aal2' ? 'totp' : 'password', timestamp: now }] };
  const h = b64u(enc.encode(JSON.stringify({ alg: 'ES256', kid: 'dev07-key', typ: 'JWT' })));
  const p = b64u(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, kp.privateKey, enc.encode(`${h}.${p}`));
  return `${h}.${p}.${b64u(new Uint8Array(sig))}`;
}
function decodeEmail(req) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  try { return JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()).email || 'unknown@example.test'; } catch { return 'unknown@example.test'; }
}
const send = (res, status, body) => { res.writeHead(status, { 'content-type': 'application/json' }); res.end(body === undefined ? '' : JSON.stringify(body)); };
const read = req => new Promise(resolve => { let s = ''; req.on('data', c => s += c); req.on('end', () => { try { resolve(s ? JSON.parse(s) : {}); } catch { resolve({}); } }); });

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`), path = url.pathname;
  if (path === '/__health') return send(res, 200, { ok: true });
  if (path === '/__logs') return send(res, 200, logs);
  if (path === '/__webhooks') return send(res, 200, webhooks);
  if (path === '/__webhook' && req.method === 'POST') { webhooks.push(await read(req)); return send(res, 200, 'ok'); }
  if (path === '/auth/v1/.well-known/jwks.json' && req.method === 'GET') return send(res, 200, { keys: [pubJwk] });
  const apikey = req.headers.apikey || '', auth = req.headers.authorization || '';
  if (path.startsWith('/auth/v1/')) {
    if (apikey !== PUBLISHABLE) return send(res, 401, { error: 'invalid publishable apikey' });
    if (path === '/auth/v1/token') {
      if (auth) return send(res, 401, { error: 'API key must not be sent as Bearer' });
    } else if (path !== '/auth/v1/.well-known/jwks.json' && !auth.startsWith('Bearer eyJ')) return send(res, 401, { error: 'missing user JWT bearer' });
  }
  if (path === '/rest/v1/login_logs') {
    if (apikey !== SECRET) return send(res, 401, { error: 'invalid secret apikey' });
    if (auth) return send(res, 401, { error: 'secret key must not be sent as Bearer' });
  }
  if (path === '/auth/v1/user' && req.method === 'GET') {
    const email = decodeEmail(req);
    return send(res, 200, { id: uuidFor(email), email, factors: [{ id: 'factor-1', friendly_name: 'Authenticator', factor_type: 'totp', status: 'verified', created_at: '2026-12-30T00:00:00Z' }] });
  }
  if (path === '/auth/v1/token' && req.method === 'POST') {
    const grant = url.searchParams.get('grant_type'), body = await read(req);
    if (grant === 'password') {
      if (body.password !== PASSWORD) return send(res, 400, { error_description: 'Invalid login credentials' });
      const email = String(body.email || '').toLowerCase();
      if (!email.includes('@')) return send(res, 400, { error_description: 'Invalid email' });
      const token = await sign(email, 'aal1');
      const refresh = `refresh-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      refreshMap.set(refresh, { email, aal: 'aal1' });
      return send(res, 200, { access_token: token, refresh_token: refresh, expires_in: 3600, token_type: 'bearer', user: { id: uuidFor(email), email } });
    }
    if (grant === 'refresh_token') {
      const info = refreshMap.get(body.refresh_token);
      if (!info) return send(res, 400, { error_description: 'Invalid refresh token' });
      const token = await sign(info.email, info.aal);
      const refresh = `refresh-${Date.now()}-${Math.random().toString(36).slice(2)}`;
      refreshMap.set(refresh, info);
      return send(res, 200, { access_token: token, refresh_token: refresh, expires_in: 3600, token_type: 'bearer' });
    }
    return send(res, 400, { error_description: 'unsupported grant' });
  }
  if (path === '/auth/v1/factors' && req.method === 'GET') return send(res, 200, [{ id: 'factor-1', friendly_name: 'Authenticator', factor_type: 'totp', status: 'verified', created_at: '2026-12-30T00:00:00Z' }]);
  if (path === '/auth/v1/factors' && req.method === 'POST') return send(res, 200, { id: 'factor-2', friendly_name: 'AI News Hub Admin', totp: { secret: 'TESTSECRET', qr_code: 'data:image/svg+xml;utf8,<svg></svg>', uri: 'otpauth://totp/test' } });
  if (path === '/auth/v1/factors/factor-1/challenge' && req.method === 'POST') return send(res, 200, { id: 'challenge-1' });
  if (path === '/auth/v1/factors/factor-1/verify' && req.method === 'POST') {
    const body = await read(req);
    if (body.code !== '123456') return send(res, 400, { error_description: 'Invalid TOTP code' });
    const email = decodeEmail(req), token = await sign(email, 'aal2');
    const refresh = `refresh-mfa-${Date.now()}`;
    refreshMap.set(refresh, { email, aal: 'aal2' });
    return send(res, 200, { access_token: token, refresh_token: refresh, expires_in: 3600, token_type: 'bearer' });
  }
  if (path.startsWith('/auth/v1/factors/') && req.method === 'DELETE') { res.writeHead(204); return res.end(); }
  if (path === '/auth/v1/logout' && req.method === 'POST') { res.writeHead(204); return res.end(); }
  if (path === '/rest/v1/login_logs' && req.method === 'POST') { logs.push(await read(req)); return send(res, 201, {}); }
  return send(res, 404, { error: 'not found', path });
});
server.listen(PORT, '127.0.0.1', () => console.log(`mock supabase on 127.0.0.1:${PORT}`));
