const Car = require("../models/car-model");
const User = require("../models/user-model");
const Report = require("../models/report-model");
const Review = require("../models/review-model");
const Conversation = require("../models/conversation-model");
const Message = require("../models/message-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { buildFilter, buildSort, getPagination, paginationMeta, escapeRegex } = require("../utils/query-builder");
const { uploadImages, deleteImages } = require("../services/storage");
const { STAFF } = require("../middleware/authorize-middleware");
const notify = require("../services/notify");
const audit = require("../services/audit");

const PUBLIC_STATUSES = ["active", "sold"];

// Fields that may be filtered from the query string, with their types
const FILTER_SCHEMA = {
  brand: { type: "text" },
  model: { type: "text" },
  title: { type: "text" },
  city: { type: "exact" },
  category: { type: "exact" },
  condition: { type: "exact" },
  fuelType: { type: "exact" },
  transmission: { type: "exact" },
  status: { type: "exact" },
  year: { type: "number" },
  price: { type: "number" },
  mileage: { type: "number" },
  createdAt: { type: "date" },
  updatedAt: { type: "date" },
  soldAt: { type: "date" },
};
const SORTABLE = ["price", "year", "mileage", "createdAt", "views", "inquiries"];
const EDITABLE = [
  "title",
  "brand",
  "model",
  "year",
  "category",
  "condition",
  "fuelType",
  "transmission",
  "mileage",
  "description",
  "price",
  "color",
  "city",
];
const ENUM_FIELDS = ["category", "condition", "fuelType", "transmission"];

const isStaff = (req) => STAFF.includes(req.userRole);

const pickEditable = (body) => {
  const data = {};
  for (const key of EDITABLE) {
    if (body[key] === undefined || body[key] === "") continue;
    data[key] = ENUM_FIELDS.includes(key) ? String(body[key]).toLowerCase() : body[key];
  }
  return data;
};

const loadCarOr404 = async (id) => {
  const car = await Car.findById(id);
  if (!car) throw new AppError("Car not found", 404);
  return car;
};

const getAllCars = async (req, res) => {
  const filter = buildFilter(req.query, FILTER_SCHEMA);

  // Visitors and regular users only ever see published listings
  if (!isStaff(req)) {
    const requested = typeof filter.status === "string" ? filter.status : null;
    filter.status = PUBLIC_STATUSES.includes(requested) ? requested : { $in: PUBLIC_STATUSES };
  }

  if (req.query.q) {
    const rx = { $regex: escapeRegex(String(req.query.q).slice(0, 100)), $options: "i" };
    filter.$or = [{ title: rx }, { brand: rx }, { model: rx }];
  }

  const { page, limit, skip } = getPagination(req.query, 10, 100);
  const sort = buildSort(req.query.sort, SORTABLE);

  const [cars, total] = await Promise.all([
    Car.find(filter).sort(sort).skip(skip).limit(limit).populate("owner", "firstName lastName").lean(),
    Car.countDocuments(filter),
  ]);

  respond(res, 200, "Cars retrieved successfully", { cars, pagination: paginationMeta(total, page, limit) });
};

const getMyCars = async (req, res) => {
  const cars = await Car.find({ owner: req.userId }).sort("-createdAt").lean();
  respond(res, 200, "Your cars retrieved successfully", cars);
};

const getCarById = async (req, res) => {
  const car = await Car.findById(req.params.id).populate("owner", "firstName lastName phone email imageUrl");
  if (!car) throw new AppError("Car not found", 404);

  const isOwner = req.userId && car.owner?._id.toString() === req.userId;
  if (!PUBLIC_STATUSES.includes(car.status) && !isOwner && !isStaff(req)) {
    throw new AppError("Car not found", 404);
  }

  if (!isOwner) await Car.updateOne({ _id: car._id }, { $inc: { views: 1 } });

  const sellerRating = car.owner ? await Review.sellerSummary(car.owner._id) : { average: 0, count: 0 };
  respond(res, 200, "Car retrieved successfully", { ...car.toObject(), sellerRating });
};

const createCar = async (req, res) => {
  const car = new Car({
    ...pickEditable(req.body),
    owner: req.userId,
    // staff-created listings skip the moderation queue
    status: isStaff(req) ? "active" : "pending",
  });

  await car.validate(); // validate before uploading so invalid requests leave no orphan files
  if (req.files?.length) car.images = await uploadImages(req.files, "cars");
  await car.save();

  respond(res, 201, isStaff(req) ? "Car published" : "Car submitted for review", car);
};

const updateCar = async (req, res) => {
  const car = await loadCarOr404(req.params.id);
  const isOwner = car.owner.toString() === req.userId;
  if (!isOwner && !isStaff(req)) throw new AppError("You do not have permission to edit this car", 403);

  Object.assign(car, pickEditable(req.body));
  // a rejected listing edited by its owner goes back to the moderation queue
  if (isOwner && !isStaff(req) && car.status === "rejected") {
    car.status = "pending";
    car.rejectionReason = undefined;
  }
  await car.validate();

  if (req.files?.length) {
    const oldImages = car.images;
    car.images = await uploadImages(req.files, "cars");
    await car.save();
    await deleteImages(oldImages, "cars");
  } else {
    await car.save();
  }

  respond(res, 200, "Car updated successfully", car);
};

const STATUS_NOTIFICATIONS = {
  active: { type: "listing-approved", title: "Your listing is live", email: true },
  rejected: { type: "listing-rejected", title: "Your listing was rejected", email: true },
  sold: { type: "listing-sold", title: "Your listing was marked as sold", email: false },
};

/**
 * Moderation workflow:
 *  - moderator/admin: may set any status (approve, reject with reason, mark sold)
 *  - owner: may only mark an active listing as sold
 */
const updateCarStatus = async (req, res) => {
  const { status, reason } = req.body;
  const car = await loadCarOr404(req.params.id);
  const isOwner = car.owner.toString() === req.userId;
  const previous = car.status;

  if (isStaff(req)) {
    car.status = status;
    car.moderatedBy = req.userId;
    car.moderatedAt = new Date();
    car.rejectionReason = status === "rejected" ? reason || "Does not meet listing guidelines" : undefined;
  } else if (isOwner && car.status === "active" && status === "sold") {
    car.status = "sold";
  } else {
    throw new AppError("You do not have permission to make this status change", 403);
  }
  if (status === "sold") car.soldAt = new Date();

  await car.save();

  if (isStaff(req) && previous !== status) {
    await audit(req, `car.status.${status}`, "Car", car._id, { from: previous, reason: car.rejectionReason });
    const n = STATUS_NOTIFICATIONS[status];
    if (n && !isOwner) {
      await notify(car.owner, {
        ...n,
        body:
          status === "rejected"
            ? `"${car.title}" was rejected: ${car.rejectionReason}`
            : `"${car.title}" status changed to ${status}.`,
        link: `/cars/${car._id}`,
      });
    }
  }

  respond(res, 200, "Car status updated successfully", car);
};

/** Deletes a car and everything that references it (manual cascade in MongoDB). */
const deleteCar = async (req, res) => {
  const car = await loadCarOr404(req.params.id);
  const isOwner = car.owner.toString() === req.userId;
  if (!isOwner && !isStaff(req)) throw new AppError("You do not have permission to delete this car", 403);

  const conversations = await Conversation.find({ car: car._id }).select("_id").lean();
  await Promise.all([
    Car.deleteOne({ _id: car._id }),
    Report.deleteMany({ car: car._id }),
    Review.deleteMany({ car: car._id }),
    Message.deleteMany({ conversation: { $in: conversations.map((c) => c._id) } }),
    Conversation.deleteMany({ car: car._id }),
    User.updateMany({ favoriteCars: car._id }, { $pull: { favoriteCars: car._id } }),
  ]);
  await deleteImages(car.images, "cars");

  if (!isOwner) await audit(req, "car.delete", "Car", car._id, { title: car.title });

  respond(res, 200, "Car deleted successfully");
};

module.exports = {
  getAllCars,
  getMyCars,
  getCarById,
  createCar,
  updateCar,
  updateCarStatus,
  deleteCar,
};
