import Redis from "ioredis";
import { config } from "../config";

export const ACTIONABLE_EVENTS_CHANNEL = "actionable_events";

export const redisPublisher = new Redis(config.redisUrl);
export const redisSubscriber = new Redis(config.redisUrl);

redisPublisher.on("error", (err) => console.error("[redis] publisher error", err));
redisSubscriber.on("error", (err) => console.error("[redis] subscriber error", err));
