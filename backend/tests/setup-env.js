// Isolated configuration for the test run (never touches the real database)
process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "test-secret-that-is-long-enough-for-hs256-signing";
process.env.FRONTEND_ORIGIN = "http://localhost:4200";
process.env.UPLOAD_DIR = require("path").join(require("os").tmpdir(), "siarhub-test-uploads");
delete process.env.CLOUDINARY_URL;
delete process.env.CLOUDINARY_CLOUD_NAME;
delete process.env.SMTP_HOST;
