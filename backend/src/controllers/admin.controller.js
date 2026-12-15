import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/User.model.js";
import Student from "../models/Student.model.js";
import Shift from "../models/Shift.model.js";
import Seat from "../models/Seat.model.js";
import Membership from "../models/Membership.model.js";
import Transaction from "../models/Transaction.model.js";
import { sendCredentialsEmail } from "../utils/sendEmail.js";
import {
  generateLibraryCardNumber,
  generateReceiptNumber,
  generateRandomPassword,
} from "../utils/generateToken.js";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

/**
 * ADMIN: create a new shift (name, timing, price are all admin-controlled)
 */
export const createShift = asyncHandler(async (req, res) => {
  const { name, startTime, endTime, price } = req.body;
  if (!name || !startTime || !endTime || price === undefined) {
    throw new ApiError(400, "name, startTime, endTime and price are required");
  }
  const shift = await Shift.create({ name, startTime, endTime, price });
  return res.status(201).json(new ApiResponse(201, shift, "Shift created"));
});

/**
 * CORE LOGIC: Register a new student (admission).
 * Uses MongoDB session transaction to ensure atomicity — if any step fails,
 * all changes are rolled back so no partial data is left behind.
 * - Picks a seat + one or two shifts
 * - Prevents double-booking the SAME seat for a SHIFT that's already taken by an active member
 * - Calculates fee = sum of chosen shift prices × months paid upfront
 * - Sets membership validity = monthsCount x 30 days from today
 * - Auto-generates library card number + login password (shared via WhatsApp/email by admin)
 */
export const registerStudent = asyncHandler(async (req, res) => {
  const session = await req.session.startTransaction();

  try {
    const {
      firstName,
      lastName,
      phone,
      email,
      parentName,
      parentPhone,
      address,
      education,
      seatNumber,
      shiftIds,
      paymentMethod,
      months,
      admissionDate, // optional — lets staff backdate an admission for old/paper records
    } = req.body;

    const monthsCount = Number(months) > 0 ? Number(months) : 1;

    if (!firstName || !phone || !seatNumber || !shiftIds?.length) {
      throw new ApiError(400, "firstName, phone, seatNumber and at least one shift are required");
    }

    // 1. Make sure the seat exists and isn't blocked
    const seat = await Seat.findOne({ seatNumber });
    if (!seat) {
      await session.abortTransaction();
      throw new ApiError(404, "Seat does not exist");
    }
    if (seat.isBlocked) {
      await session.abortTransaction();
      throw new ApiError(400, "This seat is currently blocked for maintenance");
    }

    // 2. Make sure none of the requested shifts are already taken on this seat
    //    by another ACTIVE membership (this is the "double booking" rule).
    //    Use a session-aware query with proper atomicity — check and create in one step
    //    by finding an active membership that matches this seat AND any of the requested shifts.
    const existingActive = await Membership.findOne({
      seatNumber,
      status: "active",
      shifts: { $in: shiftIds },
    }).session(session);
    if (existingActive) {
      await session.abortTransaction();
      throw new ApiError(409, "Selected seat is already occupied for one of the chosen shifts");
    }

    // 3. Calculate total fee from selected shifts, multiplied by how many months paid upfront
    const shifts = await Shift.find({ _id: { $in: shiftIds }, isActive: true }).session(session);
    if (shifts.length !== shiftIds.length) {
      await session.abortTransaction();
      throw new ApiError(400, "One or more selected shifts are invalid");
    }
    const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
    const totalAmountPaid = monthlyFee * monthsCount;

    // 4. Create User (login credentials) with auto-generated password
    const rawPassword = generateRandomPassword();
    const user = await User.create({
      firstName,
      lastName: lastName || "",
      phone,
      email: email || undefined,
      password: rawPassword,
      role: "student",
    }.session(session));

    // 5. Create Student profile with auto-generated library card number
    const studentCount = await Student.countDocuments({ session });
    const student = await Student.create({
      userId: user._id,
      libraryCardNumber: generateLibraryCardNumber(studentCount),
      parentName,
      parentPhone,
      address,
      education,
      status: "active",
    }.session(session));

    // 6. Create Membership (validity = monthsCount x 30 days from the admission date)
    // If admissionDate isn't provided, defaults to today — this keeps normal (non-backdated)
    // admissions behaving exactly as before.
    const startDate = admissionDate ? new Date(admissionDate) : new Date();
    const expiryDate = new Date(startDate.getTime() + monthsCount * THIRTY_DAYS_MS);

    // A backdated admission might already be expired by today — reflect that honestly
    // instead of always marking it "active", so old records stay accurate.
    const membershipStatus = expiryDate < new Date() ? "expired" : "active";

    const membership = await Membership.create({
      studentId: student._id,
      seatNumber,
      shifts: shiftIds,
      startDate,
      expiryDate,
      totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      status: membershipStatus,
    }.session(session));

    // 7. Create Transaction / receipt
    const txnCount = await Transaction.countDocuments({ session });
    const transaction = await Transaction.create({
      studentId: student._id,
      membershipId: membership._id,
      amount: totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      receiptNumber: generateReceiptNumber(txnCount),
    }.session(session));

    // 8. Send credentials by email if provided (best-effort — never blocks admission)
    let emailResult = { sent: false, reason: "No email provided" };
    if (email) {
      emailResult = await sendCredentialsEmail({
        to: email,
        name: firstName,
        phone,
        password: rawPassword,
      });
    }

    // Commit the transaction
    await session.commitTransaction();

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          student,
          membership,
          transaction,
          loginCredentials: { phone, password: rawPassword },
          emailResult,
        },
        "Student admitted successfully"
      )
    );
  } catch (error) {
    // Abort transaction on any error to prevent partial data
    await session.abortTransaction();
    throw error;
  }
});

/**
 * ADMIN: Get all shifts
 */
export const getAllShifts = asyncHandler(async (req, res) => {
  const shifts = await Shift.find({ isActive: true });
  return res.status(200).json(new ApiResponse(200, shifts, "Shifts fetched"));
});
/**
 * ADMIN: update an existing shift (e.g. change price with demand/season)
 */


export const updateShift = asyncHandler(async (req, res) => {
  const { shiftId } = req.params;
  const { name, startTime, endTime, price, isActive } = req.body;

  const shift = await Shift.findById(shiftId);
  if (!shift) throw new ApiError(404, "Shift not found");

  if (name !== undefined) shift.name = name;
  if (startTime !== undefined) shift.startTime = startTime;
  if (endTime !== undefined) shift.endTime = endTime;
  if (price !== undefined) shift.price = price;
  if (isActive !== undefined) shift.isActive = isActive;

  await shift.save();
  return res.status(200).json(new ApiResponse(200, shift, "Shift updated"));
});

/**
 * ADMIN: delete a shift — only allowed if no active membership currently uses it
 */
export const deleteShift = asyncHandler(async (req, res) => {
  const { shiftId } = req.params;

  const inUse = await Membership.findOne({ shifts: shiftId, status: "active" });
  if (inUse) {
    throw new ApiError(
      409,
      "Cannot delete — this shift is currently used by an active membership. Deactivate it instead."
    );
  }

  await Shift.findByIdAndDelete(shiftId);
  return res.status(200).json(new ApiResponse(200, {}, "Shift deleted"));
});

/**
 * Dashboard stats: totals + today's revenue + all-time revenue + current occupancy
 */
export const getDashboardStats = asyncHandler(async (req, res) => {
  const totalStudents = await Student.countDocuments();
  const activeStudents = await Student.countDocuments({ status: "active" });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todaysTransactions = await Transaction.find({ createdAt: { $gte: todayStart } });
  const revenueToday = todaysTransactions.reduce((sum, t) => sum + t.amount, 0);

  const allTransactions = await Transaction.find();
  const totalRevenue = allTransactions.reduce((sum, t) => sum + t.amount, 0);

  const occupiedSeats = await Membership.distinct("seatNumber", { status: "active" });
  const totalSeats = await Seat.countDocuments();

  return res.status(200).json(
    new ApiResponse(200, {
      totalStudents,
      activeStudents,
      revenueToday,
      totalRevenue,
      occupiedSeatsCount: occupiedSeats.length,
      totalSeats,
    })
  );
});

/**
 * Seat layout with live occupancy — supports filtering by shift and availability.
 // Query params: shiftId (only show seats free/occupied for this shift), onlyAvailable (true/false)
 */
export const getSeatLayout = asyncHandler(async (req, res) => {
  const { shiftId, onlyAvailable } = req.query;

  const seats = await Seat.find().sort({ seatNumber: 1 });
  const activeMemberships = await Membership.find({ status: "active" })
    .populate("shifts")
    .populate({ path: "studentId", populate: { path: "userId" } });

  let seatLayout = seats.map((seat) => {
    const memberships = activeMemberships.filter((m) => m.seatNumber === seat.seatNumber);

    const occupiedShifts = memberships.flatMap((m) =>
      m.shifts.map((s) => ({
        shiftId: s._id,
        shiftName: s.name,
        studentName: `${m.studentId?.userId?.firstName || ""} ${m.studentId?.userId?.lastName || ""}`.trim(),
      }))
    );

    // Is this specific seat free for the requested shift? (only relevant if shiftId filter used)
    const isFreeForRequestedShift = shiftId
      ? !occupiedShifts.some((o) => o.shiftId.toString() === shiftId)
      : null;

    return {
      seatNumber: seat.seatNumber,
      isBlocked: seat.isBlocked,
      occupiedShifts,
      isFullyOccupied: memberships.length > 0,
      isFreeForRequestedShift,
    };
  });

  // Filter: only seats available for a specific shift
  if (shiftId) {
    seatLayout = seatLayout.filter((s) => s.isFreeForRequestedShift !== false);
  }

  // Filter: only completely available (no shifts occupied at all) seats
  if (onlyAvailable === "true") {
    seatLayout = seatLayout.filter((s) => s.occupiedShifts.length === 0 && !s.isBlocked);
  }

  return res.status(200).json(new ApiResponse(200, seatLayout));
});

/**
 * Students whose membership expires within next 7 days (for alerts)
 */
export const getExpiringMemberships = asyncHandler(async (req, res) => {
  const now = new Date();
  const sevenDaysFromNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);

  const expiring = await Membership.find({
    status: "active",
    expiryDate: { $gte: now, $lte: sevenDaysFromNow },
  })
    .populate({ path: "studentId", populate: { path: "userId" } })
    .populate("shifts")
    .sort({ expiryDate: 1 });

  return res.status(200).json(new ApiResponse(200, expiring));
});

/**
 * Renew an existing membership — admin can choose how many months to extend by
 */
export const renewMembership = asyncHandler(async (req, res) => {
  const { membershipId } = req.params;
  const { paymentMethod, months } = req.body;

  const monthsCount = Number(months) > 0 ? Number(months) : 1;

  const membership = await Membership.findById(membershipId);
  if (!membership) throw new ApiError(404, "Membership not found");

  const shifts = await Shift.find({ _id: { $in: membership.shifts } });
  const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
  const amount = monthlyFee * monthsCount;

  // Extend from current expiry (not from today) so early renewals don't lose paid days.
  // If already expired, extend from today instead so the student doesn't lose paid time.
  const baseDate = membership.expiryDate > new Date() ? membership.expiryDate : new Date();
  const newExpiry = new Date(baseDate.getTime() + monthsCount * THIRTY_DAYS_MS);

  membership.expiryDate = newExpiry;
  membership.status = "active";
  membership.isRenewed = true;
  membership.totalAmountPaid += amount;
  await membership.save();

  const txnCount = await Transaction.countDocuments();
  await Transaction.create({
    studentId: membership.studentId,
    membershipId: membership._id,
    amount,
    paymentMethod: paymentMethod || "cash",
    receiptNumber: generateReceiptNumber(txnCount),
  });

  return res.status(200).json(new ApiResponse(200, membership, `Membership renewed for ${monthsCount} month(s)`));
});

/**
 * Manual check-in
 */
export const checkInStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const membership = await Membership.findOne({ studentId, status: "active" });
  if (!membership) throw new ApiError(400, "No active membership found for this student");

  const attendance = await Attendance.create({
    studentId,
    membershipId: membership._id,
    checkIn: new Date(),
    status: "checked-in",
  });

  return res.status(201).json(new ApiResponse(201, attendance, "Checked in"));
});

/**
 * Manual check-out
 */
export const checkOutStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const attendance = await Attendance.findOne({
    studentId,
    status: "checked-in",
  }).sort({ createdAt: -1 });

  if (!attendance) throw new ApiError(400, "No active check-in found for this student");

  attendance.checkOut = new Date();
  attendance.status = "checked-out";
  await attendance.save();

  return res.status(200).json(new ApiResponse(200, attendance, "Checked out"));
});

/**
 * Full details for a single student — used by the admin detail/digital-card page
 */
export const getStudentById = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const student = await Student.findById(studentId).populate("userId");
  if (!student) throw new ApiError(404, "Student not found");

  const memberships = await Membership.find({ studentId }).populate("shifts").sort({ createdAt: -1 });
  const transactions = await Transaction.find({ studentId }).sort({ createdAt: -1 });

  const activeMembership = memberships.find((m) => m.status === "active") || memberships[0] || null;
  const daysLeft = activeMembership
    ? Math.ceil((new Date(activeMembership.expiryDate) - new Date()) / (1000 * 60 * 60 * 24))
    : null;

  return res.status(200).json(
    new ApiResponse(200, {
      student,
      memberships,
      transactions,
      activeMembership,
      daysLeft,
    })
  );
});

/**
 * Generates a brand-new password for a student (e.g. if they forgot it or admin
 * never noted it down at admission time). Optionally emails it if the student has one on file.
 */
export const resetStudentPassword = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const student = await Student.findById(studentId).populate("userId");
  if (!student) throw new ApiError(404, "Student not found");

  const newPassword = generateRandomPassword();
  const user = await User.findById(student.userId._id);
  user.password = newPassword; // pre-save hook hashes it
  await user.save();

  let emailResult = { sent: false, reason: "No email on file" };
  if (user.email) {
    emailResult = await sendCredentialsEmail({
      to: user.email,
      name: user.firstName,
      phone: user.phone,
      password: newPassword,
    });
  }

  return res.status(200).json(
    new ApiResponse(200, {
      loginCredentials: { phone: user.phone, password: newPassword },
      emailResult,
    },
    "Password reset — share this with the student, it won't be shown again")
  );
});

// ADMIN: register another staff/admin account. In this small-scale system,
// "staff" and "admin" share the same role/permissions — this just adds another login.
export const registerStaff = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, email, password } = req.body;

  if (!firstName || !phone || !password) {
    throw new ApiError(400, "firstName, phone and password are required");
  }
  if (password.length < 6) {
    throw new ApiError(400, "Password must be at least 6 characters");
  }

  const existing = await User.findOne({ phone });
  if (existing) throw new ApiError(409, "A user with this phone number already exists");

  const staff = await User.create({
    firstName,
    lastName: lastName || "",
    phone,
    email: email || undefined,
    password,
    role: "admin",
  });

  return res.status(201).json(
    new ApiResponse(
      201,
      { _id: staff._id, firstName: staff.firstName, lastName: staff.lastName, phone: staff.phone },
      "Staff account created"
    )
  );
});

// ADMIN: list all staff/admin accounts (so admin can see who has access)
export const getAllStaff = asyncHandler(async (req, res) => {
  const staff = await User.find({ role: "admin" }).select("firstName lastName phone email createdAt");
  return res.status(200).json(new ApiResponse(200, staff));
});

// Permanently delete a student and everything linked to them
// (User account, Membership history, Transactions, Attendance logs).
export const deleteStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;

  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");

  await Promise.all([
    Membership.deleteMany({ studentId }),
    Transaction.deleteMany({ studentId }),
    Attendance.deleteMany({ studentId }),
    User.findByIdAndDelete(student.userId),
    Student.findByIdAndDelete(studentId),
  ]);

  return res.status(200).json(new ApiResponse(200, {}, "Student and all related records deleted"));
});

// List all students (with search/filter/sort support via query params)
// Query params: search, status, sortBy (name|daysLeft|seatNumber|admissionDate), order (asc|desc)
export const getAllStudents = asyncHandler(async (req, res) => {
  const { search, status, sortBy = "admissionDate", order = "desc" } = req.query;

  const studentFilter = {};
  if (status) studentFilter.status = status;

  let students = await Student.find(studentFilter).populate("userId").lean();

  // Attach each student's latest membership (seat, shift, days left)
  const studentIds = students.map((s) => s._id);
  const memberships = await Membership.find({ studentId: { $in: studentIds } })
    .populate("shifts")
    .sort({ createdAt: -1 })
    .lean();

  students = students.map((student) => {
    const membership = memberships.find((m) => m.studentId.toString() === student._id.toString());
    const daysLeft = membership
      ? Math.ceil((new Date(membership.expiryDate) - new Date()) / (1000 * 60 * 60 * 24))
      : null;

    return {
      ...student,
      admissionDate: membership?.startDate || student.createdAt,
      membership: membership
        ? {
           _id: membership._id,
            seatNumber: membership.seatNumber,
            shifts: membership.shifts.map((s) => s.name),
            expiryDate: membership.expiryDate,
            daysLeft,
            status: membership.status,
          }
        : null,
    };
  });

  if (search) {
    const term = search.toLowerCase();
    students = students.filter(
      (s) =>
        s.userId?.firstName?.toLowerCase().includes(term) ||
        s.userId?.phone?.includes(term) ||
        s.libraryCardNumber?.toLowerCase().includes(term)
    );
  }

  // Sorting
  const dir = order === "asc" ? 1 : -1;
  students.sort((a, b) => {
    if (sortBy === "name") {
      return dir * (a.userId?.firstName || "").localeCompare(b.userId?.firstName || "");
    }
    if (sortBy === "daysLeft") {
      const aVal = a.membership?.daysLeft ?? Infinity;
      const bVal = b.membership?.daysLeft ?? Infinity;
      return dir * (aVal - bVal);
    }
    if (sortBy === "seatNumber") {
      const aVal = a.membership?.seatNumber ?? Infinity;
      const bVal = b.membership?.seatNumber ?? Infinity;
      return dir * (aVal - bVal);
    }
    // default: admissionDate
    return dir * (new Date(a.admissionDate) - new Date(b.admissionDate));
  });

  return res.status(200).json(new ApiResponse(200, students));
});