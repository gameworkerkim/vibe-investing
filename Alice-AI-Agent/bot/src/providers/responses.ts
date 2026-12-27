// OpenAI-style Responses API, shared by the OpenAI and Grok adapters.
// Grok's shape was verified only for one fixed-input request; the
// instructions/input-array form mirrors OpenAI and is unverified live.
import type { ProviderId } from "../config.ts";
import type { SecretId } from "../secrets.ts";
import type { ModelResult } from "../types.ts";
import { authHeaders, conversationMessages, errorCodeText, finish } from "./shared.ts";
import { classifyByStatus, usageFrom, type ModelCallError, type ProviderAdapter, type ProviderRequest } from "./types.ts";

type ResponsesPayload = {
  status?: string;
  error?: { code?: string; type?: string } | null;
  incomplete_details?: { reason?: string } | null;
  output?: Array<{
    type?: string;
    content?: Array<{ type?: string; text?: string; refusal?: string }>;
  }>;
  usage?: { input_tokens?: unknown; output_tokens?: unknown };
};

export function parseResponsesPayload(payload: unknown): ModelResult {
  const data = (payload ?? {}) as ResponsesPayload;
  const usage = usageFrom(data.usage?.input_tokens, data.usage?.output_tokens);
  if (!Array.isArray(data.output)) {
    throw { retryable: false, errorClass: "invalid", dispatched: true } satisfies ModelCallError;
  }
  let text = "";
  let refusal = "";
  for (const item of data.output) {
    for (const content of item.content ?? []) {
      if (content.type === "output_text" && content.text) text += content.text;
      if (content.type === "refusal" && (content.refusal || content.text)) {
        refusal += content.refusal ?? content.text ?? "";
      }
    }
  }
  const incomplete = data.status === "incomplete" || Boolean(data.incomplete_details);
  return finish(text, refusal, incomplete, usage);
}

export function responsesAdapter(id: ProviderId, secretId: SecretId, extraBody: Record<string, unknown> = {}): ProviderAdapter {
  const body = (request: ProviderRequest): string =>
    JSON.stringify({
      model: request.model,
      store: false,
      stream: false,
      ...(request.outputUnlimited ? {} : { max_output_tokens: request.maxOutputTokens }),
      instructions: request.instructions,
      input: conversationMessages(request),
      tools: [],
      ...extraBody,
    });
  return {
    id,
    secretId,
    buildBody: body,
    buildRequest(apiBase, apiKey, request) {
      return { url: `${apiBase}/responses`, headers: authHeaders(apiKey), body: body(request) };
    },
    parseResponse: parseResponsesPayload,
    classifyHttp(status, payload, retryAfter) {
      return classifyByStatus(status, errorCodeText(payload), retryAfter);
    },
  };
}

export const openaiAdapter = responsesAdapter("openai", "OPENAI_API_KEY", { service_tier: "default" });
export const grokAdapter = responsesAdapter("grok", "XAI_API_KEY");
