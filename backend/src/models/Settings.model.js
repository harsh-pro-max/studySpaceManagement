import mongoose from "mongoose";

// Singleton — only one document. Holds library-wide settings that
// admin may need to change over time (currently: total seat capacity).
const settingsSchema = new mongoose.Schema(
  {
    totalSeats: {
      type: Number,
      default: 100,
      min: 1,
    },
    wifiSsid: {
      type: String,
      default: "Library-WiFi",
    },
    wifiPassword: {
      type: String,
      default: "changeMe123",
    },
  },
  
  { timestamps: true }
);

const Settings = mongoose.model("Settings", settingsSchema);
export default Settings;