// Anthropic Messages API. Authorization: Bearer is the documented primary
// header; x-api-key is the legacy fallback. One of the two is sent, never both.
import type { ModelResult } from "../types.ts";
import { authHeaders, conversationMessages, errorCodeText, finish } from "./shared.ts";
import { classifyByStatus, usageFrom, type ModelCallError, type ProviderAdapter, type ProviderRequest } from "./types.ts";

export const ANTHROPIC_VERSION = "2026-10-21";

type ClaudePayload = {
  type?: string;
  role?: string;
  stop_reason?: string | null;
  content?: Array<{ type?: string; text?: string }>;
  usage?: { input_tokens?: unknown; output_tokens?: unknown };
  error?: { type?: string; message?: string };
};

function body(request: ProviderRequest): string {
  return JSON.stringify({
    model: request.model,
    max_tokens: request.maxOutputTokens,
    system: request.instructions,
    messages: conversationMessages(request),
    stream: false,
  });
}

export const claudeAdapter: ProviderAdapter = {
  id: "claude",
  secretId: "ANTHROPIC_API_KEY",
  buildBody: body,
  buildRequest(apiBase, apiKey, request) {
    return {
      url: `${apiBase}/messages`,
      headers: authHeaders(apiKey, { "anthropic-version": ANTHROPIC_VERSION }),
      body: body(request),
    };
  },
  parseResponse(payload: unknown): ModelResult {
    const data = (payload ?? {}) as ClaudePayload;
    const usage = usageFrom(data.usage?.input_tokens, data.usage?.output_tokens);
    if (data.type !== "message" || data.role !== "assistant" || !Array.isArray(data.content)) {
      throw { retryable: false, errorClass: "invalid", dispatched: true } satisfies ModelCallError;
    }
    let text = "";
    for (const block of data.content) {
      if (block?.type === "text" && typeof block.text === "string") text += block.text;
    }
    const refusal = data.stop_reason === "refusal" ? text || "refusal" : "";
    const incomplete = data.stop_reason === "max_tokens";
    return finish(text, refusal, incomplete, usage);
  },
  classifyHttp(status, payload, retryAfter) {
    const code = errorCodeText(payload);
    if (status === 529 || code.includes("overloaded")) {
      return { retryable: true, errorClass: "transient", dispatched: true };
    }
    return classifyByStatus(status, code, retryAfter);
  },
};
