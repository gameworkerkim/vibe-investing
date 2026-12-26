import { allowlistsReady, type LocalConfig } from "./config.ts";
import { extractQuestion, isLeadingBotMention } from "./text.ts";
import type { QueueJob } from "./types.ts";
import { isCommandText } from "./commands.ts";

export type SlackEnvelope = {
  type?: string;
  challenge?: string;
  team_id?: string;
  api_app_id?: string;
  event_id?: string;
  event?: {
    type?: string;
    subtype?: string;
    user?: string;
    bot_id?: string;
    text?: string;
    ts?: string;
    thread_ts?: string;
    channel?: string;
    edited?: unknown;
  };
};

export type ParsedSlackRequest =
  | { kind: "challenge"; challenge: string }
  | { kind: "ignore"; reason: IgnoreReason }
  | { kind: "job"; job: QueueJob }
  | { kind: "invalid" };

// Why a payload was ignored. Reasons name a check, never message content.
export type IgnoreReason =
  | "not_event_callback"
  | "not_app_mention"
  | "allowlists_not_ready"
  | "team_mismatch"
  | "app_mismatch"
  | "channel_not_allowed"
  | "user_missing_or_self"
  | "bot_author_not_accepted"
  | "user_not_allowed"
  | "edited_or_changed"
  | "bot_message_subtype"
  | "bad_text_or_ts"
  | "bad_thread_ts"
  | "not_leading_mention"
  | "bad_event_id"
  | "text_too_long"
  | "bot_command_refused";

const ignore = (reason: IgnoreReason): ParsedSlackRequest => ({ kind: "ignore", reason });

const EVENT_ID = /^Ev[A-Za-z0-9]{1,64}$/;
const SLACK_TS = /^[0-9]{1,20}\.[0-9]{1,6}$/;

// Parses an already-decoded Events API payload (HTTP body or Socket Mode
// envelope payload). Anything that is not an exact, allowlisted mention of this
// bot is "ignore"; the caller acknowledges it without storing.
export function parseSlackEvent(payload: unknown, config: LocalConfig): ParsedSlackRequest {
  if (!payload || typeof payload !== "object") return { kind: "invalid" };
  const envelope = payload as SlackEnvelope;

  if (envelope.type === "url_verification") {
    if (typeof envelope.challenge !== "string" || envelope.challenge.length === 0) {
      return { kind: "invalid" };
    }
    return { kind: "challenge", challenge: envelope.challenge };
  }

  if (envelope.type !== "event_callback" || !envelope.event) return ignore("not_event_callback");

  const event = envelope.event;
  if (event.type !== "app_mention") return ignore("not_app_mention");
  if (!allowlistsReady(config)) return ignore("allowlists_not_ready");
  if (envelope.team_id !== config.teamId) return ignore("team_mismatch");
  if (envelope.api_app_id !== config.appId) return ignore("app_mismatch");
  if (!event.channel || !config.allowedChannels.has(event.channel)) return ignore("channel_not_allowed");
  if (!event.user || event.user === config.botUserId) return ignore("user_missing_or_self");
  // A message authored by another Alice bot is accepted only when its bot_id is
  // allowlisted for handoff; such messages may never carry a command, so two
  // bots cannot drive each other in a loop.
  const fromAcceptedBot = typeof event.bot_id === "string" && config.handoffAcceptBotIds.has(event.bot_id);
  if (event.bot_id && !fromAcceptedBot) return ignore("bot_author_not_accepted");
  if (!fromAcceptedBot && !config.allowedUsers.has(event.user)) return ignore("user_not_allowed");
  if (event.subtype === "message_changed" || event.edited) return ignore("edited_or_changed");
  if (event.subtype === "bot_message" && !fromAcceptedBot) return ignore("bot_message_subtype");
  if (typeof event.text !== "string" || typeof event.ts !== "string" || !SLACK_TS.test(event.ts)) {
    return ignore("bad_text_or_ts");
  }
  if (event.thread_ts !== undefined && (typeof event.thread_ts !== "string" || !SLACK_TS.test(event.thread_ts))) {
    return ignore("bad_thread_ts");
  }
  if (!isLeadingBotMention(event.text, config.botUserId)) return ignore("not_leading_mention");
  if (typeof envelope.event_id !== "string" || !EVENT_ID.test(envelope.event_id)) return ignore("bad_event_id");
  if (event.text.length > 40000) return ignore("text_too_long");

  const question = extractQuestion(event.text, config.botUserId);
  if (fromAcceptedBot && isCommandText(question)) return ignore("bot_command_refused");

  const rootTs = event.thread_ts && event.thread_ts.length > 0 ? event.thread_ts : event.ts;
  return {
    kind: "job",
    job: {
      teamId: envelope.team_id,
      eventId: envelope.event_id,
      channelId: event.channel,
      userId: event.user,
      rootTs,
      eventTs: event.ts,
      question,
    },
  };
}

export function parseSlackPayload(raw: string, config: LocalConfig): ParsedSlackRequest {
  let payload: unknown;
  try {
    payload = JSON.parse(raw);
  } catch {
    return { kind: "invalid" };
  }
  return parseSlackEvent(payload, config);
}
