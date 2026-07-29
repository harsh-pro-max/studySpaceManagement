import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import StudyLog from "../models/StudyLog.model.js";
import Student from "../models/Student.model.js";

const toDateString = (d = new Date()) => d.toISOString().slice(0, 10);

const getStudent = async (userId) => {
  const student = await Student.findOne({ userId });
  if (!student) throw new ApiError(404, "Student profile not found");
  return student;
};

const getOrCreateTodayLog = async (studentId) => {
  const date = toDateString();
  let log = await StudyLog.findOne({ studentId, date });
  if (!log) {
    log = await StudyLog.create({ studentId, date });
  }
  return log;
};

export const getCalendarMonth = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);
  const { year, month } = req.query;

  const y = Number(year) || new Date().getFullYear();
  const m = Number(month) || new Date().getMonth() + 1;

  const prefix = `${y}-${String(m).padStart(2, "0")}`;
  const logs = await StudyLog.find({
    studentId: student._id,
    date: { $regex: `^${prefix}` },
  }).sort({ date: 1 });

  return res.status(200).json(new ApiResponse(200, logs));
});

export const getStreak = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);

  const filter = { studentId: student._id, studied: true };
  if (student.streakStartDate) filter.date = { $gte: student.streakStartDate };

  const studiedLogs = await StudyLog.find(filter).select("date");
  const studiedDates = new Set(studiedLogs.map((l) => l.date));

  let cursor = new Date();
  let dateStr = toDateString(cursor);
  if (!studiedDates.has(dateStr)) {
    cursor.setDate(cursor.getDate() - 1);
  }

  let streak = 0;
  while (true) {
    dateStr = toDateString(cursor);
    if (student.streakStartDate && dateStr < student.streakStartDate) break;
    if (studiedDates.has(dateStr)) {
      streak++;
      cursor.setDate(cursor.getDate() - 1);
    } else {
      break;
    }
  }

  return res.status(200).json(new ApiResponse(200, { currentStreak: streak }));
});
// POST /student/mark-day/:date — called when the student clicks a calendar day.
// Marks that day as "studied" automatically (no separate confirmation needed).
// Only allowed for today or past dates — you can't mark a future day as studied.
export const markDateStudied = asyncHandler(async (req, res) => {
  const { date } = req.params;
  const student = await getStudent(req.user._id);

  if (date !== toDateString()) {
    throw new ApiError(400, "Cannot mark a future date as studied");
  }

  let log = await StudyLog.findOne({ studentId: student._id, date });
  if (!log) {
    log = await StudyLog.create({ studentId: student._id, date, studied: true });
  } else if (!log.studied) {
    log.studied = true;
    await log.save();
  }

  return res.status(200).json(new ApiResponse(200, log, "Day marked as studied"));
});

// GET /student/recent-days?days=30 — used for the consistency strip (GitHub-style boxes)
export const getRecentDays = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);
  const days = Number(req.query.days) || 30;

  const startDate = new Date();
  startDate.setDate(startDate.getDate() - (days - 1));
  const startStr = toDateString(startDate);

  const logs = await StudyLog.find({ studentId: student._id, date: { $gte: startStr } });
  const studiedDates = new Set(logs.filter((l) => l.studied).map((l) => l.date));

  const result = [];
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = toDateString(d);
    result.push({ date: dateStr, studied: studiedDates.has(dateStr) });
  }

  return res.status(200).json(new ApiResponse(200, result));
});


export const resetStreak = asyncHandler(async (req, res) => {
  const student = await Student.findOne({ userId: req.user._id });
  if (!student) throw new ApiError(404, "Student profile not found");

  student.streakStartDate = toDateString();
  await student.save();

  return res.status(200).json(new ApiResponse(200, { currentStreak: 0 }, "Streak reset — starting fresh today"));
});

export const logStudyMinutes = asyncHandler(async (req, res) => {
  const { minutes } = req.body;
  if (!minutes || minutes <= 0) throw new ApiError(400, "minutes must be a positive number");

  const student = await getStudent(req.user._id);
  const log = await getOrCreateTodayLog(student._id);

  log.minutesStudied += Math.round(minutes);
  log.studied = true;
  await log.save();

  return res.status(200).json(new ApiResponse(200, log, "Study session logged"));
});


// GET /student/study-stats — all-time total (used to show "X hrs studied overall" under the timer)
export const getMyStudyStats = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);

  const logs = await StudyLog.find({ studentId: student._id });
  const totalMinutesAllTime = logs.reduce((sum, l) => sum + l.minutesStudied, 0);

  const todayLog = logs.find((l) => l.date === toDateString());
  const todayMinutes = todayLog?.minutesStudied || 0;

  return res.status(200).json(new ApiResponse(200, { totalMinutesAllTime, todayMinutes }));
});

// GET /student/weekly-stats — total minutes studied this week (Sun-Sat)
export const getWeeklyStats = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);

  const now = new Date();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - now.getDay());
  const startStr = toDateString(startOfWeek);

  const logs = await StudyLog.find({ studentId: student._id, date: { $gte: startStr } });
  const totalMinutes = logs.reduce((sum, l) => sum + l.minutesStudied, 0);

  return res.status(200).json(new ApiResponse(200, { totalMinutes }));
});

export const getMonthlySummary = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);
  const { year, month } = req.query;

  const y = Number(year) || new Date().getFullYear();
  const m = Number(month) || new Date().getMonth() + 1;
  const prefix = `${y}-${String(m).padStart(2, "0")}`;

  const logs = await StudyLog.find({ studentId: student._id, date: { $regex: `^${prefix}` } });
  const totalMinutes = logs.reduce((sum, l) => sum + l.minutesStudied, 0);
  const daysStudied = logs.filter((l) => l.studied).length;

  return res.status(200).json(new ApiResponse(200, { totalMinutes, daysStudied }));
});

export const getTodosForDate = asyncHandler(async (req, res) => {
  const student = await getStudent(req.user._id);
  const { date } = req.params;

  const log = await StudyLog.findOne({ studentId: student._id, date });
  return res.status(200).json(new ApiResponse(200, log?.todos || []));
});

export const addTodo = asyncHandler(async (req, res) => {
  const { text } = req.body;
  if (!text) throw new ApiError(400, "Todo text is required");

  const student = await getStudent(req.user._id);
  const { date } = req.params;

  let log = await StudyLog.findOne({ studentId: student._id, date });
  if (!log) log = await StudyLog.create({ studentId: student._id, date });

  log.todos.push({ text });
  await log.save();

  return res.status(201).json(new ApiResponse(201, log.todos, "Todo added"));
});

export const toggleTodo = asyncHandler(async (req, res) => {
  const { date, todoId } = req.params;
  const student = await getStudent(req.user._id);

  const log = await StudyLog.findOne({ studentId: student._id, date });
  if (!log) throw new ApiError(404, "No log found for this date");

  const todo = log.todos.id(todoId);
  if (!todo) throw new ApiError(404, "Todo not found");

  todo.done = !todo.done;
  await log.save();

  return res.status(200).json(new ApiResponse(200, log.todos, "Todo updated"));
});

export const deleteTodo = asyncHandler(async (req, res) => {
  const { date, todoId } = req.params;
  const student = await getStudent(req.user._id);

  const log = await StudyLog.findOne({ studentId: student._id, date });
  if (!log) throw new ApiError(404, "No log found for this date");

  log.todos = log.todos.filter((t) => t._id.toString() !== todoId);
  await log.save();

  return res.status(200).json(new ApiResponse(200, log.todos, "Todo deleted"));
});

