require("dotenv").config();

const express = require("express");
const cors = require("cors");
const path = require("path");

const dbConnect = require("./config/db-connect");

const authRoutes = require("./routes/auth-routes");
const userRoutes = require("./routes/user-routes");
const carRoutes = require("./routes/car-routes");
const reportRoutes = require("./routes/report-routes");

const app = express();

app.set("query parser", "extended");

app.use(
  cors({
    origin: process.env.FRONTEND_ORIGIN || "http://localhost:4200",
  })
);

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use("/api/v1/uploads", express.static(path.join(__dirname, "uploads")));

app.use("/api/v1/cars", carRoutes);
app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/users", userRoutes);
app.use("/api/v1/reports", reportRoutes);

app.get("/", (req, res) => {
  res.status(200).json({
    status: "success",
    message: "Car selling API is running",
    data: null,
  });
});

app.use((req, res) => {
  res.status(404).json({
    status: "fail",
    message: "Route not found",
    data: null,
  });
});

app.use((error, req, res, next) => {
  res.status(400).json({
    status: "error",
    message: error.message || "Something went wrong",
    data: null,
  });
});

const PORT = process.env.PORT || 5000;

dbConnect().then(() => {
  app.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
  });
});
