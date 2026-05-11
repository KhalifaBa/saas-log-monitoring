import { useEffect, useRef, useCallback } from "react";

export type LogEntry = {
  id: number;
  serviceId: number;
  serviceName: string;
  level: string;
  message: string;
  timestamp: string;
  traceId: string | null;
  metadata: Record<string, any> | null;
};

export function useLogStream(onLog: (log: LogEntry) => void) {
  const wsRef = useRef<WebSocket | null>(null);
  const onLogRef = useRef(onLog);
  onLogRef.current = onLog;

  const connect = useCallback(() => {
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const wsUrl = `${protocol}//${window.location.host}/api/ws`;
    
    const ws = new WebSocket(wsUrl);
    wsRef.current = ws;

    ws.onmessage = (event) => {
      try {
        const msg = JSON.parse(event.data);
        if (msg.type === "log:new") {
          onLogRef.current(msg.data);
        }
      } catch (err) {
        console.error("Failed to parse WebSocket message", err);
      }
    };

    ws.onclose = () => {
      // Basic reconnect logic could go here
    };
  }, []);

  useEffect(() => {
    connect();
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [connect]);
}
