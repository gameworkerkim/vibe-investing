import { logEvent } from "./log.ts";
import { setSetting } from "./store.ts";
import type { RuntimeState } from "./engine.ts";

export function setBotEnabled(state: RuntimeState, enabled: boolean): void {
  state.botEnabled = enabled;
  setSetting(state.db, "bot_enabled", enabled ? "true" : "false");
  logEvent(enabled ? "bot_enabled" : "bot_disabled", { status: enabled ? "on" : "off" });
}
