import type { ProviderId } from "../config.ts";
import type { SecretId } from "../secrets.ts";
import type { ErrorClass, ModelResult, Turn } from "../types.ts";

export type ProviderRequest = {
  model: string;
  instructions: string;
  turns: Turn[];
  question: string;
  noPriorContext: boolean;
  maxOutputTokens: number;
  // True: adapters whose API treats the ceiling as optional leave it out.
  outputUnlimited?: boolean;
};

export type HttpRequest = {
  url: string;
  headers: Record<string, string>;
  body: string;
};

export type ModelCallError = {
  retryable: boolean;
  errorClass: ErrorClass;
  retryAfterSec?: number;
  dispatched: boolean;
};

export type ChatMessage = { role: "user" | "assistant"; content: string };

export type ProviderAdapter = {
  id: ProviderId;
  secretId: SecretId;
  // Builds the HTTP call. The body never contains the key; headers do.
  buildRequest(apiBase: string, apiKey: string, request: ProviderRequest): HttpRequest;
  // Builds the body only, for the budget's byte-based input bound.
  buildBody(request: ProviderRequest): string;
  parseResponse(payload: unknown): ModelResult;
  classifyHttp(status: number, payload: unknown, retryAfterHeader: string | null): ModelCallError;
};

export function isModelCallError(value: unknown): value is ModelCallError {
  return Boolean(
    value && typeof value === "object" && "retryable" in value && "errorClass" in value && "dispatched" in value,
  );
}

export function usageFrom(input: unknown, output: unknown): { inputTokens: number; outputTokens: number; usageKnown: boolean } {
  const usageKnown =
    Number.isSafeInteger(input) && Number.isSafeInteger(output) && (input as number) >= 0 && (output as number) >= 0;
  return {
    inputTokens: usageKnown ? (input as number) : 0,
    outputTokens: usageKnown ? (output as number) : 0,
    usageKnown,
  };
}

// A provider, or anything between us and it, may send an absurd Retry-After.
// The bot's single worker sleeps or requeues on this value, so it is capped:
// an unclamped header could park the whole bot for hours.
export const MAX_RETRY_AFTER_SEC = 60;

export function clampRetryAfterSec(seconds: number): number {
  if (Number.isNaN(seconds) || seconds <= 0) return 1;
  return Math.min(MAX_RETRY_AFTER_SEC, Math.max(1, Math.ceil(seconds)));
}

export function retryAfterSeconds(header: string | null): number | undefined {
  if (!header) return undefined;
  const parsed = Number(header);
  return Number.isFinite(parsed) && parsed > 0 ? clampRetryAfterSec(parsed) : undefined;
}

export function classifyByStatus(
  status: number,
  codeText: string,
  retryAfterHeader: string | null,
): ModelCallError {
  const code = codeText.toLowerCase();
  if (status === 401) return { retryable: false, errorClass: "auth", dispatched: true };
  if (status === 403) return { retryable: false, errorClass: "permission", dispatched: true };
  if (status === 402 || code.includes("insufficient_quota") || code.includes("billing") || code.includes("credit")) {
    return { retryable: false, errorClass: "balance", dispatched: true };
  }
  if (status === 429) {
    return { retryable: true, errorClass: "rate_limit", dispatched: true, retryAfterSec: retryAfterSeconds(retryAfterHeader) };
  }
  if (status === 408 || status >= 500) return { retryable: true, errorClass: "transient", dispatched: true };
  return { retryable: false, errorClass: "invalid", dispatched: true };
}
