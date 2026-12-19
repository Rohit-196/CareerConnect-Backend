
import multer from "multer";
import path from "path";
import { fileTypeFromBuffer } from "file-type";

// Store uploaded files temporarily in memory
const storage = multer.memoryStorage();

// Allowed MIME types
const allowedTypes = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

// Allowed file extensions for each MIME type
const allowedExtensions = {
  "image/jpeg": [".jpg", ".jpeg"],
  "image/png": [".png"],
  "image/webp": [".webp"],
  "application/pdf": [".pdf"],
};

// Initial MIME type validation
const fileFilter = (req, file, cb) => {
  if (!allowedTypes.includes(file.mimetype)) {
    const error = new Error(
      "Invalid file type. Only JPG, PNG, WEBP and PDF files are allowed."
    );

    error.statusCode = 400;
    return cb(error);
  }

  cb(null, true);
};

// Configure Multer
const upload = multer({
  storage,
  fileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // Maximum 5 MB
    files: 1,
    fields: 20,
    parts: 21,
  },
});

// Validate actual file content after upload
export const singleUpload = (req, res, next) => {
  upload.single("file")(req, res, async (error) => {
    if (error) {
      return next(error);
    }

    // File is optional
    if (!req.file) {
      return next();
    }

    try {
      // Detect actual file type using file signature
      const detectedType = await fileTypeFromBuffer(req.file.buffer);

      if (!detectedType) {
        const fileError = new Error(
          "Unable to identify file content. Please upload a valid file."
        );

        fileError.statusCode = 400;
        return next(fileError);
      }

      // Verify detected MIME type
      if (!allowedTypes.includes(detectedType.mime)) {
        const fileError = new Error(
          "Invalid file content. Only JPG, PNG, WEBP and PDF files are allowed."
        );

        fileError.statusCode = 400;
        return next(fileError);
      }

      // Verify client MIME type against actual MIME type
      if (req.file.mimetype !== detectedType.mime) {
        const fileError = new Error(
          "File content does not match its declared file type."
        );

        fileError.statusCode = 400;
        return next(fileError);
      }

      // Verify file extension
      const extension = path
        .extname(req.file.originalname)
        .toLowerCase();

      const validExtensions = allowedExtensions[detectedType.mime];

      if (!validExtensions.includes(extension)) {
        const fileError = new Error(
          "File extension does not match the actual file content."
        );

        fileError.statusCode = 400;
        return next(fileError);
      }

      // File passed all validations
      return next();
    } catch (err) {
      console.error("File validation error:", err);

      const validationError = new Error(
        "Unable to validate uploaded file."
      );

      validationError.statusCode = 400;
      return next(validationError);
    }
  });
};
