const Review = require("../models/review-model");
const Car = require("../models/car-model");
const Conversation = require("../models/conversation-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { getPagination, paginationMeta } = require("../utils/query-builder");
const notify = require("../services/notify");

/**
 * A buyer may review a seller once per listing, and only after having
 * contacted the seller about it (prevents drive-by fake reviews).
 */
const createReview = async (req, res) => {
  const { car: carId, rating, comment } = req.body;
  const car = await Car.findById(carId).select("owner title");
  if (!car) throw new AppError("Car not found", 404);
  if (car.owner.toString() === req.userId) throw new AppError("You cannot review yourself", 400);

  const contacted = await Conversation.exists({ car: car._id, buyer: req.userId });
  if (!contacted) throw new AppError("You can only review sellers you have contacted", 403);

  const review = await Review.create({ seller: car.owner, reviewer: req.userId, car: car._id, rating, comment });

  await notify(car.owner, {
    type: "new-review",
    title: `New ${rating}★ review`,
    body: `Someone reviewed you for "${car.title}".`,
    link: `/cars/${car._id}`,
  });

  respond(res, 201, "Review submitted", review);
};

/** Public: reviews and rating summary for a seller. */
const getSellerReviews = async (req, res) => {
  const { page, limit, skip } = getPagination(req.query, 10, 50);
  const filter = { seller: req.params.sellerId };
  const [reviews, total, summary] = await Promise.all([
    Review.find(filter)
      .sort("-createdAt")
      .skip(skip)
      .limit(limit)
      .populate("reviewer", "firstName lastName imageUrl")
      .populate("car", "title")
      .lean(),
    Review.countDocuments(filter),
    Review.sellerSummary(req.params.sellerId),
  ]);
  respond(res, 200, "Reviews retrieved", { reviews, summary, pagination: paginationMeta(total, page, limit) });
};

const deleteReview = async (req, res) => {
  const review = await Review.findById(req.params.id);
  if (!review) throw new AppError("Review not found", 404);
  const isAuthor = review.reviewer.toString() === req.userId;
  if (!isAuthor && !["moderator", "admin"].includes(req.userRole)) {
    throw new AppError("You do not have permission to delete this review", 403);
  }
  await review.deleteOne();
  respond(res, 200, "Review deleted");
};

module.exports = { createReview, getSellerReviews, deleteReview };
