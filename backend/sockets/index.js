const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const Conversation = require("../models/conversation-model");

/**
 * Real-time layer (WebSockets via Socket.IO).
 *  - Clients authenticate with their access token in the handshake.
 *  - Every socket joins a private room `user:<id>` used for notifications.
 *  - Chat participants join `conversation:<id>` rooms to receive messages and
 *    typing indicators live.
 */
let io = null;

const init = (httpServer, allowedOrigins) => {
  io = new Server(httpServer, {
    cors: { origin: allowedOrigins, credentials: true },
  });

  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const decoded = jwt.verify(token, process.env.JWT_SECRET);
      socket.data.userId = decoded.userId;
      socket.data.role = decoded.role;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const { userId } = socket.data;
    socket.join(`user:${userId}`);

    socket.on("conversation:join", async (conversationId, ack) => {
      try {
        const ok = await Conversation.exists({ _id: conversationId, participants: userId });
        if (!ok) return ack?.({ ok: false });
        socket.join(`conversation:${conversationId}`);
        ack?.({ ok: true });
      } catch {
        ack?.({ ok: false });
      }
    });

    socket.on("conversation:leave", (conversationId) => socket.leave(`conversation:${conversationId}`));

    socket.on("typing", ({ conversationId, isTyping }) => {
      if (!socket.rooms.has(`conversation:${conversationId}`)) return;
      socket.to(`conversation:${conversationId}`).emit("typing", { conversationId, userId, isTyping });
    });
  });

  return io;
};

/** Emits to a room if the socket server is running (no-op in tests). */
const emitTo = (room, event, payload) => {
  if (io) io.to(room).emit(event, payload);
};

const getIO = () => io;

module.exports = { init, emitTo, getIO };
