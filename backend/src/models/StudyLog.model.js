import mongoose from "mongoose";

// One document per student per calendar day.
const todoSchema = new mongoose.Schema(
  {
    text: { type: String, required: true },
    done: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const studyLogSchema = new mongoose.Schema(
  {
    studentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Student",
      required: true,
    },
    date: {
      type: String, // "YYYY-MM-DD"
      required: true,
    },
    studied: {
      type: Boolean,
      default: false,
    },
    minutesStudied: {
      type: Number,
      default: 0,
    },
    todos: [todoSchema],
  },
  { timestamps: true }
);

studyLogSchema.index({ studentId: 1, date: 1 }, { unique: true });

const StudyLog = mongoose.model("StudyLog", studyLogSchema);
export default StudyLog;