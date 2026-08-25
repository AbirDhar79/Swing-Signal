import { Server as HttpServer } from "http";
import { WebSocket, WebSocketServer } from "ws";

let wss: WebSocketServer | null = null;

export function initWebSocketServer(httpServer: HttpServer): void {
  wss = new WebSocketServer({ server: httpServer, path: "/ws" });

  wss.on("connection", (socket) => {
    console.log("[ws] client connected");
    socket.send(JSON.stringify({ type: "connected", message: "Signal stream connected" }));

    socket.on("close", () => console.log("[ws] client disconnected"));
  });

  console.log("[ws] WebSocket server listening on /ws");
}

export function broadcast(type: string, payload: unknown): void {
  if (!wss) return;
  const message = JSON.stringify({ type, payload });
  for (const client of wss.clients) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(message);
    }
  }
}
