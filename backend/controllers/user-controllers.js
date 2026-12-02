const User = require("../models/user-model");
const Car = require("../models/car-model");
const Report = require("../models/report-model");
const RefreshToken = require("../models/refresh-token-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { getPagination, paginationMeta, escapeRegex } = require("../utils/query-builder");
const { uploadImage, deleteImage, deleteImages } = require("../services/storage");
const audit = require("../services/audit");

const loadMe = async (req) => {
  const user = await User.findById(req.userId);
  if (!user) throw new AppError("User not found", 404);
  return user;
};

const addFavorite = async (req, res) => {
  const { carId } = req.body;
  const car = await Car.findOne({ _id: carId, status: { $in: ["active", "sold"] } });
  if (!car) throw new AppError("Car not found", 404);

  // $addToSet is atomic and idempotent; only count the save when it was new
  const result = await User.updateOne({ _id: req.userId }, { $addToSet: { favoriteCars: car._id } });
  if (result.modifiedCount) await Car.updateOne({ _id: car._id }, { $inc: { inquiries: 1 } });

  const user = await User.findById(req.userId).select("favoriteCars").lean();
  respond(res, 200, "Car added to favorites", user.favoriteCars);
};

const getFavorites = async (req, res) => {
  const user = await User.findById(req.userId).populate("favoriteCars").lean();
  if (!user) throw new AppError("User not found", 404);
  respond(res, 200, "Favorite cars retrieved successfully", user.favoriteCars);
};

const removeFavorite = async (req, res) => {
  const { carId } = req.params;
  const result = await User.updateOne({ _id: req.userId }, { $pull: { favoriteCars: carId } });
  if (result.modifiedCount) {
    await Car.updateOne({ _id: carId, inquiries: { $gt: 0 } }, { $inc: { inquiries: -1 } });
  }
  const user = await User.findById(req.userId).select("favoriteCars").lean();
  respond(res, 200, "Car removed from favorites", user.favoriteCars);
};

const getMe = async (req, res) => {
  respond(res, 200, "Profile retrieved successfully", await loadMe(req));
};

const updateMe = async (req, res) => {
  const user = await loadMe(req);
  const { firstName, lastName, phone } = req.body;
  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (phone !== undefined) user.phone = phone || undefined;
  await user.validate();

  if (req.file) {
    const old = user.imageUrl;
    user.imageUrl = await uploadImage(req.file, "users");
    await user.save();
    await deleteImage(old, "users");
  } else {
    await user.save();
  }

  respond(res, 200, "Profile updated successfully", user);
};

/** Admin: server-side paginated, searchable, filterable user list. */
const getAllUsers = async (req, res) => {
  const filter = {};
  if (["user", "moderator", "admin"].includes(req.query.role)) filter.role = req.query.role;
  if (req.query.isActive === "true" || req.query.isActive === "false") filter.isActive = req.query.isActive === "true";
  if (req.query.q) {
    const rx = { $regex: escapeRegex(String(req.query.q).slice(0, 100)), $options: "i" };
    filter.$or = [{ firstName: rx }, { lastName: rx }, { email: rx }];
  }

  const { page, limit, skip } = getPagination(req.query, 20, 100);
  const [users, total] = await Promise.all([
    User.find(filter).sort("-createdAt").skip(skip).limit(limit).lean(),
    User.countDocuments(filter),
  ]);
  users.forEach((u) => delete u.password);

  respond(res, 200, "Users retrieved successfully", { users, pagination: paginationMeta(total, page, limit) });
};

/** Admin: promote/demote a user. Changing a role revokes their sessions. */
const updateUserRole = async (req, res) => {
  if (req.params.id === req.userId) throw new AppError("You cannot change your own role", 400);
  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  const from = user.role;
  user.role = req.body.role;
  await user.save();
  await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  await audit(req, "user.role", "User", user._id, { from, to: user.role });

  respond(res, 200, "Role updated", user);
};

/** Admin: suspend / reactivate an account. */
const setUserActive = async (req, res) => {
  if (req.params.id === req.userId) throw new AppError("You cannot suspend your own account", 400);
  const user = await User.findByIdAndUpdate(req.params.id, { isActive: req.body.isActive }, { new: true });
  if (!user) throw new AppError("User not found", 404);
  if (!user.isActive) await RefreshToken.updateMany({ user: user._id, revokedAt: null }, { revokedAt: new Date() });
  await audit(req, user.isActive ? "user.activate" : "user.suspend", "User", user._id);
  respond(res, 200, user.isActive ? "User reactivated" : "User suspended", user);
};

const deleteUser = async (req, res) => {
  if (req.params.id === req.userId) throw new AppError("You cannot delete your own account", 400);

  const user = await User.findById(req.params.id);
  if (!user) throw new AppError("User not found", 404);

  const cars = await Car.find({ owner: user._id }).select("images").lean();
  await Promise.all([
    Car.deleteMany({ owner: user._id }),
    Report.deleteMany({ $or: [{ reportedBy: user._id }, { car: { $in: cars.map((c) => c._id) } }] }),
    RefreshToken.deleteMany({ user: user._id }),
    User.deleteOne({ _id: user._id }),
  ]);
  await Promise.all([deleteImages(cars.flatMap((c) => c.images), "cars"), deleteImage(user.imageUrl, "users")]);
  await audit(req, "user.delete", "User", user._id, { email: user.email });

  respond(res, 200, "User deleted successfully");
};

module.exports = {
  addFavorite,
  getFavorites,
  removeFavorite,
  getMe,
  updateMe,
  getAllUsers,
  updateUserRole,
  setUserActive,
  deleteUser,
};
