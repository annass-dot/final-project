const { register } = require("./queue");
const { sendMail } = require("../services/mailer");
const { getOverview } = require("../services/stats");
const User = require("../models/user-model");
const Car = require("../models/car-model");
const Notification = require("../models/notification-model");

const fmt = (n) => Number(n || 0).toLocaleString("en-US");

/** Builds the HTML platform report e-mailed to admins. */
const renderReport = (o) => {
  const row = (label, value) => `<tr><td style="padding:4px 12px">${label}</td><td style="padding:4px 12px"><b>${value}</b></td></tr>`;
  return `
    <h2>SiarHub daily platform report</h2>
    <p>${new Date().toDateString()}</p>
    <table border="1" cellspacing="0" style="border-collapse:collapse">
      ${row("Total users", fmt(o.kpis.totalUsers))}
      ${row("New users today", fmt(o.kpis.newUsersToday))}
      ${row("Active listings", fmt(o.kpis.activeListings))}
      ${row("Listings awaiting moderation", fmt(o.kpis.pendingListings))}
      ${row("Cars sold today", fmt(o.kpis.soldToday))}
      ${row("Pending reports", fmt(o.kpis.pendingReports))}
      ${row("Active inventory value", `${fmt(o.kpis.inventoryValue)} EGP`)}
    </table>
    <h3>Top brands</h3>
    <ul>${o.listingsByBrand.map((b) => `<li>${b.label}: ${b.value}</li>`).join("")}</ul>`;
};

const registerHandlers = () => {
  register("send-email", (payload) => sendMail(payload));

  register("welcome-email", async ({ userId }) => {
    const user = await User.findById(userId).lean();
    if (!user) return;
    await sendMail({
      to: user.email,
      subject: "Welcome to SiarHub",
      html: `<p>Hi ${user.firstName},</p><p>Your account is ready. List your first car or browse thousands of listings.</p>`,
    });
  });

  // Report generation: aggregates platform stats and e-mails every admin
  register("platform-report", async ({ to } = {}) => {
    const overview = await getOverview();
    const recipients = to
      ? [to]
      : (await User.find({ role: "admin", isActive: true }).select("email").lean()).map((u) => u.email);
    if (!recipients.length) return;
    await sendMail({ to: recipients.join(","), subject: "SiarHub platform report", html: renderReport(overview) });
  });

  // Reminds sellers whose listing has been active for 60+ days to update or mark it sold
  register("stale-listing-reminders", async () => {
    const cutoff = new Date(Date.now() - 60 * 24 * 60 * 60 * 1000);
    const stale = await Car.find({ status: "active", updatedAt: { $lt: cutoff } }).select("owner title").lean();
    const docs = stale.map((car) => ({
      user: car.owner,
      type: "listing-reminder",
      title: "Is your car still available?",
      body: `"${car.title}" has been listed for over 60 days. Update the price or mark it as sold.`,
      link: `/cars/${car._id}`,
    }));
    if (docs.length) await Notification.insertMany(docs);
  });
};

module.exports = { registerHandlers, renderReport };
