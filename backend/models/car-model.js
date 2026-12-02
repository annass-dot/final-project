const mongoose = require("mongoose");

const currentYear = new Date().getFullYear();

const CITIES = [
  "Cairo",
  "Giza",
  "Alexandria",
  "Mansoura",
  "Tanta",
  "Ismailia",
  "Hurghada",
  "Luxor",
  "Aswan",
  "Other",
];

const CATEGORIES = ["sedan", "suv", "truck", "coupe", "convertible", "hatchback", "motorcycle"];
const CONDITIONS = ["new", "used", "certified-pre-owned"];
const FUEL_TYPES = ["petrol", "diesel", "electric", "hybrid"];
const TRANSMISSIONS = ["automatic", "manual"];
const STATUSES = ["pending", "active", "sold", "rejected"];

const carSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title must be at most 100 characters"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
    },
    brand: { type: String, required: [true, "Brand is required"], trim: true, maxlength: 40 },
    model: { type: String, required: [true, "Model is required"], trim: true, maxlength: 40 },
    year: {
      type: Number,
      required: [true, "Year is required"],
      min: [1980, "Year must be 1980 or later"],
      max: [currentYear + 1, `Year must be ${currentYear + 1} or earlier`],
    },
    category: { type: String, enum: CATEGORIES, default: "sedan" },
    condition: { type: String, required: [true, "Condition is required"], enum: CONDITIONS },
    fuelType: { type: String, enum: FUEL_TYPES },
    transmission: { type: String, enum: TRANSMISSIONS },
    mileage: { type: Number, min: [0, "Mileage cannot be negative"] },
    description: {
      type: String,
      trim: true,
      maxlength: [1000, "Description must be at most 1000 characters"],
    },
    price: {
      type: Number,
      required: [true, "Price is required"],
      min: [0, "Price cannot be negative"],
    },
    color: { type: String, trim: true, maxlength: 30 },
    city: { type: String, required: [true, "City is required"], enum: CITIES },
    status: { type: String, enum: STATUSES, default: "pending" },
    // moderation trail (one-to-many: a moderator moderates many cars)
    moderatedBy: { type: mongoose.Schema.Types.ObjectId, ref: "User" },
    moderatedAt: Date,
    rejectionReason: { type: String, trim: true, maxlength: 300 },
    soldAt: Date,
    rating: { type: Number, default: 0, min: 0, max: 5 },
    views: { type: Number, default: 0, min: 0 },
    inquiries: { type: Number, default: 0, min: 0 },
    // Cloudinary secure URLs (or legacy local filenames)
    images: { type: [String], default: [] },
  },
  { timestamps: true }
);

// Strategic indexes for the most frequent queries (browse, filter, dashboards)
carSchema.index({ status: 1, createdAt: -1 });
carSchema.index({ owner: 1, createdAt: -1 });
carSchema.index({ brand: 1, model: 1 });
carSchema.index({ city: 1, status: 1 });
carSchema.index({ price: 1 });
carSchema.index({ title: "text", brand: "text", model: "text", description: "text" });

const Car = mongoose.model("Car", carSchema);

module.exports = Car;
Object.assign(module.exports, { CITIES, CATEGORIES, CONDITIONS, FUEL_TYPES, TRANSMISSIONS, STATUSES });
