// Helpers shared by every outbound HTTP call that is not the model call itself
// (Slack, public catalogs, JWKS, account probes). Two rules for all of them:
// a deadline, and a bound on how much body we are willing to buffer, so a
// misbehaving or compromised endpoint can never stall the worker or exhaust
// memory. The model call in providers/index.ts has its own stricter variant.

export async function readBoundedText(response: Response, limitBytes: number): Promise<string | null> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > limitBytes) {
      await reader.cancel().catch(() => undefined);
      return null;
    }
    chunks.push(part.value);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

export function deadline(ms: number): { signal: AbortSignal; clear: () => void } {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), ms);
  return { signal: controller.signal, clear: () => clearTimeout(timer) };
}

export const SLACK_API_TIMEOUT_MS = 15_000;
export const SLACK_API_MAX_BYTES = 1_000_000;
