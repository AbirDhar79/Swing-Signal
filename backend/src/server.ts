import http from "http";
import { app } from "./app";
import { config } from "./config";
import { startActionableEventsSubscriber } from "./redis/subscriber";
import { initWebSocketServer } from "./websocket/wsServer";

const server = http.createServer(app);

initWebSocketServer(server);
startActionableEventsSubscriber();

server.listen(config.port, () => {
  console.log(`[server] listening on http://localhost:${config.port} (WebSocket at /ws)`);
});
