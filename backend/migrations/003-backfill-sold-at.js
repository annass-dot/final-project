module.exports = {
  description: "Backfill cars.soldAt for listings sold before the field existed",
  async up(db) {
    const r = await db
      .collection("cars")
      .updateMany({ status: "sold", soldAt: { $exists: false } }, [{ $set: { soldAt: "$updatedAt" } }]);
    console.log(`  backfilled ${r.modifiedCount} cars`);
  },
  async down(db) {
    await db.collection("cars").updateMany({}, { $unset: { soldAt: "" } });
  },
};
