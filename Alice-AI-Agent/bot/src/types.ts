export type JobStatus =
  | "queued"
  | "processing"
  | "generated"
  | "posting"
  | "sent"
  | "retryable"
  | "failed"
  | "unknown"
  | "skipped";

export type QueueJob = {
  teamId: string;
  eventId: string;
  channelId: string;
  userId: string;
  rootTs: string;
  eventTs: string;
  question: string;
};

export type Turn = {
  userText: string;
  assistantText: string;
};

export type ModelResult =
  | { kind: "text"; text: string; inputTokens: number; outputTokens: number; usageKnown: boolean }
  | { kind: "refusal"; text: string; inputTokens: number; outputTokens: number; usageKnown: boolean }
  | { kind: "incomplete"; text: string; inputTokens: number; outputTokens: number; usageKnown: boolean }
  | { kind: "empty"; inputTokens: number; outputTokens: number; usageKnown: boolean };

export type ErrorClass =
  | "auth"
  | "permission"
  | "balance"
  | "rate_limit"
  | "transient"
  | "invalid"
  | "unknown"
  | "config"
  | "budget"
  | "disabled";
