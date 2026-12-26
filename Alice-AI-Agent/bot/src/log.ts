export type LogFields = {
  eventId?: string;
  status?: string;
  latencyMs?: number;
  inputTokens?: number;
  outputTokens?: number;
  errorClass?: string;
  queue?: string;
};

const SECRET_PATTERN = /(xoxb-|xoxp-|xapp-|sk-ant-|sk-or-|sk-|xai-|Bearer\s+)[A-Za-z0-9._-]+/gi;

export function redact(text: string): string {
  return text.replace(SECRET_PATTERN, "[redacted]");
}

export function logEvent(message: string, fields: LogFields = {}): void {
  const payload: Record<string, string | number> = { message: redact(message) };
  if (fields.eventId) payload.eventId = fields.eventId;
  if (fields.status) payload.status = fields.status;
  if (fields.latencyMs !== undefined) payload.latencyMs = fields.latencyMs;
  if (fields.inputTokens !== undefined) payload.inputTokens = fields.inputTokens;
  if (fields.outputTokens !== undefined) payload.outputTokens = fields.outputTokens;
  if (fields.errorClass) payload.errorClass = fields.errorClass;
  if (fields.queue) payload.queue = fields.queue;
  console.log(JSON.stringify(payload));
}
