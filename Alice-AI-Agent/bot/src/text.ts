const BOT_MENTION = /^<@([A-Z0-9]+)(?:\|[^>]+)?>$/;

export function firstToken(text: string): string {
  const trimmed = text.trimStart();
  if (!trimmed) return "";
  const match = trimmed.match(/^\S+/);
  return match?.[0] ?? "";
}

export function isLeadingBotMention(text: string, botUserId: string): boolean {
  const token = firstToken(text);
  const match = token.match(BOT_MENTION);
  return match?.[1] === botUserId;
}

export function extractQuestion(text: string, botUserId: string): string {
  const trimmed = text.trimStart();
  const token = firstToken(trimmed);
  const match = token.match(BOT_MENTION);
  if (!match || match[1] !== botUserId) return trimmed.trim();
  return trimmed.slice(token.length).trim();
}

export function toSafeSlackText(input: string, maxChars: number): string {
  let text = input.replace(/\r\n/g, "\n").replace(/\u0000/g, "");
  text = text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  text = text.replace(/@(channel|here|everyone)/gi, "＠$1");
  if (text.length > maxChars) {
    text = `${text.slice(0, Math.max(0, maxChars - 1))}…`;
  }
  return text;
}

export function kstDate(nowMs: number): string {
  return new Date(nowMs + 9 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function utf8Bytes(text: string): number {
  return new TextEncoder().encode(text).length;
}
