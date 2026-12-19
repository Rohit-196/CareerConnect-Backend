
import "dotenv/config";

import express from "express";
import cookieParser from "cookie-parser";
import cors from "cors";

import connectDatabase from "./utils/database.js";
import mongoSanitize from "@exortek/express-mongo-sanitize";
import userRoute from "./routes/userRoute.js";
import companyRoute from "./routes/companyRoute.js";
import jobRoute from "./routes/jobRoute.js";
import applicationRoute from "./routes/applicationRoute.js";

const app = express();

// CORS configuration
const allowedOrigins = (
  process.env.FRONTEND_URL || "http://localhost:5173"
)
  .split(",")
  .map((origin) => origin.trim());

// Global middleware
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true,
  })
);

app.use(express.json({ limit: "10mb" }));
app.use(express.urlencoded({ extended: true, limit: "10mb" }));

// NoSQL injection protection
app.use(mongoSanitize());

app.use(cookieParser());

// Health check
app.get("/home", (req, res) => {
  return res.status(200).json({
    message: "CareerConnect API is working",
    success: true,
  });
});

// API routes
app.use("/api/v1/user", userRoute);
app.use("/api/v1/company", companyRoute);
app.use("/api/v1/job", jobRoute);
app.use("/api/v1/application", applicationRoute);

// Handle unknown routes
app.use((req, res) => {
  return res.status(404).json({
    message: "API route not found.",
    success: false,
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error("Server Error:", err.message);

  // Multer errors
  if (err.name === "MulterError") {
    const message =
      err.code === "LIMIT_FILE_SIZE"
        ? "File size must not exceed 5 MB."
        : err.code === "LIMIT_UNEXPECTED_FILE"
          ? "Unexpected file field."
          : "File upload failed.";

    return res.status(400).json({
      message,
      success: false,
    });
  }

  // File type validation error from multer.js
  if (err.message?.startsWith("Invalid file type")) {
    return res.status(400).json({
      message: err.message,
      success: false,
    });
  }

  return res.status(500).json({
    message: "Internal server error.",
    success: false,
  });
});

// Start server only after database connection
const PORT = process.env.PORT || 3000;

const startServer = async () => {
  try {
    await connectDatabase();

    app.listen(PORT, () => {
      console.log(`Server running at port ${PORT}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    process.exit(1);
  }
};

startServer();
