const jwt = require("jsonwebtoken");
const AppError = require("../utils/app-error");

const readToken = (req) => {
  const header = req.headers.authorization;
  return header && header.startsWith("Bearer ") ? header.split(" ")[1] : null;
};

/** Requires a valid access token; sets req.userId and req.userRole. */
const authenticateMiddleware = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next(new AppError("No token provided, authorization denied", 401));
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
    next();
  } catch {
    next(new AppError("Invalid or expired token", 401));
  }
};

/** Same as above but lets anonymous requests through (used by public listings). */
const optionalAuth = (req, res, next) => {
  const token = readToken(req);
  if (!token) return next();
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = decoded.userId;
    req.userRole = decoded.role;
  } catch {
    /* invalid token -> treat as anonymous */
  }
  next();
};

module.exports = authenticateMiddleware;
module.exports.optionalAuth = optionalAuth;
