/** Fails fast on boot when required configuration is missing (no hard-coded secrets). */
const REQUIRED = ["MONGO_URI", "JWT_SECRET"];

const validateEnv = () => {
  const missing = REQUIRED.filter((k) => !process.env[k]);
  if (missing.length) {
    console.error(`Missing required environment variables: ${missing.join(", ")}. See backend/.env.example`);
    process.exit(1);
  }
  if (process.env.NODE_ENV === "production") {
    if (process.env.JWT_SECRET.length < 32) {
      console.error("JWT_SECRET must be at least 32 characters in production");
      process.exit(1);
    }
    if (!process.env.FRONTEND_ORIGIN) console.warn("FRONTEND_ORIGIN is not set; CORS will only allow localhost");
    if (!process.env.CLOUDINARY_URL && !process.env.CLOUDINARY_CLOUD_NAME) {
      console.warn("Cloudinary is not configured; uploads will be stored on ephemeral local disk");
    }
  }
};

module.exports = validateEnv;
