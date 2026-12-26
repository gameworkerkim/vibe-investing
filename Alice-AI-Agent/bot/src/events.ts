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
  | { kind: "ignore" }
  | { kind: "job"; job: QueueJob }
  | { kind: "invalid" };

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

  if (envelope.type !== "event_callback" || !envelope.event) {
    return { kind: "ignore" };
  }

  const event = envelope.event;
  if (event.type !== "app_mention") return { kind: "ignore" };
  if (!allowlistsReady(config)) return { kind: "ignore" };
  if (envelope.team_id !== config.teamId) return { kind: "ignore" };
  if (envelope.api_app_id !== config.appId) return { kind: "ignore" };
  if (!event.channel || !config.allowedChannels.has(event.channel)) return { kind: "ignore" };
  if (!event.user || event.user === config.botUserId) return { kind: "ignore" };
  // A message authored by another Alice bot is accepted only when its bot_id is
  // allowlisted for handoff; such messages may never carry a command, so two
  // bots cannot drive each other in a loop.
  const fromAcceptedBot = typeof event.bot_id === "string" && config.handoffAcceptBotIds.has(event.bot_id);
  if (event.bot_id && !fromAcceptedBot) return { kind: "ignore" };
  if (!fromAcceptedBot && !config.allowedUsers.has(event.user)) return { kind: "ignore" };
  if (event.subtype === "message_changed" || event.edited) return { kind: "ignore" };
  if (event.subtype === "bot_message" && !fromAcceptedBot) return { kind: "ignore" };
  if (typeof event.text !== "string" || typeof event.ts !== "string" || !SLACK_TS.test(event.ts)) {
    return { kind: "ignore" };
  }
  if (event.thread_ts !== undefined && (typeof event.thread_ts !== "string" || !SLACK_TS.test(event.thread_ts))) {
    return { kind: "ignore" };
  }
  if (!isLeadingBotMention(event.text, config.botUserId)) return { kind: "ignore" };
  if (typeof envelope.event_id !== "string" || !EVENT_ID.test(envelope.event_id)) return { kind: "ignore" };
  if (event.text.length > 40000) return { kind: "ignore" };

  const question = extractQuestion(event.text, config.botUserId);
  if (fromAcceptedBot && isCommandText(question)) return { kind: "ignore" };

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
