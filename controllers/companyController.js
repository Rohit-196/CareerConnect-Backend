
import mongoose from "mongoose";

import { Company } from "../models/companyModel.js";
import { User } from "../models/userModel.js";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

// Company validation limits
const LIMITS = {
  name: 120,
  description: 2000,
  website: 2048,
  location: 120,
};

// Allowed logo MIME types
const allowedLogoTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
];

// Check recruiter role
const checkRecruiter = async (userId) => {
  if (!mongoose.isValidObjectId(userId)) {
    return false;
  }

  const user = await User.findById(userId).select("role");

  return Boolean(user && user.role === "recruiter");
};

// Validate required text
const isValidRequiredString = (value, maxLength) => {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    value.trim().length <= maxLength
  );
};

// Validate optional text
const isValidOptionalString = (value, maxLength) => {
  return (
    typeof value === "string" &&
    value.trim().length <= maxLength
  );
};

// Validate website URL
const isValidWebsite = (value) => {
  if (typeof value !== "string") {
    return false;
  }

  const website = value.trim();

  if (!website) {
    return true;
  }

  if (website.length > LIMITS.website) {
    return false;
  }

  try {
    const parsedUrl = new URL(website);

    return (
      ["http:", "https:"].includes(parsedUrl.protocol) &&
      Boolean(parsedUrl.hostname) &&
      !parsedUrl.username &&
      !parsedUrl.password
    );
  } catch {
    return false;
  }
};

// Return safe company information
const getSafeCompany = (company) => {
  const data = company.toObject();

  const {
    userId,
    __v,
    ...safeCompany
  } = data;

  return safeCompany;
};

// Find company with a case-insensitive exact name match
const findCompanyByName = async (name) => {
  const escapedName = name.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );

  return Company.findOne({
    name: new RegExp(`^${escapedName}$`, "i"),
  });
};

// 1. Register a company
export const registerCompany = async (req, res) => {
  try {
    const userId = req.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    if (!(await checkRecruiter(userId))) {
      return res.status(403).json({
        message: "Only recruiters can register a company.",
        success: false,
      });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        message: "Invalid company details.",
        success: false,
      });
    }

    const { companyName } = req.body;

    if (!isValidRequiredString(companyName, LIMITS.name)) {
      return res.status(400).json({
        message: "Company name is required and cannot exceed 120 characters.",
        success: false,
      });
    }

    const normalizedName = companyName.trim();

    // Check duplicate company name
    const existingCompany = await findCompanyByName(
      normalizedName
    );

    if (existingCompany) {
      return res.status(409).json({
        message: "A company with this name is already registered.",
        success: false,
      });
    }

    const company = await Company.create({
      name: normalizedName,
      userId,
    });

    return res.status(201).json({
      message: "Company registered successfully.",
      company: getSafeCompany(company),
      success: true,
    });
  } catch (error) {
    console.error("Register Company Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "A company with this name is already registered.",
        success: false,
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: "Please provide valid company details.",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to register company.",
      success: false,
    });
  }
};

// 2. Get companies belonging to logged-in recruiter
export const getCompany = async (req, res) => {
  try {
    const userId = req.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    if (!(await checkRecruiter(userId))) {
      return res.status(403).json({
        message: "Only recruiters can view their companies.",
        success: false,
      });
    }

    const companies = await Company.find({
      userId,
    })
      .select("-userId -__v")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      companies,
      success: true,
    });
  } catch (error) {
    console.error("Get Companies Error:", error);

    return res.status(500).json({
      message: "Unable to fetch companies.",
      success: false,
    });
  }
};

// 3. Get public company details by ID
export const getCompanyById = async (req, res) => {
  try {
    const companyId = req.params.id;

    if (!mongoose.isValidObjectId(companyId)) {
      return res.status(400).json({
        message: "Invalid company ID.",
        success: false,
      });
    }

    const company = await Company.findById(companyId).select(
      "name description website location logo createdAt"
    );

    if (!company) {
      return res.status(404).json({
        message: "Company not found.",
        success: false,
      });
    }

    return res.status(200).json({
      company,
      success: true,
    });
  } catch (error) {
    console.error("Get Company By ID Error:", error);

    return res.status(500).json({
      message: "Unable to fetch company details.",
      success: false,
    });
  }
};

// 4. Update a company owned by logged-in recruiter
export const updateCompany = async (req, res) => {
  try {
    const userId = req.id;
    const companyId = req.params.id;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    if (!(await checkRecruiter(userId))) {
      return res.status(403).json({
        message: "Only recruiters can update company details.",
        success: false,
      });
    }

    if (!mongoose.isValidObjectId(companyId)) {
      return res.status(400).json({
        message: "Invalid company ID.",
        success: false,
      });
    }

    if (
      !req.body ||
      typeof req.body !== "object" ||
      Array.isArray(req.body)
    ) {
      return res.status(400).json({
        message: "Invalid company details.",
        success: false,
      });
    }

    // Verify company ownership
    const company = await Company.findOne({
      _id: companyId,
      userId,
    });

    if (!company) {
      return res.status(404).json({
        message:
          "Company not found or you are not authorized to update it.",
        success: false,
      });
    }

    const {
      name,
      description,
      website,
      location,
    } = req.body;

    // Reject requests without any changes
    const hasTextUpdate =
      name !== undefined ||
      description !== undefined ||
      website !== undefined ||
      location !== undefined;

    if (!hasTextUpdate && !req.file) {
      return res.status(400).json({
        message: "Please provide at least one company detail or logo to update.",
        success: false,
      });
    }

    // Validate and update company name
    if (name !== undefined) {
      if (!isValidRequiredString(name, LIMITS.name)) {
        return res.status(400).json({
          message: "Company name must be non-empty and cannot exceed 120 characters.",
          success: false,
        });
      }

      const normalizedName = name.trim();

      const existingCompany = await findCompanyByName(
        normalizedName
      );

      if (
        existingCompany &&
        existingCompany._id.toString() !== companyId
      ) {
        return res.status(409).json({
          message: "Another company already uses this name.",
          success: false,
        });
      }

      company.name = normalizedName;
    }

    // Validate and update description
    if (description !== undefined) {
      if (
        !isValidOptionalString(
          description,
          LIMITS.description
        )
      ) {
        return res.status(400).json({
          message: "Description must be text and cannot exceed 2000 characters.",
          success: false,
        });
      }

      company.description = description.trim();
    }

    // Validate and update website
    if (website !== undefined) {
      if (!isValidWebsite(website)) {
        return res.status(400).json({
          message: "Please enter a valid HTTP or HTTPS website URL.",
          success: false,
        });
      }

      company.website = website.trim();
    }

    // Validate and update location
    if (location !== undefined) {
      if (
        !isValidOptionalString(
          location,
          LIMITS.location
        )
      ) {
        return res.status(400).json({
          message: "Location cannot exceed 120 characters.",
          success: false,
        });
      }

      company.location = location.trim();
    }

    // Upload company logo
    if (req.file) {
      if (!allowedLogoTypes.includes(req.file.mimetype)) {
        return res.status(400).json({
          message: "Only JPG, PNG and WEBP logos are allowed.",
          success: false,
        });
      }

      const fileUri = getDataUri(req.file);

      const cloudResponse = await cloudinary.uploader.upload(
        fileUri.content,
        {
          resource_type: "image",
          folder: "careerconnect/company-logos",
        }
      );

      company.logo = cloudResponse.secure_url;
    }

    await company.save();

    return res.status(200).json({
      message: "Company information updated successfully.",
      company: getSafeCompany(company),
      success: true,
    });
  } catch (error) {
    console.error("Update Company Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "Another company already uses this name.",
        success: false,
      });
    }

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: "Please check the company details.",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to update company information.",
      success: false,
    });
  }
};
