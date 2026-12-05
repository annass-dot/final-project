const Notification = require("../models/notification-model");
const User = require("../models/user-model");
const { emitTo } = require("../sockets");
const { enqueue } = require("../jobs/queue");

/**
 * Persists an in-app notification, pushes it live over WebSocket, and
 * optionally queues an e-mail copy as a background job.
 */
const notify = async (userId, { type, title, body, link, email = false }) => {
  const notification = await Notification.create({ user: userId, type, title, body, link });
  emitTo(`user:${userId}`, "notification:new", notification);

  if (email) {
    const user = await User.findById(userId).select("email firstName").lean();
    if (user) {
      enqueue("send-email", {
        to: user.email,
        subject: title,
        html: `<p>Hi ${user.firstName},</p><p>${body || title}</p>`,
      });
    }
  }
  return notification;
};

module.exports = notify;
