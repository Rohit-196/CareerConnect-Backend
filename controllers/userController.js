import { User } from "../models/userModel.js";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import mongoose from "mongoose";
import getDataUri from "../utils/datauri.js";
import cloudinary from "../utils/cloudinary.js";

// Cookie configuration
const isProduction = process.env.NODE_ENV === "production";

const cookieOptions = {
  maxAge: 24 * 60 * 60 * 1000,
  httpOnly: true,
  secure: isProduction,
  sameSite: isProduction ? "none" : "lax",
};

// Validate phone number
const isValidPhoneNumber = (phone) => {
  return (
    typeof phone === "string" && /^\+?[0-9\s()-]{7,20}$/.test(phone.trim())
  );
};

// Return safe user data without password
const getSafeUser = (user) => ({
  _id: user._id,
  fullname: user.fullname,
  email: user.email,
  phoneNumber: user.phoneNumber,
  role: user.role,
  profile: user.profile,
});

// REGISTER
export const register = async (req, res) => {
  try {
    const { fullname, email, phoneNumber, password, role } = req.body;

    // Validate required fields
    if (
      typeof fullname !== "string" ||
      typeof email !== "string" ||
      typeof phoneNumber !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string" ||
      !fullname.trim() ||
      !email.trim() ||
      !phoneNumber.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "All required fields must be filled correctly.",
        success: false,
      });
    }

    if (!["student", "recruiter"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role selected.",
        success: false,
      });
    }

    if (fullname.trim().length < 2) {
      return res.status(400).json({
        message: "Full name must contain at least 2 characters.",
        success: false,
      });
    }

    if (password.length < 8) {
      return res.status(400).json({
        message: "Password must be at least 8 characters.",
        success: false,
      });
    }

    if (!isValidPhoneNumber(phoneNumber)) {
      return res.status(400).json({
        message: "Please enter a valid phone number.",
        success: false,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailRegex.test(normalizedEmail)) {
      return res.status(400).json({
        message: "Please enter a valid email address.",
        success: false,
      });
    }

    const existingUser = await User.findOne({
      email: normalizedEmail,
    });

    if (existingUser) {
      return res.status(409).json({
        message: "An account already exists with this email.",
        success: false,
      });
    }

    let profilePhoto = "";

    // Profile photo is optional
    if (req.file) {
      if (!req.file.mimetype?.startsWith("image/")) {
        return res.status(400).json({
          message: "Please upload a valid profile image.",
          success: false,
        });
      }

      const fileUri = getDataUri(req.file);

      const cloudResponse = await cloudinary.uploader.upload(fileUri.content, {
        resource_type: "image",
      });

      profilePhoto = cloudResponse.secure_url;
    }

    // Hash password before saving
    const hashedPassword = await bcrypt.hash(password, 12);

    const user = await User.create({
      fullname: fullname.trim(),
      email: normalizedEmail,
      phoneNumber: phoneNumber.trim(),
      password: hashedPassword,
      role,
      profile: {
        profilePhoto,
      },
    });

    return res.status(201).json({
      message: "Account created successfully.",
      success: true,
    });
  } catch (error) {
    console.error("Register Error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        message: "An account already exists with this email.",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to create account. Please try again.",
      success: false,
    });
  }
};

// LOGIN
export const login = async (req, res) => {
  try {
    const { email, password, role } = req.body;

    if (
      typeof email !== "string" ||
      typeof password !== "string" ||
      typeof role !== "string" ||
      !email.trim() ||
      !password
    ) {
      return res.status(400).json({
        message: "Email, password and role are required.",
        success: false,
      });
    }

    if (!["student", "recruiter"].includes(role)) {
      return res.status(400).json({
        message: "Invalid role selected.",
        success: false,
      });
    }

    if (!process.env.SECRET_KEY) {
      console.error("SECRET_KEY is missing.");

      return res.status(500).json({
        message: "Internal server error.",
        success: false,
      });
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      return res.status(401).json({
        message: "Incorrect email or password.",
        success: false,
      });
    }

    const isPasswordMatch = await bcrypt.compare(password, user.password);

    if (!isPasswordMatch || role !== user.role) {
      return res.status(401).json({
        message: "Incorrect email, password or selected role.",
        success: false,
      });
    }

    const token = jwt.sign(
      {
        userId: user._id,
      },
      process.env.SECRET_KEY,
      {
        expiresIn: "1d",
      },
    );

    return res
      .status(200)
      .cookie("token", token, cookieOptions)
      .json({
        message: `Welcome back ${user.fullname}.`,
        user: getSafeUser(user),
        success: true,
      });
  } catch (error) {
    console.error("Login Error:", error);

    return res.status(500).json({
      message: "Unable to login. Please try again.",
      success: false,
    });
  }
};

// LOGOUT
export const logout = async (req, res) => {
  try {
    return res
      .status(200)
      .clearCookie("token", {
        httpOnly: true,
        secure: isProduction,
        sameSite: isProduction ? "none" : "lax",
      })
      .json({
        message: "Logged out successfully.",
        success: true,
      });
  } catch (error) {
    console.error("Logout Error:", error);

    return res.status(500).json({
      message: "Unable to logout.",
      success: false,
    });
  }
};

// UPDATE PROFILE

export const updateProfile = async (req, res) => {
  try {
    const userId = req.id;

    const { fullname, email, phoneNumber, bio, skills } = req.body;

    if (!mongoose.isValidObjectId(userId)) {
      return res.status(401).json({
        message: "Authentication required.",
        success: false,
      });
    }

    const user = await User.findById(userId);

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
        success: false,
      });
    }

    // Update email
    if (email !== undefined) {
      if (typeof email !== "string" || !email.trim()) {
        return res.status(400).json({
          message: "Please enter a valid email address.",
          success: false,
        });
      }

      const normalizedEmail = email.trim().toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailRegex.test(normalizedEmail)) {
        return res.status(400).json({
          message: "Please enter a valid email address.",
          success: false,
        });
      }

      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: mongoose.trusted({ $ne: userId }),
      });

      if (existingUser) {
        return res.status(409).json({
          message: "This email is already registered.",
          success: false,
        });
      }

      user.email = normalizedEmail;
    }

    // Update fullname
    if (fullname !== undefined) {
      if (typeof fullname !== "string" || !fullname.trim()) {
        return res.status(400).json({
          message: "Full name cannot be empty.",
          success: false,
        });
      }

      user.fullname = fullname.trim();
    }

    // Update phone number
    if (phoneNumber !== undefined) {
      if (!isValidPhoneNumber(phoneNumber)) {
        return res.status(400).json({
          message: "Please enter a valid phone number.",
          success: false,
        });
      }

      user.phoneNumber = phoneNumber.trim();
    }

    // Update bio
    if (bio !== undefined) {
      if (typeof bio !== "string") {
        return res.status(400).json({
          message: "Bio must be a string.",
          success: false,
        });
      }

      user.profile.bio = bio.trim();
    }

    // Update skills
    if (skills !== undefined) {
      let skillsArray;

      if (Array.isArray(skills)) {
        skillsArray = skills;
      } else if (typeof skills === "string") {
        skillsArray = skills.split(",");
      } else {
        return res.status(400).json({
          message: "Skills must be a string or array.",
          success: false,
        });
      }

      if (skillsArray.some((skill) => typeof skill !== "string")) {
        return res.status(400).json({
          message: "Each skill must be a string.",
          success: false,
        });
      }

      user.profile.skills = skillsArray
        .map((skill) => skill.trim())
        .filter(Boolean);
    }

    // Upload profile photo or resume
    if (req.file) {
      const file = req.file;
      const fileUri = getDataUri(file);

      // Profile photo upload
      if (["image/jpeg", "image/png", "image/webp"].includes(file.mimetype)) {
        const cloudResponse = await cloudinary.uploader.upload(
          fileUri.content,
          {
            resource_type: "image",
            folder: "careerconnect/profile-photos",
          },
        );

        user.profile.profilePhoto = cloudResponse.secure_url;
      }

      // Resume upload
      else if (
        file.mimetype === "application/pdf" &&
        file.originalname.toLowerCase().endsWith(".pdf")
      ) {
        const cloudResponse = await cloudinary.uploader.upload(
          fileUri.content,
          {
            resource_type: "raw",
            folder: "careerconnect/resumes",
            use_filename: true,
            unique_filename: false,
            filename_override: file.originalname,
          },
        );

        user.profile.resume = cloudResponse.secure_url;
        user.profile.resumeOriginalName = file.originalname;
      }

      // Reject unsupported files
      else {
        return res.status(400).json({
          message: "Please upload a valid profile photo or PDF resume.",
          success: false,
        });
      }
    }

    await user.save();

    return res.status(200).json({
      message: "Profile updated successfully.",
      user: getSafeUser(user),
      success: true,
    });
  } catch (error) {
    console.error("Update Profile Error:", error);

    if (error instanceof mongoose.Error.ValidationError) {
      return res.status(400).json({
        message: "Please check the profile details.",
        success: false,
      });
    }

    if (error.code === 11000) {
      return res.status(409).json({
        message: "This email is already registered.",
        success: false,
      });
    }

    return res.status(500).json({
      message: "Unable to update profile. Please try again.",
      success: false,
    });
  }
};

export const getResume = async (req, res) => {
  try {
    const user = await User.findById(req.id).select(
      "profile.resume profile.resumeOriginalName"
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found.",
        success: false,
      });
    }

    const resumeUrl = user.profile?.resume;
    const originalName = user.profile?.resumeOriginalName;

    if (!resumeUrl || !originalName) {
      return res.status(404).json({
        message: "Resume not found. Please upload your resume first.",
        success: false,
      });
    }

    // Only allow files hosted on your Cloudinary account.
    const parsedUrl = new URL(resumeUrl);

    if (
      parsedUrl.protocol !== "https:" ||
      parsedUrl.hostname !== "res.cloudinary.com" ||
      parsedUrl.pathname.split("/")[1] !== "dntaczyw"
    ) {
      return res.status(400).json({
        message: "Invalid resume URL.",
        success: false,
      });
    }

    // Fetch the PDF from Cloudinary.
    const cloudResponse = await fetch(resumeUrl, {
      redirect: "error",
    });

    if (!cloudResponse.ok) {
      return res.status(502).json({
        message: "Unable to retrieve your resume from storage.",
        success: false,
      });
    }

    const pdfBuffer = Buffer.from(await cloudResponse.arrayBuffer());

    // Use the original filename stored in MongoDB.
    const safeFilename = originalName
      .replace(/[\r\n"\\/]/g, "_")
      .replace(/[^\x20-\x7E]/g, "_");

    const encodedFilename = encodeURIComponent(originalName);

    const disposition = req.query.download === "true"
      ? "attachment"
      : "inline";

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `${disposition}; filename="${safeFilename}"; filename*=UTF-8''${encodedFilename}`
    );
    res.setHeader("Content-Length", pdfBuffer.length);
    res.setHeader("Cache-Control", "private, no-store");

    return res.status(200).end(pdfBuffer);
  } catch (error) {
    console.error("Get Resume Error:", error);

    return res.status(500).json({
      message: "Unable to open your resume. Please try again.",
      success: false,
    });
  }
};