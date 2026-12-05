const Car = require("../models/car-model");
const User = require("../models/user-model");
const Report = require("../models/report-model");

/**
 * Aggregated platform metrics for the admin dashboard and the daily report job.
 * Every metric is computed in MongoDB with aggregation pipelines ($facet runs
 * several pipelines over the cars collection in a single round trip).
 */
const getOverview = async () => {
  const startOfDay = new Date();
  startOfDay.setHours(0, 0, 0, 0);

  const sixMonthsAgo = new Date();
  sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5, 1);
  sixMonthsAgo.setHours(0, 0, 0, 0);

  const [carFacets] = await Car.aggregate([
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        byBrand: [
          { $match: { status: { $in: ["active", "sold"] } } },
          { $group: { _id: "$brand", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
          { $limit: 8 },
        ],
        byCity: [
          { $group: { _id: "$city", count: { $sum: 1 } } },
          { $sort: { count: -1 } },
        ],
        avgPriceByCategory: [
          { $match: { status: { $in: ["active", "sold"] } } },
          { $group: { _id: "$category", avgPrice: { $avg: "$price" }, count: { $sum: 1 } } },
          { $sort: { avgPrice: -1 } },
        ],
        listingsPerMonth: [
          { $match: { createdAt: { $gte: sixMonthsAgo } } },
          {
            $group: {
              _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
              listed: { $sum: 1 },
              sold: { $sum: { $cond: [{ $eq: ["$status", "sold"] }, 1, 0] } },
            },
          },
          { $sort: { "_id.y": 1, "_id.m": 1 } },
        ],
        soldToday: [{ $match: { status: "sold", soldAt: { $gte: startOfDay } } }, { $count: "n" }],
        totals: [
          {
            $group: {
              _id: null,
              listings: { $sum: 1 },
              views: { $sum: "$views" },
              saves: { $sum: "$inquiries" },
              inventoryValue: { $sum: { $cond: [{ $eq: ["$status", "active"] }, "$price", 0] } },
            },
          },
        ],
      },
    },
  ]);

  const [usersByRole, pendingReports, newUsersToday] = await Promise.all([
    User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
    Report.countDocuments({ status: "pending" }),
    User.countDocuments({ createdAt: { $gte: startOfDay } }),
  ]);

  const statusMap = Object.fromEntries(carFacets.byStatus.map((s) => [s._id, s.count]));
  const roleMap = Object.fromEntries(usersByRole.map((r) => [r._id, r.count]));
  const totals = carFacets.totals[0] || { listings: 0, views: 0, saves: 0, inventoryValue: 0 };

  // fill the last 6 months so the chart has no gaps
  const months = [];
  for (let i = 0; i < 6; i++) {
    const d = new Date(sixMonthsAgo);
    d.setMonth(d.getMonth() + i);
    const row = carFacets.listingsPerMonth.find((r) => r._id.y === d.getFullYear() && r._id.m === d.getMonth() + 1);
    months.push({
      month: d.toLocaleString("en", { month: "short", year: "2-digit" }),
      listed: row ? row.listed : 0,
      sold: row ? row.sold : 0,
    });
  }

  return {
    kpis: {
      totalUsers: Object.values(roleMap).reduce((a, b) => a + b, 0),
      newUsersToday,
      activeListings: statusMap.active || 0,
      pendingListings: statusMap.pending || 0,
      soldListings: statusMap.sold || 0,
      soldToday: carFacets.soldToday[0]?.n || 0,
      pendingReports,
      totalViews: totals.views,
      totalSaves: totals.saves,
      inventoryValue: totals.inventoryValue,
    },
    listingsByStatus: ["pending", "active", "sold", "rejected"].map((s) => ({ label: s, value: statusMap[s] || 0 })),
    listingsByBrand: carFacets.byBrand.map((b) => ({ label: b._id, value: b.count })),
    listingsByCity: carFacets.byCity.map((c) => ({ label: c._id, value: c.count })),
    avgPriceByCategory: carFacets.avgPriceByCategory.map((c) => ({
      label: c._id,
      value: Math.round(c.avgPrice),
      count: c.count,
    })),
    listingsPerMonth: months,
    usersByRole: ["user", "moderator", "admin"].map((r) => ({ label: r, value: roleMap[r] || 0 })),
  };
};

module.exports = { getOverview };
