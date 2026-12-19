
import DataUriParser from "datauri/parser.js";
import path from "path";

const getDataUri = (file) => {
  // Check uploaded file
  if (
    !file ||
    typeof file.originalname !== "string" ||
    !Buffer.isBuffer(file.buffer) ||
    file.buffer.length === 0
  ) {
    throw new Error("Invalid file. Please upload a valid file.");
  }

  // Get lowercase extension
  const extName = path.extname(file.originalname).toLowerCase();

  // Allow only supported extensions
  const allowedExtensions = [".jpg", ".jpeg", ".png", ".webp", ".pdf"];

  if (!allowedExtensions.includes(extName)) {
    throw new Error(
      "Unsupported file extension. Only JPG, PNG, WEBP and PDF files are allowed."
    );
  }

  // Convert file into Data URI
  const parser = new DataUriParser();

  return parser.format(extName, file.buffer);
};

export default getDataUri;
