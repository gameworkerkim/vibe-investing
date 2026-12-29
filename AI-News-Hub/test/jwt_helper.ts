import { b64urlEncode } from '../src/worker_auth.ts';

export async function makeTestKey(kid = 'test-key') {
  const kp = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']) as CryptoKeyPair;
  const pub = await crypto.subtle.exportKey('jwk', kp.publicKey);
  return { privateKey: kp.privateKey, publicJwk: { ...pub, kid, alg: 'ES256', use: 'sig' } };
}
export async function signTestJwt(payload: Record<string, unknown>, privateKey: CryptoKey, header: Record<string, unknown> = { alg: 'ES256', kid: 'test-key', typ: 'JWT' }): Promise<string> {
  const enc = new TextEncoder();
  const h = b64urlEncode(enc.encode(JSON.stringify(header))), p = b64urlEncode(enc.encode(JSON.stringify(payload)));
  const sig = await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, privateKey, enc.encode(`${h}.${p}`));
  return `${h}.${p}.${b64urlEncode(new Uint8Array(sig))}`;
}
