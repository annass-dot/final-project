const Notification = require("../models/notification-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { getPagination, paginationMeta } = require("../utils/query-builder");

const getMyNotifications = async (req, res) => {
  const filter = { user: req.userId };
  if (req.query.unread === "true") filter.read = false;
  const { page, limit, skip } = getPagination(req.query, 20, 50);

  const [notifications, total, unread] = await Promise.all([
    Notification.find(filter).sort("-createdAt").skip(skip).limit(limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.userId, read: false }),
  ]);

  respond(res, 200, "Notifications retrieved", {
    notifications,
    unread,
    pagination: paginationMeta(total, page, limit),
  });
};

const markRead = async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.userId }, { read: true }, { new: true });
  if (!n) throw new AppError("Notification not found", 404);
  respond(res, 200, "Notification marked as read", n);
};

const markAllRead = async (req, res) => {
  const result = await Notification.updateMany({ user: req.userId, read: false }, { read: true });
  respond(res, 200, "All notifications marked as read", { updated: result.modifiedCount });
};

module.exports = { getMyNotifications, markRead, markAllRead };
