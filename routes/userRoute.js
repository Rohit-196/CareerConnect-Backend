
import express from "express";

import {
  login,
  logout,
  register,
  updateProfile,
  getResume,
} from "../controllers/userController.js";

import { singleUpload } from "../middlewares/multer.js";
import isAuthenticated from "../middlewares/isAuthenticated.js";

const router = express.Router();

// Public routes
router.post("/register", singleUpload, register);
router.post("/login", login);

// Protected routes
router.post("/logout", isAuthenticated, logout);
router.post("/update/profile", isAuthenticated, singleUpload, updateProfile);

// Resume routes
router.get("/resume", isAuthenticated, getResume);

export default router;
