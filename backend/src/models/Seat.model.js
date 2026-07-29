import mongoose from "mongoose";

const seatSchema = new mongoose.Schema(
  {
    seatNumber: {
      type: Number,
      required: true,
      unique: true,
      min: 1,
      max: 100,
    },
    isBlocked: {
      type: Boolean,
      default: false, // admin can block seat for maintenance
    },
  },
  { timestamps: true }
);

const Seat = mongoose.model("Seat", seatSchema);
export default Seat;
