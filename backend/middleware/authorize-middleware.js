const AppError = require("../utils/app-error");

const ROLES = Object.freeze({ USER: "user", MODERATOR: "moderator", ADMIN: "admin" });
const STAFF = [ROLES.MODERATOR, ROLES.ADMIN];

/** Role-based access control, e.g. authorizeMiddleware("admin", "moderator"). */
const authorizeMiddleware =
  (...roles) =>
  (req, res, next) => {
    if (!roles.includes(req.userRole)) {
      return next(new AppError("You do not have permission to perform this action", 403));
    }
    next();
  };

module.exports = authorizeMiddleware;
module.exports.ROLES = ROLES;
module.exports.STAFF = STAFF;
