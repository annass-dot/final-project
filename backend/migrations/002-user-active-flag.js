module.exports = {
  description: "Add isActive=true to existing users (account suspension feature)",
  async up(db) {
    const r = await db.collection("users").updateMany({ isActive: { $exists: false } }, { $set: { isActive: true } });
    console.log(`  updated ${r.modifiedCount} users`);
  },
  async down(db) {
    await db.collection("users").updateMany({}, { $unset: { isActive: "" } });
  },
};
