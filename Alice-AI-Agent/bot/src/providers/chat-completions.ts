// OpenAI-compatible chat/completions, used by OpenGateway and OpenRouter.
import type { ProviderId } from "../config.ts";
import type { SecretId } from "../secrets.ts";
import type { ModelResult } from "../types.ts";
import { authHeaders, conversationMessages, errorCodeText, finish } from "./shared.ts";
import { classifyByStatus, usageFrom, type ModelCallError, type ProviderAdapter, type ProviderRequest } from "./types.ts";

type ChatPayload = {
  choices?: Array<{
    finish_reason?: string | null;
    message?: { role?: string; content?: string | Array<{ type?: string; text?: string }> | null; refusal?: string | null };
  }>;
  usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
  error?: { code?: unknown; type?: unknown; message?: unknown };
};

export function parseChatCompletionsPayload(payload: unknown): ModelResult {
  const data = (payload ?? {}) as ChatPayload;
  const usage = usageFrom(data.usage?.prompt_tokens, data.usage?.completion_tokens);
  if (!Array.isArray(data.choices) || data.choices.length < 1) {
    throw { retryable: false, errorClass: "invalid", dispatched: true } satisfies ModelCallError;
  }
  const choice = data.choices[0]!;
  const raw = choice.message?.content;
  let text = "";
  if (typeof raw === "string") text = raw;
  else if (Array.isArray(raw)) {
    for (const part of raw) if (part?.type === "text" && typeof part.text === "string") text += part.text;
  }
  const refusal =
    typeof choice.message?.refusal === "string" && choice.message.refusal
      ? choice.message.refusal
      : choice.finish_reason === "content_filter"
        ? text || "content_filter"
        : "";
  const incomplete = choice.finish_reason === "length";
  return finish(text, refusal, incomplete, usage);
}

export function chatCompletionsAdapter(
  id: ProviderId,
  secretId: SecretId,
  extraBody: Record<string, unknown> = {},
  extraHeaders: Record<string, string> = {},
): ProviderAdapter {
  const body = (request: ProviderRequest): string =>
    JSON.stringify({
      model: request.model,
      stream: false,
      ...(request.outputUnlimited ? {} : { max_tokens: request.maxOutputTokens }),
      messages: [{ role: "system", content: request.instructions }, ...conversationMessages(request)],
      ...extraBody,
    });
  return {
    id,
    secretId,
    buildBody: body,
    buildRequest(apiBase, apiKey, request) {
      return { url: `${apiBase}/chat/completions`, headers: authHeaders(apiKey, extraHeaders), body: body(request) };
    },
    parseResponse: parseChatCompletionsPayload,
    classifyHttp(status, payload, retryAfter) {
      return classifyByStatus(status, errorCodeText(payload), retryAfter);
    },
  };
}

export const opengatewayAdapter = chatCompletionsAdapter("opengateway", "OPENGATEWAY_API_KEY");
// Provider fallback inside OpenRouter is disabled: a directly addressed bot
// must not be silently served by a different upstream.
export const openrouterAdapter = chatCompletionsAdapter("openrouter", "OPENROUTER_API_KEY", {
  provider: { allow_fallbacks: false },
});
