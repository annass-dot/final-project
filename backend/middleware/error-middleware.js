const AppError = require("../utils/app-error");

const notFound = (req, res, next) =>
  next(new AppError(`Route not found: ${req.method} ${req.originalUrl}`, 404));

/** Translates library errors into consistent HTTP responses. */
const normalise = (err) => {
  if (err instanceof AppError) return err;
  if (err.name === "ValidationError") {
    const details = Object.values(err.errors).map((e) => ({ field: e.path, message: e.message }));
    return new AppError(details.map((d) => d.message).join(". "), 422, details);
  }
  if (err.name === "CastError") return new AppError(`Invalid ${err.path}: ${err.value}`, 400);
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue || {})[0] || "field";
    return new AppError(`A record with this ${field} already exists`, 409);
  }
  if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    return new AppError("Invalid or expired token", 401);
  }
  if (err.name === "MulterError") {
    const tooBig = err.code === "LIMIT_FILE_SIZE";
    return new AppError(tooBig ? "Image must be 5 MB or smaller" : err.message, tooBig ? 413 : 400);
  }
  if (err.type === "entity.parse.failed") return new AppError("Malformed JSON body", 400);
  if (err.type === "entity.too.large") return new AppError("Request body too large", 413);

  const e = new AppError(err.message || "Something went wrong", err.statusCode || err.status || 500);
  e.isOperational = false;
  return e;
};

// Express recognises error middleware by its 4 arguments.
// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  const error = normalise(err);
  const isProd = process.env.NODE_ENV === "production";

  if (error.statusCode >= 500 && process.env.NODE_ENV !== "test") {
    console.error(`[${req.method} ${req.originalUrl}]`, err);
  }

  res.status(error.statusCode).json({
    status: error.status,
    message:
      error.statusCode >= 500 && isProd && !error.isOperational ? "Internal server error" : error.message,
    data: null,
    ...(error.details ? { errors: error.details } : {}),
  });
};

module.exports = { notFound, errorHandler };
