import type { LocalConfig } from "./config.ts";
import { SLACK_API_MAX_BYTES, SLACK_API_TIMEOUT_MS, deadline, readBoundedText } from "./http-util.ts";
import { clampRetryAfterSec } from "./providers/types.ts";
import { toSafeSlackText } from "./text.ts";
import type { ErrorClass } from "./types.ts";

export type SlackPostResult =
  | { kind: "sent"; ts: string }
  | { kind: "rejected"; errorClass: ErrorClass; retryAfterSec?: number }
  | { kind: "unknown" };

let slackPostCount = 0;

export function getSlackPostCount(): number {
  return slackPostCount;
}

export function resetSlackPostCount(): void {
  slackPostCount = 0;
}

function classifySlackError(error: string | undefined): ErrorClass {
  const value = (error ?? "").toLowerCase();
  if (value === "invalid_auth" || value === "not_authed" || value === "token_revoked") return "auth";
  if (value === "missing_scope" || value === "not_in_channel" || value === "channel_not_found") {
    return "permission";
  }
  if (value === "ratelimited" || value === "rate_limited") return "rate_limit";
  if (value === "fatal_error" || value === "internal_error" || value === "request_timeout") {
    return "transient";
  }
  return "invalid";
}

// Replies are posted as escaped text so model output can never ping anyone.
// The one exception is a handoff relay: when the caller says the reply came
// from a `!handoff` command (allowLeadingMention), a leading mention of a bot
// listed in HANDOFF_TARGETS keeps that single mention live, so the other bot
// receives an app_mention. Everything after it is still escaped. The decision
// is made from the job's provenance, never from the text itself: otherwise a
// model reply that merely starts with "<@bot>" would relay to another bot and
// two bots could drive each other until their daily caps.
const LEADING_MENTION = /^<@([UWB][A-Z0-9]{2,31})>(?=\s|$)/;

export function renderSlackText(text: string, config: LocalConfig, allowLeadingMention = false): string {
  const lead = allowLeadingMention ? text.match(LEADING_MENTION) : null;
  if (lead) {
    const id = lead[1];
    const allowed = [...config.handoffTargets.values()].includes(id);
    if (allowed) {
      const prefix = `<@${id}>`;
      return prefix + toSafeSlackText(text.slice(prefix.length), Math.max(1, config.maxSlackChars - prefix.length));
    }
  }
  return toSafeSlackText(text, config.maxSlackChars);
}

export async function postThreadReply(options: {
  config: LocalConfig;
  botToken: string;
  channelId: string;
  /** Omitted for a message that starts its own thread (alerts, declarations). */
  rootTs?: string;
  text: string;
  /** True only for a reply produced by the `!handoff` command (see renderSlackText). */
  allowLeadingMention?: boolean;
}): Promise<SlackPostResult> {
  if (!options.config.slackPost) {
    return { kind: "rejected", errorClass: "config" };
  }
  if (!options.botToken) {
    return { kind: "rejected", errorClass: "auth" };
  }

  slackPostCount += 1;
  const safeText = renderSlackText(options.text, options.config, options.allowLeadingMention === true);
  let response: Response;
  const timer = deadline(SLACK_API_TIMEOUT_MS);
  try {
    response = await fetch(`${options.config.slackApiBase}/chat.postMessage`, {
      method: "POST",
      headers: {
        authorization: `Bearer ${options.botToken}`,
        "content-type": "application/json; charset=utf-8",
      },
      body: JSON.stringify({
        channel: options.channelId,
        thread_ts: options.rootTs,
        text: safeText,
        reply_broadcast: false,
        unfurl_links: false,
        unfurl_media: false,
        link_names: false,
      }),
      redirect: "error",
      signal: timer.signal,
    });
  } catch {
    timer.clear();
    // Timeout or network failure after dispatch: Slack may or may not have posted.
    return { kind: "unknown" };
  }

  if (response.status === 429) {
    timer.clear();
    await response.body?.cancel().catch(() => undefined);
    const retryAfter = Number(response.headers.get("retry-after") ?? "1");
    return {
      kind: "rejected",
      errorClass: "rate_limit",
      retryAfterSec: clampRetryAfterSec(retryAfter),
    };
  }

  let payload: { ok?: boolean; ts?: string; error?: string } | null = null;
  try {
    const text = await readBoundedText(response, SLACK_API_MAX_BYTES);
    if (text === null) throw new Error("too_large");
    payload = JSON.parse(text) as { ok?: boolean; ts?: string; error?: string };
  } catch {
    return response.ok ? { kind: "unknown" } : { kind: "rejected", errorClass: "transient" };
  } finally {
    timer.clear();
  }

  if (!response.ok && response.status >= 500) {
    return { kind: "rejected", errorClass: "transient" };
  }
  if (!payload?.ok || typeof payload.ts !== "string" || payload.ts.length === 0) {
    return { kind: "rejected", errorClass: classifySlackError(payload?.error) };
  }
  return { kind: "sent", ts: payload.ts };
}
