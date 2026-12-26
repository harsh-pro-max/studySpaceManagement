import streamifier from "streamifier";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import Content from "../models/Content.model.js";
import Shift from "../models/Shift.model.js";
import cloudinary from "../config/cloudinary.js";

const CLOUDINARY_FOLDER = "study-space/gallery";

// Streams a Buffer (from multer memory storage) up to Cloudinary without
// ever writing it to disk on our own server.
const streamUploadToCloudinary = (buffer) =>
  new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: CLOUDINARY_FOLDER, resource_type: "image" },
      (error, result) => {
        if (error) return reject(error);
        resolve(result);
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });

// Helper: fetch the single content doc, creating it with defaults if it doesn't exist yet
const getOrCreateContent = async () => {
  let content = await Content.findOne();
  if (!content) {
    content = await Content.create({});
  }
  return content;
};

// PUBLIC: anyone visiting the homepage can read this, no login needed
export const getPublicContent = asyncHandler(async (req, res) => {
  const content = await getOrCreateContent();
  return res.status(200).json(new ApiResponse(200, content));
});

// ADMIN: update the general homepage fields (name, tagline, about, features, gallery, contact)
export const updateContent = asyncHandler(async (req, res) => {
  // Note: galleryImages is intentionally NOT accepted here anymore.
  // Images now go through the dedicated upload/delete endpoints below,
  // which manage the Cloudinary asset (publicId) alongside the URL.
  const { libraryName, tagline, aboutText, features, contactPhone, contactAddress, showLeaderboard } =
    req.body;

  const content = await getOrCreateContent();

  if (libraryName !== undefined) content.libraryName = libraryName;
  if (tagline !== undefined) content.tagline = tagline;
  if (aboutText !== undefined) content.aboutText = aboutText;
  if (features !== undefined) content.features = features;
  if (contactPhone !== undefined) content.contactPhone = contactPhone;
  if (contactAddress !== undefined) content.contactAddress = contactAddress;
  if (showLeaderboard !== undefined) content.showLeaderboard = showLeaderboard;

  await content.save();
  return res.status(200).json(new ApiResponse(200, content, "Homepage updated"));
});

// ADMIN: add a notice (e.g. "Library closed on 15th Aug")
export const addNotice = asyncHandler(async (req, res) => {
  const { message } = req.body;
  if (!message) throw new ApiError(400, "Notice message is required");

  const content = await getOrCreateContent();
  content.notices.unshift({ message }); // newest first
  await content.save();

  return res.status(201).json(new ApiResponse(201, content, "Notice added"));
});

// ADMIN: delete a notice by its subdocument id
export const deleteNotice = asyncHandler(async (req, res) => {
  const { noticeId } = req.params;

  const content = await getOrCreateContent();
  content.notices = content.notices.filter((n) => n._id.toString() !== noticeId);
  await content.save();

  return res.status(200).json(new ApiResponse(200, content, "Notice deleted"));
});

// ADMIN: upload a gallery image file straight to Cloudinary.
// Expects multipart/form-data with the file under the field name "image"
// (see upload.middleware.js — multer keeps it in memory, nothing is saved
// to our own server's disk).
export const uploadGalleryImage = asyncHandler(async (req, res) => {
  if (!req.file) throw new ApiError(400, "No image file was uploaded");

  const result = await streamUploadToCloudinary(req.file.buffer);

  const content = await getOrCreateContent();
  content.galleryImages.push({ url: result.secure_url, publicId: result.public_id });
  await content.save();

  return res.status(201).json(new ApiResponse(201, content, "Image uploaded"));
});

// ADMIN: remove a gallery image — deletes it from Cloudinary AND from the document,
// so no orphaned images are left sitting in the Cloudinary account.
export const deleteGalleryImage = asyncHandler(async (req, res) => {
  const { imageId } = req.params; // subdocument _id of the gallery image entry

  const content = await getOrCreateContent();
  const image = content.galleryImages.id(imageId);
  if (!image) throw new ApiError(404, "Image not found");

  await cloudinary.uploader.destroy(image.publicId);

  content.galleryImages = content.galleryImages.filter((img) => img._id.toString() !== imageId);
  await content.save();

  return res.status(200).json(new ApiResponse(200, content, "Image deleted"));
});

// PUBLIC: fetch available active shifts for student self-registration
export const getPublicShifts = asyncHandler(async (req, res) => {
  const shifts = await Shift.find({ isActive: true }).select("name startTime endTime price");
  return res.status(200).json(new ApiResponse(200, shifts, "Shifts fetched successfully"));
});