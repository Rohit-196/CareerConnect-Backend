
import mongoose from "mongoose";

// Enable MongoDB query filter sanitization
mongoose.set("sanitizeFilter", true);

const connectDatabase = async () => {
  try {
    if (!process.env.MONGO_URI) {
      throw new Error("MONGO_URI is missing in environment variables.");
    }

    await mongoose.connect(process.env.MONGO_URI);

    console.log("MongoDB connected successfully.");
    console.log("Mongoose query sanitization enabled.");

  } catch (error) {
    console.error("MongoDB connection failed:", error.message);

    throw error;
  }
};

export default connectDatabase;
