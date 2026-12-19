
import mongoose from "mongoose";

import { Job } from "../models/jobModel.js";
import { Company } from "../models/companyModel.js";
import { User } from "../models/userModel.js";

// Validation limits
const LIMITS = {
  title: 120,
  description: 5000,
  location: 120,
  jobType: 50,
  requirement: 100,
  maxRequirements: 30,
  maxSalary: 100000000,
  maxExperience: 60,
  maxPosition: 10000,
  keyword: 100,
};

// Check whether the authenticated user is a recruiter
const isRecruiter = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    return false;
  }

  const user = await User.findById(userId).select("role");

  return Boolean(user && user.role === "recruiter");
};

// Fields safe to expose when populating company details
const companyFields = "name description website location logo";

// Validate a required text field
const isValidText = (value, maxLength) => {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
};

// Validate numeric input without accepting objects or arrays
const parseNumber = (value) => {
  if (
    !["string", "number"].includes(typeof value) ||
    (typeof value === "string" && !value.trim())
  ) {
    return null;
  }

  const number = Number(value);

  return Number.isFinite(number) ? number : null;
};

// 1. Recruiter posts a new job
export const postJob = async (req, res) => {
  try {
    const userId = req.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    if (!(await isRecruiter(userId))) {
      return res.status(403).json({
        message: "Only recruiters can post jobs.",
        success: false,
      });
    }

    // Validate request body
    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        message: "Invalid job details.",
        success: false,
      });
    }

    const {
      title,
      description,
      requirements,
      salary,
      location,
      jobType,
      experience,
      position,
      companyID,
    } = req.body;

    // Validate text fields
    if (!isValidText(title, LIMITS.title)) {
      return res.status(400).json({
        message: "Job title is required and must not exceed 120 characters.",
        success: false,
      });
    }

    if (!isValidText(description, LIMITS.description)) {
      return res.status(400).json({
        message: "Job description is required and must not exceed 5000 characters.",
        success: false,
      });
    }

    if (!isValidText(location, LIMITS.location)) {
      return res.status(400).json({
        message: "Please provide a valid job location.",
        success: false,
      });
    }

    if (!isValidText(jobType, LIMITS.jobType)) {
      return res.status(400).json({
        message: "Please provide a valid job type.",
        success: false,
      });
    }

    // Validate requirements
    let requirementsArray;

    if (Array.isArray(requirements)) {
      requirementsArray = requirements;
    } else if (typeof requirements === "string") {
      requirementsArray = requirements.split(",");
    } else {
      return res.status(400).json({
        message: "Requirements must be an array or comma-separated string.",
        success: false,
      });
    }

    if (
      requirementsArray.length === 0 ||
      requirementsArray.length > LIMITS.maxRequirements ||
      requirementsArray.some(
        (item) =>
          typeof item !== "string" ||
          !item.trim() ||
          item.trim().length > LIMITS.requirement
      )
    ) {
      return res.status(400).json({
        message: "Provide between 1 and 30 valid requirements. Each must not exceed 100 characters.",
        success: false,
      });
    }

    const cleanedRequirements = requirementsArray.map((item) =>
      item.trim()
    );

    // Validate salary
    const salaryValue = parseNumber(salary);

    if (
      salaryValue === null ||
      salaryValue < 0 ||
      salaryValue > LIMITS.maxSalary
    ) {
      return res.status(400).json({
        message: "Salary must be a valid number between 0 and 100000000.",
        success: false,
      });
    }

    // Validate experience
    const experienceValue = parseNumber(experience);

    if (
      experienceValue === null ||
      experienceValue < 0 ||
      experienceValue > LIMITS.maxExperience
    ) {
      return res.status(400).json({
        message: "Experience must be between 0 and 60 years.",
        success: false,
      });
    }

    // Validate position
    if (
      !["string", "number"].includes(typeof position) ||
      !String(position).trim() ||
      !/^\d+$/.test(String(position).trim())
    ) {
      return res.status(400).json({
        message: "Position must be a positive whole number.",
        success: false,
      });
    }

    const positionValue = Number(position);

    if (
      !Number.isSafeInteger(positionValue) ||
      positionValue < 1 ||
      positionValue > LIMITS.maxPosition
    ) {
      return res.status(400).json({
        message: "Position must be between 1 and 10000.",
        success: false,
      });
    }

    // Validate company ID
    if (
      typeof companyID !== "string" ||
      !mongoose.isValidObjectId(companyID)
    ) {
      return res.status(400).json({
        message: "Invalid company ID.",
        success: false,
      });
    }

    // Verify company ownership
    const company = await Company.findOne({
      _id: companyID,
      userId,
    });

    if (!company) {
      return res.status(403).json({
        message: "You are not authorized to post jobs for this company.",
        success: false,
      });
    }

    // Create job
    const job = await Job.create({
      title: title.trim(),
      description: description.trim(),
      requirements: cleanedRequirements,
      salary: salaryValue,
      location: location.trim(),
      jobType: jobType.trim(),
      experienceLevel: experienceValue,
      position: String(positionValue),
      company: company._id,
      created_by: userId,
    });

    return res.status(201).json({
      message: "Job posted successfully.",
      job,
      success: true,
    });
  } catch (error) {
    console.error("Post Job Error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: "Please provide valid job details.",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to post job.",
      success: false,
    });
  }
};

// 2. Get all jobs with keyword search
export const getAllJobs = async (req, res) => {
  try {
    const keyword = req.query.keyword ?? "";

    if (
      typeof keyword !== "string" ||
      keyword.trim().length > LIMITS.keyword
    ) {
      return res.status(400).json({
        message: "Search keyword must be text and cannot exceed 100 characters.",
        success: false,
      });
    }

    const trimmedKeyword = keyword.trim();

    // Escape special regex characters
    const safeKeyword = trimmedKeyword.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const query = safeKeyword
      ? {
          $or: [
            {
              title: new RegExp(safeKeyword, "i"),
            },
            {
              description: new RegExp(safeKeyword, "i"),
            },
          ],
        }
      : {};

    const jobs = await Job.find(query)
      .select("-applications -created_by")
      .populate({
        path: "company",
        select: companyFields,
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      jobs,
      success: true,
    });
  } catch (error) {
    console.error("Get All Jobs Error:", error);

    return res.status(500).json({
      message: "Unable to fetch jobs.",
      success: false,
    });
  }
};

// 3. Get a single job by ID
export const getJobById = async (req, res) => {
  try {
    const jobId = req.params.id;

    if (!mongoose.isValidObjectId(jobId)) {
      return res.status(400).json({
        message: "Invalid job ID.",
        success: false,
      });
    }

    const job = await Job.findById(jobId)
      .select("-applications -created_by")
      .populate({
        path: "company",
        select: companyFields,
      });

    if (!job) {
      return res.status(404).json({
        message: "Job not found.",
        success: false,
      });
    }

    return res.status(200).json({
      job,
      success: true,
    });
  } catch (error) {
    console.error("Get Job By ID Error:", error);

    return res.status(500).json({
      message: "Unable to fetch job details.",
      success: false,
    });
  }
};

// 4. Recruiter gets only their own posted jobs
export const getAdminJobs = async (req, res) => {
  try {
    const userId = req.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    if (!(await isRecruiter(userId))) {
      return res.status(403).json({
        message: "Only recruiters can view their posted jobs.",
        success: false,
      });
    }

    const jobs = await Job.find({
      created_by: userId,
    })
      .select("-applications")
      .populate({
        path: "company",
        select: companyFields,
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      jobs,
      success: true,
    });
  } catch (error) {
    console.error("Get Recruiter Jobs Error:", error);

    return res.status(500).json({
      message: "Unable to fetch your posted jobs.",
      success: false,
    });
  }
};
