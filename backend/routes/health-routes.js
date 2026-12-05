const express = require("express");
const mongoose = require("mongoose");
const { isCloudConfigured } = require("../services/storage");
const { getIO } = require("../sockets");
const pkg = require("../package.json");

const router = express.Router();

const DB_STATES = ["disconnected", "connected", "connecting", "disconnecting"];

/**
 * Liveness + readiness probe used by Render's health check and uptime monitors.
 * Returns 503 when the database is unreachable so the platform can restart us.
 */
router.get("/", async (req, res) => {
  let dbOk = mongoose.connection.readyState === 1;
  let latencyMs = null;
  if (dbOk) {
    const t = Date.now();
    try {
      await mongoose.connection.db.admin().ping();
      latencyMs = Date.now() - t;
    } catch {
      dbOk = false;
    }
  }

  res.status(dbOk ? 200 : 503).json({
    status: dbOk ? "ok" : "degraded",
    version: pkg.version,
    environment: process.env.NODE_ENV || "development",
    uptimeSeconds: Math.round(process.uptime()),
    timestamp: new Date().toISOString(),
    checks: {
      database: { status: DB_STATES[mongoose.connection.readyState] || "unknown", latencyMs },
      storage: isCloudConfigured() ? "cloudinary" : "local-disk",
      websockets: getIO() ? "up" : "disabled",
    },
  });
});

module.exports = router;
