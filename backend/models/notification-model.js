const mongoose = require("mongoose");

const TYPES = [
  "listing-approved",
  "listing-rejected",
  "listing-sold",
  "new-message",
  "new-review",
  "report-resolved",
  "listing-reminder",
  "system",
];

const notificationSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    type: { type: String, enum: TYPES, required: true },
    title: { type: String, required: true, maxlength: 120 },
    body: { type: String, maxlength: 500 },
    link: { type: String, maxlength: 200 },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

notificationSchema.index({ user: 1, read: 1, createdAt: -1 });
// notifications older than 90 days are removed automatically by MongoDB
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

const Notification = mongoose.model("Notification", notificationSchema);

module.exports = Notification;
module.exports.TYPES = TYPES;
