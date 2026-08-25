import { createContext, ReactNode, useContext } from "react";
import { useWebSocket, WsMessage } from "../hooks/useWebSocket";

interface WebSocketContextValue {
  connected: boolean;
  lastMessage: WsMessage | null;
}

const WebSocketContext = createContext<WebSocketContextValue>({ connected: false, lastMessage: null });

export function WebSocketProvider({ children }: { children: ReactNode }) {
  const { connected, lastMessage } = useWebSocket();
  return <WebSocketContext.Provider value={{ connected, lastMessage }}>{children}</WebSocketContext.Provider>;
}

export function useSignalStream() {
  return useContext(WebSocketContext);
}
