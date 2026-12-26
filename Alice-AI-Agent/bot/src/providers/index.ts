import { liveCallsAllowed, type LocalConfig, type ProviderId } from "../config.ts";
import type { ModelResult } from "../types.ts";
import { chatCompletionsAdapter, opengatewayAdapter, openrouterAdapter } from "./chat-completions.ts";
import { claudeAdapter } from "./claude.ts";
import { grokAdapter, openaiAdapter } from "./responses.ts";
import { isModelCallError, type ModelCallError, type ProviderAdapter, type ProviderRequest } from "./types.ts";

export { isModelCallError } from "./types.ts";
export type { ModelCallError, ProviderAdapter, ProviderRequest } from "./types.ts";

const ADAPTERS: Record<ProviderId, ProviderAdapter> = {
  claude: claudeAdapter,
  grok: grokAdapter,
  opengateway: opengatewayAdapter,
  openrouter: openrouterAdapter,
  openai: openaiAdapter,
};

export function getAdapter(id: ProviderId): ProviderAdapter {
  const adapter = ADAPTERS[id];
  if (!adapter) throw new Error("unknown_provider");
  return adapter;
}

export const MOCK_MISSING_USAGE_MARK = "[mock:missing-usage]";

let mockModelDispatchCount = 0;
let liveFetchCount = 0;
let localSubstituteCount = 0;

export function getMockModelDispatchCount(): number {
  return mockModelDispatchCount;
}
export function resetMockModelDispatchCount(): void {
  mockModelDispatchCount = 0;
}
export function getLiveFetchCount(): number {
  return liveFetchCount;
}
export function resetLiveFetchCount(): void {
  liveFetchCount = 0;
}
export function getLocalSubstituteCount(): number {
  return localSubstituteCount;
}
export function resetLocalSubstituteCount(): void {
  localSubstituteCount = 0;
}

function mockResult(config: LocalConfig, question: string): ModelResult {
  const usageKnown = !question.includes(MOCK_MISSING_USAGE_MARK);
  return {
    kind: "text",
    text: `결론: ${config.botName}의 모의 응답입니다(공급자 ${config.provider}, 역할 ${config.roleName}). 질문 요지는 “${question.slice(0, 80)}”입니다. 실제 모델은 호출되지 않았습니다.`,
    inputTokens: usageKnown ? Math.max(1, question.length) : 0,
    outputTokens: usageKnown ? 40 : 0,
    usageKnown,
  };
}

function isLoopbackBase(url: string): boolean {
  try {
    const parsed = new URL(url);
    return parsed.hostname === "127.0.0.1" || parsed.hostname === "localhost";
  } catch {
    return false;
  }
}

export function buildProviderRequest(
  config: LocalConfig,
  instructions: string,
  question: string,
  turns: ProviderRequest["turns"],
  noPriorContext: boolean,
): ProviderRequest {
  return {
    model: config.model || "mock-model",
    instructions,
    turns,
    question,
    noPriorContext,
    maxOutputTokens: config.maxOutputTokens,
  };
}

async function readBounded(response: Response, limit: number): Promise<string> {
  if (!response.body) return "";
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  while (true) {
    const part = await reader.read();
    if (part.done) break;
    size += part.value.byteLength;
    if (size > limit) {
      await reader.cancel();
      throw { retryable: false, errorClass: "invalid", dispatched: true } satisfies ModelCallError;
    }
    chunks.push(part.value);
  }
  return new TextDecoder("utf-8", { fatal: true }).decode(Buffer.concat(chunks));
}

export async function callProvider(options: {
  config: LocalConfig;
  apiKey: string;
  request: ProviderRequest;
  fetchImpl?: typeof fetch;
}): Promise<ModelResult> {
  const { config, request } = options;
  if (config.providerMock) {
    mockModelDispatchCount += 1;
    return mockResult(config, request.question);
  }

  const adapter = getAdapter(config.provider);
  const localSubstitute = config.allowLocalModelSubstitute && isLoopbackBase(config.providerApiBase);

  if (!localSubstitute && !liveCallsAllowed(config)) {
    throw { retryable: false, errorClass: "config", dispatched: false } satisfies ModelCallError;
  }
  if (!options.apiKey) {
    throw { retryable: false, errorClass: "auth", dispatched: false } satisfies ModelCallError;
  }

  const http = adapter.buildRequest(config.providerApiBase, options.apiKey, request);
  if (localSubstitute) localSubstituteCount += 1;
  else liveFetchCount += 1;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), config.providerTimeoutMs);
  let response: Response;
  try {
    response = await (options.fetchImpl ?? fetch)(http.url, {
      method: "POST",
      headers: http.headers,
      body: http.body,
      redirect: "error",
      signal: controller.signal,
    });
  } catch {
    clearTimeout(timer);
    // The request may or may not have reached the provider: treat as dispatched.
    throw { retryable: true, errorClass: "transient", dispatched: true } satisfies ModelCallError;
  }

  let payload: unknown = null;
  try {
    const text = await readBounded(response, config.providerMaxResponseBytes);
    payload = text ? JSON.parse(text) : null;
  } catch (error) {
    clearTimeout(timer);
    if (isModelCallError(error)) throw error;
    if (!response.ok) throw adapter.classifyHttp(response.status, null, response.headers.get("retry-after"));
    throw { retryable: true, errorClass: "transient", dispatched: true } satisfies ModelCallError;
  } finally {
    clearTimeout(timer);
  }
  if (!response.ok) throw adapter.classifyHttp(response.status, payload, response.headers.get("retry-after"));
  if (payload === null) throw { retryable: true, errorClass: "transient", dispatched: true } satisfies ModelCallError;
  return adapter.parseResponse(payload);
}

export const adaptersForTest = { chatCompletionsAdapter };
