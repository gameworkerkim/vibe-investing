import { MSG_NO_PRIOR_CHANNEL } from "../messages.ts";
import type { ModelResult } from "../types.ts";
import type { ChatMessage, ProviderRequest } from "./types.ts";

export function conversationMessages(request: ProviderRequest): ChatMessage[] {
  const messages: ChatMessage[] = [];
  if (request.noPriorContext) messages.push({ role: "user", content: MSG_NO_PRIOR_CHANNEL });
  for (const turn of request.turns) {
    messages.push({ role: "user", content: turn.userText });
    messages.push({ role: "assistant", content: turn.assistantText });
  }
  messages.push({ role: "user", content: request.question });
  return messages;
}

export function authHeaders(apiKey: string, extra: Record<string, string> = {}): Record<string, string> {
  return {
    authorization: `Bearer ${apiKey}`,
    "content-type": "application/json",
    ...extra,
  };
}

export function errorCodeText(payload: unknown): string {
  const error = (payload as { error?: { code?: unknown; type?: unknown; message?: unknown } } | null)?.error;
  if (!error || typeof error !== "object") return "";
  return [error.code, error.type, error.message]
    .filter((value): value is string => typeof value === "string")
    .join(" ");
}

export function finish(
  text: string,
  refusal: string,
  incomplete: boolean,
  usage: { inputTokens: number; outputTokens: number; usageKnown: boolean },
): ModelResult {
  if (refusal.trim()) return { kind: "refusal", text: refusal.trim(), ...usage };
  if (incomplete) return { kind: "incomplete", text: text.trim(), ...usage };
  if (!text.trim()) return { kind: "empty", ...usage };
  return { kind: "text", text: text.trim(), ...usage };
}
