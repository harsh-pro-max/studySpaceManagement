import mongoose from "mongoose";

const studentSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
    },
    libraryCardNumber: {
      type: String,
      required: true,
      unique: true, // e.g. LIB-001
    },
    parentName: {
      type: String,
      default: "",
    },
    parentPhone: {
      type: String,
      default: "",
    },
    address: {
      type: String,
      default: "",
    },
    education: {
      type: String, // e.g. "12th", "B.Tech", "NEET Aspirant"
      default: "",
    },
    aadharNumber: {
      type: String,
      default: "",
    },
    status: {
      type: String,
      enum: ["active", "expired", "blocked"],
      default: "active",
    },
    streakStartDate: {
      type: String, // "YYYY-MM-DD"
      default: null,
    },
    
  },
  { timestamps: true }
);

const Student = mongoose.model("Student", studentSchema);
export default Student;
