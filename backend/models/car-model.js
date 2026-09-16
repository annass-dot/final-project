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

const carSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Title is required"],
      unique: true,
      trim: true,
      minlength: [3, "Title must be at least 3 characters"],
      maxlength: [100, "Title must be at most 100 characters"],
    },
    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "Owner is required"],
    },
    brand: {
      type: String,
      required: [true, "Brand is required"],
      trim: true,
    },
    model: {
      type: String,
      required: [true, "Model is required"],
      trim: true,
    },
    year: {
      type: Number,
      required: [true, "Year is required"],
      min: [1980, "Year must be 1980 or later"],
      max: [currentYear + 1, `Year must be ${currentYear + 1} or earlier`],
    },
    category: {
      type: String,
      enum: ["sedan", "suv", "truck", "coupe", "convertible", "hatchback", "motorcycle"],
      default: "sedan",
    },
    condition: {
      type: String,
      required: [true, "Condition is required"],
      enum: ["new", "used", "certified-pre-owned"],
    },
    fuelType: {
      type: String,
      enum: ["petrol", "diesel", "electric", "hybrid"],
    },
    transmission: {
      type: String,
      enum: ["automatic", "manual"],
    },
    mileage: {
      type: Number,
      min: [0, "Mileage cannot be negative"],
    },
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
    color: {
      type: String,
      trim: true,
    },
    city: {
      type: String,
      required: [true, "City is required"],
      enum: CITIES,
    },
    status: {
      type: String,
      enum: ["pending", "active", "sold", "rejected"],
      default: "pending",
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    inquiries: {
      type: Number,
      default: 0,
      min: 0,
    },
    images: {
      type: [String],
      default: [],
    },
  },
  { timestamps: true }
);

const Car = mongoose.model("Car", carSchema);

module.exports = Car;
module.exports.CITIES = CITIES;
