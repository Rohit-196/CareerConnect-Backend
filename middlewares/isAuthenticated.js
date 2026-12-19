
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import { User } from "../models/userModel.js";

const isAuthenticated = async (req, res, next) => {
  try {
    // 1. Check token
    const token = req.cookies?.token;

    if (!token || typeof token !== "string") {
      return res.status(401).json({
        message: "Authentication required. Please login first.",
        success: false,
      });
    }

    // 2. Check JWT secret
    if (!process.env.SECRET_KEY) {
      console.error("SECRET_KEY is missing.");

      return res.status(500).json({
        message: "Internal server error.",
        success: false,
      });
    }

    // 3. Verify JWT
    const decoded = jwt.verify(
      token,
      process.env.SECRET_KEY,
      {
        algorithms: ["HS256"],
      }
    );

    // 4. Validate token payload
    if (
      !decoded ||
      typeof decoded !== "object" ||
      typeof decoded.userId !== "string" ||
      !mongoose.isValidObjectId(decoded.userId)
    ) {
      return res.status(401).json({
        message: "Invalid authentication token.",
        success: false,
      });
    }

    // 5. Verify that user still exists
    const user = await User.findById(decoded.userId).select("_id");

    if (!user) {
      return res.status(401).json({
        message: "User account not found. Please login again.",
        success: false,
      });
    }

    // 6. Attach authenticated user ID
    req.id = user._id.toString();

    // 7. Continue
    return next();

  } catch (error) {
    if (error.name === "TokenExpiredError") {
      return res.status(401).json({
        message: "Session expired. Please login again.",
        success: false,
      });
    }

    if (
      error.name === "JsonWebTokenError" ||
      error.name === "NotBeforeError"
    ) {
      return res.status(401).json({
        message: "Invalid authentication token.",
        success: false,
      });
    }

    console.error("Authentication Middleware Error:", error);

    return res.status(500).json({
      message: "Internal server error during authentication.",
      success: false,
    });
  }
};

export default isAuthenticated;
