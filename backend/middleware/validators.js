const { body, param, query } = require("express-validator");
const validate = require("./validate-middleware");
const { CITIES, CATEGORIES, CONDITIONS, FUEL_TYPES, TRANSMISSIONS, STATUSES } = require("../models/car-model");

const currentYear = new Date().getFullYear();
const lower = (v) => (typeof v === "string" ? v.toLowerCase() : v);

const objectId = (field, where = param) => where(field).isMongoId().withMessage(`${field} must be a valid id`);

const password = body("password")
  .isString()
  .isLength({ min: 8, max: 128 })
  .withMessage("Password must be 8-128 characters")
  // Unicode-aware: any script's letters/digits count (e.g. Arabic keyboard layouts),
  // so "zxmn1357" typed on an Arabic layout is not rejected as "no letter".
  .matches(/\p{L}/u)
  .withMessage("Password must contain a letter")
  .matches(/\p{Nd}/u)
  .withMessage("Password must contain a number");

const signup = [
  body("firstName").isString().trim().isLength({ min: 2, max: 50 }).withMessage("First name must be 2-50 characters"),
  body("lastName").isString().trim().isLength({ min: 2, max: 50 }).withMessage("Last name must be 2-50 characters"),
  body("email").isString().trim().isEmail().withMessage("A valid email is required").normalizeEmail({ gmail_remove_dots: false }),
  password,
  body("phone").optional({ values: "falsy" }).matches(/^[+]?[0-9]{7,15}$/).withMessage("Please enter a valid phone number"),
  validate,
];

const signin = [
  body("email").isString().trim().isEmail().withMessage("A valid email is required"),
  body("password").isString().notEmpty().withMessage("Password is required"),
  validate,
];

const carFields = (required) => {
  const opt = (chain) => (required ? chain : chain.optional({ values: "falsy" }));
  return [
    opt(body("title")).isString().trim().isLength({ min: 3, max: 100 }).withMessage("Title must be 3-100 characters"),
    opt(body("brand")).isString().trim().isLength({ min: 1, max: 40 }).withMessage("Brand is required"),
    opt(body("model")).isString().trim().isLength({ min: 1, max: 40 }).withMessage("Model is required"),
    opt(body("year"))
      .isInt({ min: 1980, max: currentYear + 1 })
      .withMessage(`Year must be between 1980 and ${currentYear + 1}`)
      .toInt(),
    opt(body("price")).isFloat({ min: 0, max: 1e9 }).withMessage("Price must be a positive number").toFloat(),
    opt(body("condition")).customSanitizer(lower).isIn(CONDITIONS).withMessage("Invalid condition"),
    opt(body("city")).isIn(CITIES).withMessage("Invalid city"),
    body("category").optional({ values: "falsy" }).customSanitizer(lower).isIn(CATEGORIES).withMessage("Invalid category"),
    body("fuelType").optional({ values: "falsy" }).customSanitizer(lower).isIn(FUEL_TYPES).withMessage("Invalid fuel type"),
    body("transmission").optional({ values: "falsy" }).customSanitizer(lower).isIn(TRANSMISSIONS).withMessage("Invalid transmission"),
    body("mileage").optional({ values: "falsy" }).isInt({ min: 0, max: 5e6 }).withMessage("Mileage must be a positive number").toInt(),
    body("description").optional().isString().isLength({ max: 1000 }).withMessage("Description must be at most 1000 characters"),
    validate,
  ];
};

const carStatus = [
  objectId("id"),
  body("status").isIn(STATUSES).withMessage(`Status must be one of: ${STATUSES.join(", ")}`),
  body("reason").optional().isString().isLength({ max: 300 }),
  validate,
];

const listQuery = [
  query("page").optional().isInt({ min: 1 }).withMessage("page must be a positive integer"),
  query("limit").optional().isInt({ min: 1, max: 100 }).withMessage("limit must be between 1 and 100"),
  validate,
];

const idParam = [objectId("id"), validate];

const report = [
  body("car").isMongoId().withMessage("car must be a valid id"),
  body("reason").isString().trim().isLength({ min: 10, max: 500 }).withMessage("Reason must be 10-500 characters"),
  validate,
];

const reportStatus = [objectId("id"), body("status").isIn(["pending", "resolved"]).withMessage("Invalid status"), validate];

const review = [
  body("car").isMongoId().withMessage("car must be a valid id"),
  body("rating").isInt({ min: 1, max: 5 }).withMessage("Rating must be between 1 and 5").toInt(),
  body("comment").optional().isString().isLength({ max: 500 }).withMessage("Comment must be at most 500 characters"),
  validate,
];

const role = [objectId("id"), body("role").isIn(["user", "moderator", "admin"]).withMessage("Invalid role"), validate];
const active = [objectId("id"), body("isActive").isBoolean().withMessage("isActive must be true or false").toBoolean(), validate];

const favorite = [body("carId").isMongoId().withMessage("carId must be a valid id"), validate];
const startConversation = [body("carId").isMongoId().withMessage("carId must be a valid id"), validate];
const message = [
  objectId("id"),
  body("body").isString().trim().isLength({ min: 1, max: 2000 }).withMessage("Message must be 1-2000 characters"),
  validate,
];

const profile = [
  body("firstName").optional().isString().trim().isLength({ min: 2, max: 50 }).withMessage("First name must be 2-50 characters"),
  body("lastName").optional().isString().trim().isLength({ min: 2, max: 50 }).withMessage("Last name must be 2-50 characters"),
  body("phone").optional({ values: "falsy" }).matches(/^[+]?[0-9]{7,15}$/).withMessage("Please enter a valid phone number"),
  validate,
];

module.exports = {
  signup,
  signin,
  createCar: carFields(true),
  updateCar: [objectId("id"), ...carFields(false)],
  carStatus,
  listQuery,
  idParam,
  report,
  reportStatus,
  review,
  role,
  active,
  favorite,
  startConversation,
  message,
  profile,
  objectId: (f) => [objectId(f), validate],
};
