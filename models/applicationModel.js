
import mongoose from "mongoose";

const applicationsSchema = new mongoose.Schema(
  {
    job: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Job",
      required: true,
    },

    applicant: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected"],
      default: "pending",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate applications by the same user for the same job.
applicationsSchema.index(
  { job: 1, applicant: 1 },
  { unique: true }
);

export const Application = mongoose.model(
  "Application",
  applicationsSchema
);
