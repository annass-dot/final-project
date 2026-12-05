const { validationResult } = require("express-validator");
const AppError = require("../utils/app-error");

/** Runs after express-validator chains; responds 422 with field-level details. */
const validate = (req, res, next) => {
  const result = validationResult(req);
  if (result.isEmpty()) return next();
  const details = result.array().map((e) => ({ field: e.path, message: e.msg }));
  next(new AppError(details.map((d) => d.message).join(". "), 422, details));
};

module.exports = validate;
