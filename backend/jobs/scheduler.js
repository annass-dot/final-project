const cron = require("node-cron");
const { enqueue } = require("./queue");

/**
 * Scheduled background jobs (cron syntax, server time zone configurable via TZ).
 *  - 08:00 every day: generate the platform report and e-mail it to admins
 *  - 03:00 every Monday: notify sellers about stale listings
 */
const startScheduler = () => {
  const tz = process.env.CRON_TZ || "Africa/Cairo";
  const tasks = [
    cron.schedule("0 8 * * *", () => enqueue("platform-report"), { timezone: tz }),
    cron.schedule("0 3 * * 1", () => enqueue("stale-listing-reminders"), { timezone: tz }),
  ];
  console.log("Background job scheduler started");
  return () => tasks.forEach((t) => t.stop());
};

module.exports = { startScheduler };
