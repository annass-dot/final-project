/**
 * Runs the full API against a throw-away in-memory MongoDB, pre-migrated and seeded.
 * Handy for demos/offline development without touching the Atlas database:
 *
 *   npm run dev:memory
 */
require("dotenv").config();
const path = require("path");
const { spawn } = require("child_process");

// reuse the binary already downloaded by the test suite, whatever the cwd is
process.env.MONGOMS_DOWNLOAD_DIR ||= path.join(__dirname, "..", "node_modules", ".cache", "mongodb-memory-server");
const { MongoMemoryServer } = require("mongodb-memory-server");

// async (not spawnSync): this process owns mongod's pipes, so its event loop must keep running
const runScript = (file, args = []) =>
  new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [path.join(__dirname, file), ...args], { stdio: "inherit", env: process.env });
    child.on("exit", (code) => (code === 0 ? resolve() : reject(new Error(`${file} exited with ${code}`))));
  });

(async () => {
  const mongo = await MongoMemoryServer.create();
  process.env.MONGO_URI = mongo.getUri();
  process.env.DB_NAME = "siarhub-dev";
  process.env.JWT_SECRET = process.env.JWT_SECRET || "dev-only-secret-change-me-in-production-please";
  console.log(`In-memory MongoDB started at ${process.env.MONGO_URI}`);

  await runScript("migrate.js", ["up"]);
  await runScript("seed.js");

  require("../server");
  process.on("exit", () => mongo.stop());
})().catch((err) => {
  console.error(err);
  process.exit(1);
});
