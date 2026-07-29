import mongoose from "mongoose";

const membershipSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    seatNumber: {
      type: Number,
      required: true,
    },
    // A student can take 1 or 2 shifts (e.g. Morning + Evening) on the SAME seat
    shifts: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Shift",
        required: true,
      },
    ],
    startDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    expiryDate: {
      type: Date,
      required: true, // startDate + 30 days
    },
    totalAmountPaid: {
      type: Number,
      required: true,
    },
    paymentMethod: {
      type: String,
      enum: ["cash", "online"],
      default: "cash",
    },
    status: {
      type: String,
      enum: ["active", "expired", "cancelled"],
      default: "active",
    },
    isRenewed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

// Fast lookup: "which seat+shift combos are currently active"
membershipSchema.index({ seatNumber: 1, status: 1 });

const Membership = mongoose.model("Membership", membershipSchema);
export default Membership;
