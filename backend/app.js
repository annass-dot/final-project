const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const cookieParser = require("cookie-parser");
const path = require("path");
const fs = require("fs");
const YAML = require("yaml");
const swaggerUi = require("swagger-ui-express");

const sanitize = require("./middleware/sanitize-middleware");
const { apiLimiter } = require("./middleware/rate-limit-middleware");
const { notFound, errorHandler } = require("./middleware/error-middleware");

const healthRoutes = require("./routes/health-routes");
const authRoutes = require("./routes/auth-routes");
const userRoutes = require("./routes/user-routes");
const carRoutes = require("./routes/car-routes");
const reportRoutes = require("./routes/report-routes");
const reviewRoutes = require("./routes/review-routes");
const conversationRoutes = require("./routes/conversation-routes");
const notificationRoutes = require("./routes/notification-routes");
const adminRoutes = require("./routes/admin-routes");

/** Comma-separated whitelist, e.g. "https://siarhub.vercel.app,http://localhost:4200" */
const allowedOrigins = () =>
  (process.env.FRONTEND_ORIGIN || "http://localhost:4200")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

const createApp = () => {
  const app = express();

  app.set("query parser", "extended");
  app.set("trust proxy", 1); // behind Render / Vercel proxies: real client IP for rate limiting
  app.disable("x-powered-by");

  // ---- API documentation (OpenAPI 3) ----
  const spec = YAML.parse(fs.readFileSync(path.join(__dirname, "docs", "openapi.yaml"), "utf8"));
  app.get("/api/v1/docs.json", (req, res) => res.json(spec));
  app.use("/api/v1/docs", swaggerUi.serve, swaggerUi.setup(spec, { customSiteTitle: "SiarHub API" }));

  // ---- Security middleware ----
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: "cross-origin" }, // allow the SPA to load uploaded images
    })
  );

  const origins = allowedOrigins();
  app.use(
    cors({
      origin: (origin, cb) => {
        // allow same-origin / server-to-server requests (no Origin header) and whitelisted SPAs
        if (!origin || origins.includes(origin)) return cb(null, true);
        cb(null, false);
      },
      credentials: true,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
      maxAge: 600,
    })
  );

  app.use(express.json({ limit: "100kb" }));
  app.use(express.urlencoded({ extended: true, limit: "100kb" }));
  app.use(cookieParser());
  app.use(sanitize);

  // ---- Health checks (not rate limited, used by the hosting platform) ----
  app.use("/api/health", healthRoutes);
  app.use("/api/v1/health", healthRoutes);

  app.use("/api", apiLimiter);

  // legacy local uploads (development fallback when Cloudinary is not configured)
  app.use("/api/v1/uploads", express.static(path.join(__dirname, "uploads"), { maxAge: "7d" }));

  // ---- Versioned REST API ----
  app.use("/api/v1/auth", authRoutes);
  app.use("/api/v1/users", userRoutes);
  app.use("/api/v1/cars", carRoutes);
  app.use("/api/v1/reports", reportRoutes);
  app.use("/api/v1/reviews", reviewRoutes);
  app.use("/api/v1/conversations", conversationRoutes);
  app.use("/api/v1/notifications", notificationRoutes);
  app.use("/api/v1/admin", adminRoutes);

  app.get("/", (req, res) =>
    res.status(200).json({
      status: "success",
      message: "SiarHub API is running. Docs: /api/v1/docs  Health: /api/health",
      data: null,
    })
  );

  app.use(notFound);
  app.use(errorHandler);

  return app;
};

module.exports = { createApp, allowedOrigins };
