const mongoose = require("mongoose");

/** A buyer's rating of a seller, tied to the listing they enquired about. */
const reviewSchema = new mongoose.Schema(
  {
    seller: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    reviewer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    car: { type: mongoose.Schema.Types.ObjectId, ref: "Car", required: true },
    rating: {
      type: Number,
      required: [true, "Rating is required"],
      min: [1, "Rating must be between 1 and 5"],
      max: [5, "Rating must be between 1 and 5"],
    },
    comment: { type: String, trim: true, maxlength: [500, "Comment must be at most 500 characters"] },
  },
  { timestamps: true }
);

reviewSchema.index({ seller: 1, createdAt: -1 });
reviewSchema.index({ reviewer: 1, car: 1 }, { unique: true });

/** Average rating of a seller, computed with an aggregation pipeline. */
reviewSchema.statics.sellerSummary = async function (sellerId) {
  const [row] = await this.aggregate([
    { $match: { seller: new mongoose.Types.ObjectId(String(sellerId)) } },
    { $group: { _id: "$seller", average: { $avg: "$rating" }, count: { $sum: 1 } } },
  ]);
  return { average: row ? Math.round(row.average * 10) / 10 : 0, count: row ? row.count : 0 };
};

const Review = mongoose.model("Review", reviewSchema);

module.exports = Review;
