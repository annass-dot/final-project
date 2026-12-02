const mongoose = require("mongoose");

mongoose.set("strictQuery", true);

const dbConnect = async (uri = process.env.MONGO_URI) => {
  try {
    await mongoose.connect(uri, {
      dbName: process.env.DB_NAME,
      serverSelectionTimeoutMS: 10000,
      // indexes are created by migrations in production, automatically in dev/test
      autoIndex: process.env.NODE_ENV !== "production",
    });
    console.log("MongoDB connected successfully");
  } catch (error) {
    console.error("MongoDB connection error:", error.message);
    process.exit(1);
  }
};

module.exports = dbConnect;
