import multer from "multer";
import ApiError from "../utils/ApiError.js";

// We keep the file in memory (as a Buffer) instead of writing it to disk first —
// it's then streamed straight to Cloudinary in the controller. Nothing ever
// touches our own server's filesystem, so there's no local file to clean up.
const storage = multer.memoryStorage();

const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];
const MAX_FILE_SIZE_MB = 5;

const fileFilter = (req, file, cb) => {
  if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
    return cb(new ApiError(400, "Only JPG, PNG, or WEBP images are allowed"));
  }
  cb(null, true);
};

const upload = multer({
  storage,
  fileFilter,
  limits: { fileSize: MAX_FILE_SIZE_MB * 1024 * 1024 },
});

export default upload;
