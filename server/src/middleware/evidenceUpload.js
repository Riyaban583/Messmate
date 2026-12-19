import multer from "multer";

const MAX_FILES = 5;
const MAX_FILE_SIZE = 15 * 1024 * 1024;
const MAX_TOTAL_SIZE = 40 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "video/mp4", "video/webm"]);

const parser = multer({
  storage: multer.memoryStorage(),
  limits: { files: MAX_FILES, fileSize: MAX_FILE_SIZE, fields: 10, fieldSize: 16 * 1024, fieldNameSize: 100 },
  fileFilter: (req, file, callback) => {
    if (!ACCEPTED_TYPES.has(file.mimetype)) {
      callback(new Error("Only JPG, JPEG, PNG, WEBP, MP4, and WEBM files are supported."));
      return;
    }
    callback(null, true);
  },
}).array("media", MAX_FILES);

export const uploadEvidenceFiles = (req, res, next) => {
  parser(req, res, (error) => {
    if (error) {
      const tooLarge = ["LIMIT_FILE_SIZE", "LIMIT_FILE_COUNT", "LIMIT_FIELD_COUNT", "LIMIT_FIELD_VALUE"].includes(error.code);
      return res.status(tooLarge ? 413 : 400).json({
        success: false,
        message: tooLarge
          ? "Upload up to 5 files, with each file no larger than 15 MB."
          : error.message,
      });
    }

    const totalSize = (req.files || []).reduce((total, file) => total + file.size, 0);
    if (totalSize > MAX_TOTAL_SIZE) {
      return res.status(413).json({
        success: false,
        message: "The combined upload size must be 40 MB or less.",
      });
    }

    next();
  });
};
