/**
 * Creates every index declared in the Mongoose schemas (compound, text, TTL, unique)
 * and drops indexes that are no longer declared - e.g. the old unique index on
 * cars.title, which wrongly prevented two sellers from listing the same model.
 */
module.exports = {
  description: "Create schema indexes and drop obsolete ones",
  async up() {
    const models = [
      "user",
      "car",
      "report",
      "review",
      "conversation",
      "message",
      "notification",
      "refresh-token",
      "audit-log",
    ].map((m) => require(`../models/${m}-model`));
    for (const Model of models) {
      const dropped = await Model.syncIndexes();
      if (dropped.length) console.log(`  ${Model.modelName}: dropped ${dropped.join(", ")}`);
    }
  },
  async down() {
    /* indexes are derived from schemas; nothing to roll back */
  },
};
