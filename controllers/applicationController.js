
import mongoose from "mongoose";

import { Application } from "../models/applicationModel.js";
import { Job } from "../models/jobModel.js";
import { User } from "../models/userModel.js";

// Check user role
const checkUserRole = async (userId, role) => {
  const user = await User.findById(userId).select("role");

  return Boolean(user && user.role === role);
};

// 1. Student applies for a job
export const applyJob = async (req, res) => {
  let createdApplicationId = null;

  try {
    const userId = req.id;
    const jobId = req.params.id;

    // Validate IDs
    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
        success: false,
      });
    }

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        message: "Invalid job ID.",
        success: false,
      });
    }

    // Only students can apply
    const isStudent = await checkUserRole(userId, "student");

    if (!isStudent) {
      return res.status(403).json({
        message: "Only students can apply for jobs.",
        success: false,
      });
    }

    // Check job existence
    const jobExists = await Job.exists({ _id: jobId });

    if (!jobExists) {
      return res.status(404).json({
        message: "Job not found.",
        success: false,
      });
    }

    // Create application
    const newApplication = await Application.create({
      job: jobId,
      applicant: userId,
    });

    createdApplicationId = newApplication._id;

    // Add application reference to job
    const updatedJob = await Job.findByIdAndUpdate(
      jobId,
      {
        $addToSet: {
          applications: newApplication._id,
        },
      },
      { new: true }
    );

    // Roll back if job no longer exists
    if (!updatedJob) {
      await Application.findByIdAndDelete(createdApplicationId);
      createdApplicationId = null;

      return res.status(404).json({
        message: "Job no longer exists.",
        success: false,
      });
    }

    return res.status(201).json({
      message: "Job applied successfully.",
      success: true,
    });
  } catch (error) {
    // Handle duplicate applications
    if (error.code === 11000) {
      return res.status(409).json({
        message: "You have already applied for this job.",
        success: false,
      });
    }

    // Clean up application if a later operation failed
    if (createdApplicationId) {
      try {
        await Application.findByIdAndDelete(createdApplicationId);
      } catch (cleanupError) {
        console.error(
          "Application cleanup error:",
          cleanupError.message
        );
      }
    }

    console.error("Apply Job Error:", error);

    return res.status(500).json({
      message: "Unable to apply for this job.",
      success: false,
    });
  }
};

// 2. Get jobs applied by the logged-in student
export const getAppliedJobs = async (req, res) => {
  try {
    const userId = req.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
        success: false,
      });
    }

    const isStudent = await checkUserRole(userId, "student");

    if (!isStudent) {
      return res.status(403).json({
        message: "Only students can view their applied jobs.",
        success: false,
      });
    }

    const applications = await Application.find({
      applicant: userId,
    })
      .sort({ createdAt: -1 })
      .populate({
        path: "job",
        select:
          "title description requirements salary experienceLevel location jobType position company createdAt updatedAt",
        populate: {
          path: "company",
          select: "name description website location logo",
        },
      });

    return res.status(200).json({
      application: applications,
      success: true,
    });
  } catch (error) {
    console.error("Get Applied Jobs Error:", error);

    return res.status(500).json({
      message: "Unable to fetch applied jobs.",
      success: false,
    });
  }
};

// 3. Recruiter views applicants for their own job
export const getApplicants = async (req, res) => {
  try {
    const userId = req.id;
    const jobId = req.params.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
        success: false,
      });
    }

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        message: "Invalid job ID.",
        success: false,
      });
    }

    const isRecruiter = await checkUserRole(userId, "recruiter");

    if (!isRecruiter) {
      return res.status(403).json({
        message: "Only recruiters can view applicants.",
        success: false,
      });
    }

    // Only the job owner can see its applicants
    const job = await Job.findOne({
      _id: jobId,
      created_by: userId,
    })
      .select(
        "title description requirements salary experienceLevel location jobType position company created_by applications createdAt updatedAt"
      )
      .populate({
        path: "applications",
        select: "applicant status createdAt updatedAt",
        options: {
          sort: {
            createdAt: -1,
          },
        },
        populate: {
          path: "applicant",
          select:
            "fullname email phoneNumber role profile.profilePhoto profile.bio profile.skills profile.resume profile.resumeOriginalName",
        },
      });

    if (!job) {
      return res.status(404).json({
        message:
          "Job not found or you are not authorized to view its applicants.",
        success: false,
      });
    }

    return res.status(200).json({
      job,
      success: true,
    });
  } catch (error) {
    console.error("Get Applicants Error:", error);

    return res.status(500).json({
      message: "Unable to fetch applicants.",
      success: false,
    });
  }
};

// 4. Recruiter updates application status
export const updateStatus = async (req, res) => {
  try {
    const userId = req.id;
    const applicationId = req.params.id;
    const status = req.body?.status;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Invalid authenticated user.",
        success: false,
      });
    }

    if (!mongoose.isValidObjectId(applicationId)) {
      return res.status(400).json({
        message: "Invalid application ID.",
        success: false,
      });
    }

    const isRecruiter = await checkUserRole(userId, "recruiter");

    if (!isRecruiter) {
      return res.status(403).json({
        message: "Only recruiters can update application status.",
        success: false,
      });
    }

    const allowedStatuses = ["pending", "accepted", "rejected"];

    if (
      typeof status !== "string" ||
      !allowedStatuses.includes(status.toLowerCase())
    ) {
      return res.status(400).json({
        message: "Status must be pending, accepted, or rejected.",
        success: false,
      });
    }

    // Find application
    const application = await Application.findById(applicationId);

    if (!application) {
      return res.status(404).json({
        message: "Application not found.",
        success: false,
      });
    }

    // Verify job ownership
    const job = await Job.exists({
      _id: application.job,
      created_by: userId,
    });

    if (!job) {
      return res.status(403).json({
        message: "You are not authorized to update this application.",
        success: false,
      });
    }

    application.status = status.toLowerCase();

    await application.save();

    return res.status(200).json({
      message: "Application status updated successfully.",
      success: true,
      application,
    });
  } catch (error) {
    console.error("Update Application Status Error:", error);

    return res.status(500).json({
      message: "Unable to update application status.",
      success: false,
    });
  }
};
