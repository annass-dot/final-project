const mongoose = require("mongoose");
const Conversation = require("../models/conversation-model");
const Message = require("../models/message-model");
const Car = require("../models/car-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { getPagination, paginationMeta } = require("../utils/query-builder");
const { emitTo } = require("../sockets");
const notify = require("../services/notify");

const loadParticipantConversation = async (req) => {
  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.userId });
  if (!conversation) throw new AppError("Conversation not found", 404);
  return conversation;
};

/** Opens (or returns the existing) chat between the current user and a listing's seller. */
const startConversation = async (req, res) => {
  const car = await Car.findOne({ _id: req.body.carId, status: { $in: ["active", "sold"] } }).select("owner title");
  if (!car) throw new AppError("Car not found", 404);
  if (car.owner.toString() === req.userId) throw new AppError("You cannot message yourself", 400);

  let conversation = await Conversation.findOne({ car: car._id, buyer: req.userId });
  let statusCode = 200;
  if (!conversation) {
    conversation = await Conversation.create({
      car: car._id,
      buyer: req.userId,
      seller: car.owner,
      participants: [req.userId, car.owner],
    });
    await Car.updateOne({ _id: car._id }, { $inc: { inquiries: 1 } });
    statusCode = 201;
  }

  await conversation.populate([
    { path: "car", select: "title brand model images price" },
    { path: "buyer seller", select: "firstName lastName imageUrl" },
  ]);
  respond(res, statusCode, "Conversation ready", conversation);
};

const getMyConversations = async (req, res) => {
  const conversations = await Conversation.find({ participants: req.userId })
    .sort("-updatedAt")
    .populate("car", "title brand model images price")
    .populate("buyer seller", "firstName lastName imageUrl")
    .lean();

  // unread counts per conversation in one aggregation
  const me = new mongoose.Types.ObjectId(String(req.userId));
  const unread = await Message.aggregate([
    {
      $match: {
        conversation: { $in: conversations.map((c) => c._id) },
        readBy: { $ne: me },
      },
    },
    { $group: { _id: "$conversation", count: { $sum: 1 } } },
  ]);
  const unreadMap = Object.fromEntries(unread.map((u) => [u._id.toString(), u.count]));

  respond(
    res,
    200,
    "Conversations retrieved",
    conversations.map((c) => ({ ...c, unread: unreadMap[c._id.toString()] || 0 }))
  );
};

const getMessages = async (req, res) => {
  const conversation = await loadParticipantConversation(req);
  const { page, limit, skip } = getPagination(req.query, 30, 100);

  const [messages, total] = await Promise.all([
    Message.find({ conversation: conversation._id }).sort("-createdAt").skip(skip).limit(limit).lean(),
    Message.countDocuments({ conversation: conversation._id }),
  ]);

  // mark everything as read by the current user
  await Message.updateMany(
    { conversation: conversation._id, readBy: { $ne: req.userId } },
    { $addToSet: { readBy: req.userId } }
  );

  respond(res, 200, "Messages retrieved", {
    messages: messages.reverse(),
    pagination: paginationMeta(total, page, limit),
  });
};

/** Persists a chat message and pushes it to both participants in real time. */
const sendMessage = async (req, res) => {
  const conversation = await loadParticipantConversation(req);

  const message = await Message.create({
    conversation: conversation._id,
    sender: req.userId,
    body: req.body.body,
    readBy: [req.userId],
  });

  conversation.lastMessage = { body: message.body.slice(0, 120), sender: req.userId, at: message.createdAt };
  await conversation.save();

  emitTo(`conversation:${conversation._id}`, "message:new", message);

  const recipient = conversation.participants.find((p) => p.toString() !== req.userId);
  await notify(recipient, {
    type: "new-message",
    title: "New message",
    body: message.body.slice(0, 120),
    link: `/dashboard/messages/${conversation._id}`,
  });

  respond(res, 201, "Message sent", message);
};

module.exports = { startConversation, getMyConversations, getMessages, sendMessage };
