const User = require("../models/user-model");
const RefreshToken = require("../models/refresh-token-model");
const AppError = require("../utils/app-error");
const respond = require("../utils/respond");
const { uploadImage } = require("../services/storage");
const { enqueue } = require("../jobs/queue");
const {
  hashToken,
  signAccessToken,
  issueRefreshToken,
  REFRESH_COOKIE,
  refreshCookieOptions,
} = require("../utils/tokens");

/** Issues an access token (response body) + rotating refresh token (HTTP-only cookie). */
const startSession = async (req, res, user, family) => {
  const refreshToken = await issueRefreshToken(user, req, family);
  res.cookie(REFRESH_COOKIE, refreshToken, refreshCookieOptions());
  res.locals.refreshToken = refreshToken;
  return { accessToken: signAccessToken(user), user };
};

const signup = async (req, res) => {
  const { firstName, lastName, email, password, phone } = req.body;

  if (await User.exists({ email: String(email).toLowerCase() })) {
    throw new AppError("An account with this email already exists", 409);
  }

  // role is never taken from the request body: self-registration is always "user"
  const user = new User({ firstName, lastName, email, password, phone, role: "user" });
  await user.validate();
  if (req.file) user.imageUrl = await uploadImage(req.file, "users");
  await user.save();

  enqueue("welcome-email", { userId: user._id.toString() });

  respond(res, 201, "User registered successfully", await startSession(req, res, user));
};

const signin = async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: String(email).toLowerCase() }).select("+password");
  if (!user || !(await user.comparePassword(password))) {
    throw new AppError("Invalid email or password", 401);
  }
  if (!user.isActive) throw new AppError("This account has been suspended", 403);

  user.lastLoginAt = new Date();
  await user.save();

  respond(res, 200, "Signed in successfully", await startSession(req, res, user));
};

/**
 * Refresh-token rotation: every refresh token can be used exactly once.
 * Presenting an already-rotated token means it was stolen/replayed, so the whole
 * token family is revoked and the user must sign in again.
 */
const refresh = async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (!token) throw new AppError("No refresh token", 401);

  const stored = await RefreshToken.findOne({ tokenHash: hashToken(token) });
  if (!stored || stored.expiresAt < new Date()) {
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
    throw new AppError("Session expired, please sign in again", 401);
  }

  if (stored.revokedAt) {
    await RefreshToken.updateMany({ family: stored.family, revokedAt: null }, { revokedAt: new Date() });
    res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
    throw new AppError("Refresh token reuse detected, please sign in again", 401);
  }

  const user = await User.findById(stored.user);
  if (!user || !user.isActive) throw new AppError("Account not available", 401);

  const session = await startSession(req, res, user, stored.family);
  stored.revokedAt = new Date();
  stored.replacedByHash = hashToken(res.locals.refreshToken);
  await stored.save();

  respond(res, 200, "Token refreshed", session);
};

const logout = async (req, res) => {
  const token = req.cookies?.[REFRESH_COOKIE];
  if (token) {
    await RefreshToken.updateOne({ tokenHash: hashToken(token) }, { revokedAt: new Date() });
  }
  res.clearCookie(REFRESH_COOKIE, refreshCookieOptions());
  respond(res, 200, "Signed out");
};

module.exports = { signup, signin, refresh, logout };
