const { rateLimit } = require("express-rate-limit");

const isTest = process.env.NODE_ENV === "test";

const json = (message) => ({ status: "fail", message, data: null });

/** General API limiter: 300 requests / 15 min / IP. */
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.RATE_LIMIT_MAX || 300),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => isTest,
  message: json("Too many requests, please try again later"),
});

/** Strict limiter for credential endpoints (brute-force protection). */
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: Number(process.env.AUTH_RATE_LIMIT_MAX || 20),
  standardHeaders: "draft-8",
  legacyHeaders: false,
  skip: () => isTest && !process.env.FORCE_RATE_LIMIT,
  message: json("Too many authentication attempts, please try again in 15 minutes"),
});

module.exports = { apiLimiter, authLimiter };
