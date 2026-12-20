import mongoose from "mongoose";

// This is a SINGLETON collection — only one document will ever exist.
// It holds everything shown on the public homepage, editable by admin.
const noticeSchema = new mongoose.Schema(
  {
    message: { type: String, required: true },
  },
  { timestamps: true }
);

const contentSchema = new mongoose.Schema(
  {
    libraryName: {
      type: String,
      default: "Bhabhua Study Space",
    },
    tagline: {
      type: String,
      default: "A quiet, affordable place to study — with Wi-Fi and a seat that's yours.",
    },
    aboutText: {
      type: String,
      default: "",
    },
    features: [{ type: String }], // e.g. "24x7 Wi-Fi", "100 seats", "AC Hall"
    galleryImages: [
      {
        url: { type: String, required: true }, // secure_url returned by Cloudinary
        publicId: { type: String, required: true }, // needed to delete the image from Cloudinary later
      },
    ],
    notices: [noticeSchema],
    showLeaderboard: {
      type: Boolean,
      default: true,
    },
    contactPhone: {
      type: String,
      default: "",
    },
        contactAddress: {
      type: String,
      default: "Bhabhua, Bihar",
    },

  },
  { timestamps: true }
);

const Content = mongoose.model("Content", contentSchema);
export default Content;