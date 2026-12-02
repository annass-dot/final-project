/**
 * Operational error with an HTTP status code. Throw it anywhere inside a route
 * handler; Express 5 forwards rejected promises to the central error handler.
 */
class AppError extends Error {
  constructor(message, statusCode = 500, details) {
    super(message);
    this.statusCode = statusCode;
    this.status = statusCode >= 500 ? "error" : "fail";
    this.details = details;
    this.isOperational = true;
  }
}

module.exports = AppError;
