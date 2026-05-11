import { WebSocketServer, WebSocket } from "ws";
import { IncomingMessage, Server } from "http";
import { logger } from "./logger";

let wss: WebSocketServer | null = null;

export function initWebSocketServer(server: Server): void {
  wss = new WebSocketServer({ server, path: "/api/ws" });

  wss.on("connection", (socket: WebSocket, req: IncomingMessage) => {
    logger.info({ url: req.url }, "WebSocket client connected");
    socket.on("close", () => {
      logger.info("WebSocket client disconnected");
    });
    socket.on("error", (err) => {
      logger.error({ err }, "WebSocket error");
    });
  });

  logger.info("WebSocket server initialized on /api/ws");
}

export function broadcastLog(log: object): void {
  if (!wss) return;
  const payload = JSON.stringify({ type: "log:new", data: log });
  wss.clients.forEach((client) => {
    if (client.readyState === WebSocket.OPEN) {
      client.send(payload);
    }
  });
}
