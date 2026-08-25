import { ActionableEventMessage } from "../types";
import { handleActionableEvent } from "../services/signals/signalPipeline";
import { ACTIONABLE_EVENTS_CHANNEL, redisSubscriber } from "./client";

export function startActionableEventsSubscriber(): void {
  redisSubscriber.subscribe(ACTIONABLE_EVENTS_CHANNEL, (err) => {
    if (err) {
      console.error("[redis] failed to subscribe to actionable_events", err);
      return;
    }
    console.log(`[redis] subscribed to ${ACTIONABLE_EVENTS_CHANNEL}`);
  });

  redisSubscriber.on("message", (channel, raw) => {
    if (channel !== ACTIONABLE_EVENTS_CHANNEL) return;
    try {
      const message = JSON.parse(raw) as ActionableEventMessage;
      handleActionableEvent(message).catch((err) => {
        console.error("[signals] failed to handle actionable event", err);
      });
    } catch (err) {
      console.error("[redis] failed to parse actionable event message", err);
    }
  });
}
