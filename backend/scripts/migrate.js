/**
 * Minimal, versioned database migration runner.
 *
 *   npm run migrate          apply all pending migrations (in filename order)
 *   npm run migrate:status   list applied / pending migrations
 *   npm run migrate:down     roll back the most recent migration
 *
 * Each file in /migrations exports { description, up(db, mongoose), down(db, mongoose) }.
 * Applied migrations are tracked in the `migrations` collection.
 */
require("dotenv").config();
const fs = require("fs");
const path = require("path");
const mongoose = require("mongoose");

const DIR = path.join(__dirname, "..", "migrations");

const run = async (command = "up") => {
  await mongoose.connect(process.env.MONGO_URI, { dbName: process.env.DB_NAME, autoIndex: false });
  const db = mongoose.connection.db;
  const col = db.collection("migrations");

  const files = fs.readdirSync(DIR).filter((f) => f.endsWith(".js")).sort();
  const applied = new Set((await col.find().toArray()).map((m) => m.name));

  if (command === "status") {
    files.forEach((f) => console.log(`${applied.has(f) ? "[x]" : "[ ]"} ${f}`));
  } else if (command === "down") {
    const last = await col.find().sort({ appliedAt: -1 }).limit(1).next();
    if (!last) console.log("Nothing to roll back");
    else {
      const m = require(path.join(DIR, last.name));
      console.log(`Rolling back ${last.name}`);
      if (m.down) await m.down(db, mongoose);
      await col.deleteOne({ name: last.name });
    }
  } else {
    const pending = files.filter((f) => !applied.has(f));
    if (!pending.length) console.log("Database is up to date");
    for (const file of pending) {
      const m = require(path.join(DIR, file));
      console.log(`Applying ${file} - ${m.description || ""}`);
      await m.up(db, mongoose);
      await col.insertOne({ name: file, appliedAt: new Date() });
    }
  }

  await mongoose.disconnect();
};

if (require.main === module) {
  run(process.argv[2]).catch(async (err) => {
    console.error("Migration failed:", err);
    await mongoose.disconnect();
    process.exit(1);
  });
}

module.exports = run;
