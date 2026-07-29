import asyncHandler from "../utils/asyncHandler.js";
import ApiResponse from "../utils/ApiResponse.js";
import StudyLog from "../models/StudyLog.model.js";
import Student from "../models/Student.model.js";

const toDateString = (d = new Date()) => d.toISOString().slice(0, 10);

const buildRanking = async (logs, limit = 5) => {
  const totalsByStudent = {};
  for (const log of logs) {
    const id = log.studentId.toString();
    totalsByStudent[id] = (totalsByStudent[id] || 0) + log.minutesStudied;
  }

  const ranked = Object.entries(totalsByStudent)
    .sort((a, b) => b[1] - a[1])
    .slice(0, limit);

  const studentIds = ranked.map(([id]) => id);
  const students = await Student.find({ _id: { $in: studentIds } }).populate("userId");

  return ranked.map(([id, totalMinutes]) => {
    const student = students.find((s) => s._id.toString() === id);
    return {
      name: student ? `${student.userId?.firstName || ""} ${student.userId?.lastName || ""}`.trim() : "Unknown",
      totalMinutes,
      totalHours: Math.round((totalMinutes / 60) * 10) / 10,
    };
  });
};

export const getLeaderboard = asyncHandler(async (req, res) => {
  const today = toDateString();
  const monthPrefix = today.slice(0, 7);

  const todaysLogs = await StudyLog.find({ date: today, minutesStudied: { $gt: 0 } });
  const monthLogs = await StudyLog.find({
    date: { $regex: `^${monthPrefix}` },
    minutesStudied: { $gt: 0 },
  });

  const [dailyTop, monthlyTop] = await Promise.all([
    buildRanking(todaysLogs, 5),
    buildRanking(monthLogs, 5),
  ]);

  return res.status(200).json(new ApiResponse(200, { dailyTop, monthlyTop }));
});