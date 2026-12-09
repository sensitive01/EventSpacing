import { Server as HttpServer } from "http";
import { Server as SocketIOServer } from "socket.io";
import { config } from "./env";

let ioInstance: SocketIOServer | null = null;

export function initSocketServer(httpServer: HttpServer): SocketIOServer {
  ioInstance = new SocketIOServer(httpServer, {
    cors: {
      origin: config.corsOrigins,
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
      credentials: true,
    },
  });

  ioInstance.on("connection", (socket) => {
    socket.on("join_group", (inviteCode: string) => {
      const code = String(inviteCode || "").trim();
      if (code) {
        socket.join(`group:${code}`);
      }
    });

    socket.on("leave_group", (inviteCode: string) => {
      const code = String(inviteCode || "").trim();
      if (code) {
        socket.leave(`group:${code}`);
      }
    });
  });

  return ioInstance;
}

export function emitGroupEvent(
  inviteCode: string,
  eventName: string,
  payload: unknown
): void {
  if (!ioInstance || !inviteCode) return;
  ioInstance.to(`group:${inviteCode}`).emit(eventName, payload);
}
