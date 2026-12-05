require("dotenv").config();

const http = require("http");
const mongoose = require("mongoose");
const validateEnv = require("./config/env");
const dbConnect = require("./config/db-connect");
const { createApp, allowedOrigins } = require("./app");
const sockets = require("./sockets");
const { registerHandlers } = require("./jobs/handlers");
const { startScheduler } = require("./jobs/scheduler");

validateEnv();

const app = createApp();
const server = http.createServer(app);
sockets.init(server, allowedOrigins());
registerHandlers();

const PORT = process.env.PORT || 5000;

dbConnect().then(() => {
  const stopScheduler = process.env.DISABLE_CRON === "true" ? () => {} : startScheduler();

  server.listen(PORT, () => console.log(`Server running on port ${PORT}`));

  // graceful shutdown so in-flight requests finish during redeploys
  const shutdown = (signal) => {
    console.log(`${signal} received, shutting down`);
    stopScheduler();
    server.close(() => mongoose.connection.close(false).then(() => process.exit(0)));
    setTimeout(() => process.exit(1), 10000).unref();
  };
  process.on("SIGTERM", shutdown);
  process.on("SIGINT", shutdown);
});
