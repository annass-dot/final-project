const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const RefreshToken = require("../models/refresh-token-model");

const ACCESS_TTL = process.env.JWT_ACCESS_EXPIRES_IN || "15m";
const REFRESH_TTL_DAYS = Number(process.env.REFRESH_TOKEN_TTL_DAYS || 7);

const hashToken = (token) => crypto.createHash("sha256").update(token).digest("hex");

/** Short-lived, stateless access token (JWT). */
const signAccessToken = (user) =>
  jwt.sign({ userId: user._id.toString(), role: user.role }, process.env.JWT_SECRET, {
    expiresIn: ACCESS_TTL,
  });

/**
 * Long-lived opaque refresh token. Only its SHA-256 hash is stored, so a DB leak
 * does not leak usable tokens. `family` groups every token produced by rotation
 * from one login, which lets us revoke the whole chain when reuse is detected.
 */
const issueRefreshToken = async (user, req, family = crypto.randomUUID()) => {
  const token = crypto.randomBytes(48).toString("hex");
  await RefreshToken.create({
    user: user._id,
    tokenHash: hashToken(token),
    family,
    expiresAt: new Date(Date.now() + REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000),
    createdByIp: req.ip,
    userAgent: req.get("user-agent"),
  });
  return token;
};

const REFRESH_COOKIE = "refreshToken";

const refreshCookieOptions = () => {
  const isProd = process.env.NODE_ENV === "production";
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: process.env.COOKIE_SAMESITE || (isProd ? "none" : "lax"),
    path: "/api/v1/auth",
    maxAge: REFRESH_TTL_DAYS * 24 * 60 * 60 * 1000,
  };
};

module.exports = {
  hashToken,
  signAccessToken,
  issueRefreshToken,
  REFRESH_COOKIE,
  refreshCookieOptions,
};
