
import express from "express";

import isAuthenticated from "../middlewares/isAuthenticated.js";

import {
  getAdminJobs,
  getAllJobs,
  getJobById,
  postJob,
} from "../controllers/jobController.js";

const router = express.Router();

// Public routes
router.get("/get", getAllJobs);
router.get("/get/:id", getJobById);

// Protected routes
router.post("/post", isAuthenticated, postJob);
router.get("/getadminjobs", isAuthenticated, getAdminJobs);

export default router;
