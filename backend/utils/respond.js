/** Uniform JSON envelope used by every endpoint: { status, message, data }. */
const respond = (res, statusCode, message, data = null) =>
  res.status(statusCode).json({ status: "success", message, data });

module.exports = respond;
