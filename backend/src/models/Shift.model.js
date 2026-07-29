import mongoose from "mongoose";

const shiftSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true, // e.g. "Morning (6 AM - 10 AM)"
    },
    startTime: {
      type: String,
      required: true, // "06:00" (24hr format string)
    },
    endTime: {
      type: String,
      required: true, // "10:00"
    },
    price: {
      type: Number,
      required: true, // per 30-day cycle, e.g. 250
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Shift = mongoose.model("Shift", shiftSchema);
export default Shift;
