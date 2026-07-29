import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import Content from "../models/Content.model.js";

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
  const { libraryName, tagline, aboutText, features, galleryImages, contactPhone, contactAddress, showLeaderboard } =
    req.body;

  const content = await getOrCreateContent();

  if (libraryName !== undefined) content.libraryName = libraryName;
  if (tagline !== undefined) content.tagline = tagline;
  if (aboutText !== undefined) content.aboutText = aboutText;
  if (features !== undefined) content.features = features;
  if (galleryImages !== undefined) content.galleryImages = galleryImages;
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