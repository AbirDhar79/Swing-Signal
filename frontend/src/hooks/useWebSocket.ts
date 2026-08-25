import { useEffect, useRef, useState } from "react";

export interface WsMessage<T = unknown> {
  type: string;
  payload: T;
}

const WS_URL = import.meta.env.VITE_WS_URL ?? "ws://localhost:4000/ws";

/** Connects to the backend's WebSocket signal stream and auto-reconnects
 * with backoff. Consumers read the latest message via `lastMessage`. */
export function useWebSocket() {
  const [connected, setConnected] = useState(false);
  const [lastMessage, setLastMessage] = useState<WsMessage | null>(null);
  const reconnectAttempt = useRef(0);

  useEffect(() => {
    let socket: WebSocket;
    let closedByEffect = false;
    let reconnectTimer: ReturnType<typeof setTimeout>;

    const connect = () => {
      socket = new WebSocket(WS_URL);

      socket.onopen = () => {
        setConnected(true);
        reconnectAttempt.current = 0;
      };

      socket.onmessage = (event) => {
        try {
          setLastMessage(JSON.parse(event.data));
        } catch {
          // ignore malformed frames
        }
      };

      socket.onclose = () => {
        setConnected(false);
        if (closedByEffect) return;
        const delay = Math.min(1000 * 2 ** reconnectAttempt.current, 15000);
        reconnectAttempt.current += 1;
        reconnectTimer = setTimeout(connect, delay);
      };

      socket.onerror = () => socket.close();
    };

    connect();

    return () => {
      closedByEffect = true;
      clearTimeout(reconnectTimer);
      socket?.close();
    };
  }, []);

  return { connected, lastMessage };
}
