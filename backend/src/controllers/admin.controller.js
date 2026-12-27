import mongoose from "mongoose";
import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/User.model.js";
import Student from "../models/Student.model.js";
import Shift from "../models/Shift.model.js";
import Seat from "../models/Seat.model.js";
import Membership from "../models/Membership.model.js";
import Transaction from "../models/Transaction.model.js";
import Attendance from "../models/Attendance.model.js";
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
 */
export const registerStudent = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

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
      aadharNumber,
      seatNumber,
      shiftIds,
      paymentMethod,
      months,
      admissionDate,
    } = req.body;

    const monthsCount = Number(months) > 0 ? Number(months) : 1;

    if (!firstName || !phone || !seatNumber || !shiftIds?.length) {
      throw new ApiError(400, "firstName, phone, seatNumber and at least one shift are required");
    }

    // 1. Make sure the seat exists and isn't blocked
    const seat = await Seat.findOne({ seatNumber }).session(session);
    if (!seat) {
      throw new ApiError(404, "Seat does not exist");
    }
    if (seat.isBlocked) {
      throw new ApiError(400, "This seat is currently blocked for maintenance");
    }

    // 2. Make sure none of the requested shifts are already taken by an ACTIVE, NON-EXPIRED student
    const now = new Date();
    const existingActive = await Membership.findOne({
      seatNumber,
      status: "active",
      expiryDate: { $gt: now },
      shifts: { $in: shiftIds },
    }).populate("studentId").session(session);

    if (existingActive && existingActive.studentId?.status === "active") {
      throw new ApiError(409, "Selected seat is already occupied for one of the chosen shifts");
    }

    // 3. Calculate total fee
    const shifts = await Shift.find({ _id: { $in: shiftIds }, isActive: true }).session(session);
    if (shifts.length !== shiftIds.length) {
      throw new ApiError(400, "One or more selected shifts are invalid");
    }
    const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
    const totalAmountPaid = monthlyFee * monthsCount;

    // 4. Create User
    const rawPassword = generateRandomPassword();
    const user = await User.create([{
      firstName,
      lastName: lastName || "",
      phone,
      email: email || undefined,
      password: rawPassword,
      role: "student",
    }], { session });

    // 5. Create Student profile with unique library card number check
    let studentCount = await Student.countDocuments();
    let libraryCardNumber = generateLibraryCardNumber(studentCount);
    let cardExists = await Student.findOne({ libraryCardNumber });
    while (cardExists) {
      studentCount++;
      libraryCardNumber = generateLibraryCardNumber(studentCount);
      cardExists = await Student.findOne({ libraryCardNumber });
    }

    const student = await Student.create([{
      userId: user[0]._id,
      libraryCardNumber,
      parentName,
      parentPhone,
      address,
      education,
      aadharNumber: aadharNumber || "",
      status: "active",
    }], { session });

    // 6. Create Membership
    const startDate = admissionDate ? new Date(admissionDate) : new Date();
    const expiryDate = new Date(startDate.getTime() + monthsCount * THIRTY_DAYS_MS);
    const membershipStatus = "active"; // Force active for new registrations regardless of start date

    const membership = await Membership.create([{
      studentId: student[0]._id,
      seatNumber,
      shifts: shiftIds,
      startDate,
      expiryDate,
      totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      status: membershipStatus,
    }], { session });

    // 7. Create Transaction with unique receipt number check
    let txnCount = await Transaction.countDocuments();
    let receiptNumber = generateReceiptNumber(txnCount);
    let txnExists = await Transaction.findOne({ receiptNumber });
    while (txnExists) {
      txnCount++;
      receiptNumber = generateReceiptNumber(txnCount);
      txnExists = await Transaction.findOne({ receiptNumber });
    }

    const transaction = await Transaction.create([{
      studentId: student[0]._id,
      membershipId: membership[0]._id,
      amount: totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      receiptNumber,
    }], { session });

    // 8. Send Email
    let emailResult = { sent: false, reason: "No email provided" };
    if (email) {
      emailResult = await sendCredentialsEmail({
        to: email,
        name: firstName,
        phone,
        password: rawPassword,
      });
    }

    await session.commitTransaction();
    session.endSession();

    return res.status(201).json(
      new ApiResponse(
        201,
        {
          student: student[0],
          membership: membership[0],
          transaction: transaction[0],
          loginCredentials: { phone, password: rawPassword },
          emailResult,
        },
        "Student admitted successfully"
      )
    );
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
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
  const now = new Date();

  // SYNC STEP: Mark memberships as 'expired' if date passed
  await Membership.updateMany(
    { status: "active", expiryDate: { $lte: now } },
    { status: "expired" }
  );

  // Note: Student status update is tricky because one student could have multiple memberships (history).
  // But we can mark students as 'expired' if they have NO active memberships left and are currently 'active'.
  const activeStudentIds = await Membership.distinct("studentId", { status: "active", expiryDate: { $gt: now } });
  await Student.updateMany(
    { _id: { $nin: activeStudentIds }, status: "active" },
    { status: "expired" }
  );

  const totalStudents = await Student.countDocuments();
  const activeStudents = await Student.countDocuments({ status: "active" });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);

  const todaysTransactions = await Transaction.find({ createdAt: { $gte: todayStart } });
  const revenueToday = todaysTransactions.reduce((sum, t) => sum + t.amount, 0);

  const allTransactions = await Transaction.find();
  const totalRevenue = allTransactions.reduce((sum, t) => sum + t.amount, 0);

  // Count occupied seats based on ACTIVE, NON-EXPIRED memberships where student is not blocked/expired
  const activeMemberships = await Membership.find({
    status: "active",
    expiryDate: { $gt: now },
  }).populate("studentId");

  const validMemberships = activeMemberships.filter((m) => {
    return m.studentId && (m.studentId.status === "active" || m.studentId.status === "expired");
  });

  const occupiedSeatsCount = new Set(validMemberships.map((m) => m.seatNumber)).size;
  const totalSeats = await Seat.countDocuments();

  return res.status(200).json(
    new ApiResponse(200, {
      totalStudents,
      activeStudents,
      revenueToday,
      totalRevenue,
      occupiedSeatsCount,
      totalSeats,
    })
  );
});

/**
 * Seat layout with live occupancy — supports filtering by shift and availability.
 * Added: Expiring soon indicator (within 3 days)
 */
export const getSeatLayout = asyncHandler(async (req, res) => {
  const { shiftId, onlyAvailable } = req.query;

  const seats = await Seat.find().sort({ seatNumber: 1 });

  // Find active memberships that haven't expired yet
  const now = new Date();
  const threeDaysFromNow = new Date(now.getTime() + 3 * 24 * 60 * 60 * 1000);

  const activeMemberships = await Membership.find({
    status: "active",
    expiryDate: { $gt: now },
  })
    .populate("shifts")
    .populate({ path: "studentId", populate: { path: "userId" } });

  let seatLayout = seats.map((seat) => {
    // Filter memberships: Must match seat AND student must be 'active' or 'expired'
    const validMemberships = activeMemberships.filter((m) => {
      if (m.seatNumber !== seat.seatNumber) return false;
      const student = m.studentId;
      if (!student || student.status === "blocked") {
        return false;
      }
      return true;
    });

    const isExpiringSoon = validMemberships.some(m => new Date(m.expiryDate) <= threeDaysFromNow);

    const occupiedShifts = validMemberships.flatMap((m) =>
      m.shifts.map((s) => ({
        shiftId: s._id,
        shiftName: s.name,
        expiryDate: m.expiryDate,
        studentName: `${m.studentId?.userId?.firstName || ""} ${m.studentId?.userId?.lastName || ""}`.trim(),
      }))
    );

    const isFreeForRequestedShift = shiftId
      ? !occupiedShifts.some((o) => o.shiftId.toString() === shiftId)
      : null;

    return {
      seatNumber: seat.seatNumber,
      isBlocked: seat.isBlocked,
      occupiedShifts,
      isFullyOccupied: validMemberships.length > 0,
      isExpiringSoon,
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
  const { paymentMethod, months, seatNumber, shiftIds } = req.body;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const monthsCount = Number(months) > 0 ? Number(months) : 1;

    const membership = await Membership.findById(membershipId).session(session);
    if (!membership) throw new ApiError(404, "Membership not found");

    // If seat or shifts are being changed, verify availability
    const finalSeatNumber = seatNumber || membership.seatNumber;
    const finalShiftIds = shiftIds || membership.shifts;

    if (seatNumber || shiftIds) {
      const now = new Date();
      const existingActive = await Membership.findOne({
        _id: { $ne: membershipId },
        studentId: { $ne: membership.studentId },
        seatNumber: finalSeatNumber,
        status: "active",
        shifts: { $in: finalShiftIds },
        expiryDate: { $gt: now },
      }).populate("studentId").session(session);

      if (existingActive && existingActive.studentId?.status === "active") {
        throw new ApiError(409, "Selected seat/shift is already occupied by another active member");
      }
    }

    const shifts = await Shift.find({ _id: { $in: finalShiftIds } }).session(session);
    const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
    const amount = monthlyFee * monthsCount;

    const now = new Date();
    const baseDate = new Date(membership.expiryDate) > now ? new Date(membership.expiryDate) : now;
    const newExpiry = new Date(baseDate.getTime() + monthsCount * THIRTY_DAYS_MS);

    membership.expiryDate = newExpiry;
    membership.seatNumber = finalSeatNumber;
    membership.shifts = finalShiftIds;
    membership.status = "active";
    membership.isRenewed = true;
    membership.totalAmountPaid += amount;
    await membership.save({ session });

    await Student.findByIdAndUpdate(membership.studentId, { status: "active" }).session(session);

    let txnCount = await Transaction.countDocuments().session(session);
    let receiptNumber = generateReceiptNumber(txnCount);
    let txnExists = await Transaction.findOne({ receiptNumber }).session(session);
    while (txnExists) {
      txnCount++;
      receiptNumber = generateReceiptNumber(txnCount);
      txnExists = await Transaction.findOne({ receiptNumber }).session(session);
    }

    await Transaction.create([{
      studentId: membership.studentId,
      membershipId: membership._id,
      amount,
      paymentMethod: paymentMethod || "cash",
      receiptNumber,
    }], { session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json(new ApiResponse(200, membership, `Membership renewed for ${monthsCount} month(s)`));
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

/**
 * Update seat or shifts for an existing membership without renewing/extending time.
 */
export const updateMembershipSeat = asyncHandler(async (req, res) => {
  const { membershipId } = req.params;
  const { seatNumber, shiftIds } = req.body;

  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    if (!seatNumber || !shiftIds?.length) {
      throw new ApiError(400, "seatNumber and shiftIds are required");
    }

    const membership = await Membership.findById(membershipId).session(session);
    if (!membership) throw new ApiError(404, "Membership not found");

    const now = new Date();
    const existingActive = await Membership.findOne({
      _id: { $ne: membershipId },
      studentId: { $ne: membership.studentId },
      seatNumber: Number(seatNumber),
      status: "active",
      shifts: { $in: shiftIds },
      expiryDate: { $gt: now },
    }).populate("studentId").session(session);

    if (existingActive && existingActive.studentId?.status === "active") {
      throw new ApiError(409, "Selected seat/shift is already occupied by another active member");
    }

    membership.seatNumber = Number(seatNumber);
    membership.shifts = shiftIds;
    await membership.save({ session });

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json(new ApiResponse(200, membership, "Seat/Shifts updated successfully"));
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    throw error;
  }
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

  // Fetch WiFi info to include in reset credentials response
  const Settings = (await import("../models/Settings.model.js")).default;
  const settings = await Settings.findOne() || {};

  return res.status(200).json(
    new ApiResponse(200, {
      loginCredentials: {
        phone: user.phone,
        password: newPassword,
        wifiSsid: settings.wifiSsid || "",
        wifiPassword: settings.wifiPassword || ""
      },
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

// ADMIN: delete a staff/admin account
export const deleteStaff = asyncHandler(async (req, res) => {
  const { staffId } = req.params;

  if (req.user._id.toString() === staffId) {
    throw new ApiError(400, "You cannot delete your own account");
  }

  const staff = await User.findOneAndDelete({ _id: staffId, role: "admin" });
  if (!staff) {
    throw new ApiError(404, "Staff account not found");
  }

  return res.status(200).json(new ApiResponse(200, null, "Staff account deleted successfully"));
});

/**
 * ADMIN: Update student status
 */
export const updateStudentStatus = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { status } = req.body;

  if (!["active", "expired", "blocked"].includes(status)) {
    throw new ApiError(400, "Invalid status");
  }

  // If trying to activate/unblock, verify validity and seat
  if (status === "active") {
    const student = await Student.findById(studentId);
    if (!student) throw new ApiError(404, "Student not found");

    const now = new Date();
    // Check if student has any valid membership that hasn't actually expired yet
    const activeMembership = await Membership.findOne({
      studentId,
      status: "active",
      expiryDate: { $gt: now }
    });

    if (!activeMembership) {
      throw new ApiError(400, "Cannot activate: No valid membership found. Please use the 'Renew' option instead.");
    }

    // If unblocking or re-activating, check seat availability
    const existingActive = await Membership.findOne({
      _id: { $ne: activeMembership._id },
      seatNumber: activeMembership.seatNumber,
      status: "active",
      shifts: { $in: activeMembership.shifts },
      expiryDate: { $gt: now },
    }).populate("studentId");

    if (existingActive && existingActive.studentId?.status === "active") {
      throw new ApiError(409, `Cannot activate: Seat ${activeMembership.seatNumber} is now occupied by another student. Please change their seat/shift first.`);
    }
  }

  // If manually marking as expired, terminate membership and clear seat
  if (status === "expired") {
    const now = new Date();
    // Instead of just marking expired, we should handle the transition carefully
    await Membership.updateMany(
      { studentId, status: "active" },
      { status: "expired" }
    );
  }

  const student = await Student.findByIdAndUpdate(studentId, { status }, { new: true });
  if (!student) throw new ApiError(404, "Student not found");

  return res.status(200).json(new ApiResponse(200, student, "Status updated"));
});

/**
 * ADMIN: Update student personal details (Name, Phone, Email, Parent info, Address, Education, Aadhar)
 */
export const updateStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { firstName, lastName, phone, email, parentName, parentPhone, address, education, aadharNumber } = req.body;

  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");

  const user = await User.findById(student.userId);
  if (!user) throw new ApiError(404, "User account not found");

  if (firstName !== undefined) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (phone !== undefined) user.phone = phone;
  if (email !== undefined) user.email = email || undefined;
  await user.save();

  if (parentName !== undefined) student.parentName = parentName;
  if (parentPhone !== undefined) student.parentPhone = parentPhone;
  if (address !== undefined) student.address = address;
  if (education !== undefined) student.education = education;
  if (aadharNumber !== undefined) student.aadharNumber = aadharNumber;
  await student.save();

  const updatedStudent = await Student.findById(studentId).populate("userId");
  return res.status(200).json(new ApiResponse(200, updatedStudent, "Student details updated successfully"));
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

    // Auto-calculate status based on expiry if not blocked
    const calculatedStatus = student.status === "blocked"
      ? "blocked"
      : (daysLeft !== null && daysLeft < 0 ? "expired" : student.status);

    const finalDaysLeft = (calculatedStatus === "expired") ? 0 : daysLeft;

    return {
      ...student,
      status: calculatedStatus,
      admissionDate: membership?.startDate || student.createdAt,
      membership: membership
        ? {
           _id: membership._id,
            seatNumber: membership.seatNumber,
            shifts: membership.shifts.map((s) => s.name),
            expiryDate: membership.expiryDate,
            daysLeft: finalDaysLeft,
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
// Get all pending registration requests
export const getPendingRequests = asyncHandler(async (req, res) => {
  const pendingStudents = await Student.find({ status: "pending" })
    .populate("userId")
    .populate("requestedShifts")
    .sort({ createdAt: -1 });

  return res.status(200).json(new ApiResponse(200, pendingStudents, "Pending requests fetched"));
});

// Admit an existing pending student request
export const admitPendingStudent = asyncHandler(async (req, res) => {
  const session = await mongoose.startSession();
  session.startTransaction();

  try {
    const { studentId } = req.params;
    const {
      firstName,
      lastName,
      phone,
      email,
      parentName,
      parentPhone,
      address,
      education,
      aadharNumber,
      seatNumber,
      shiftIds,
      paymentMethod,
      months,
      admissionDate,
    } = req.body;

    const monthsCount = Number(months) > 0 ? Number(months) : 1;

    if (!seatNumber || !shiftIds?.length) {
      throw new ApiError(400, "Seat number and at least one shift are required");
    }

    const studentDoc = await Student.findById(studentId).session(session);
    if (!studentDoc) {
      throw new ApiError(404, "Student record not found");
    }

    if (studentDoc.status !== "pending") {
      throw new ApiError(400, `Student is already ${studentDoc.status}. Cannot admit.`);
    }

    const userDoc = await User.findById(studentDoc.userId).session(session);
    if (!userDoc) {
      throw new ApiError(404, "User account not found");
    }

    const seat = await Seat.findOne({ seatNumber }).session(session);
    if (!seat) throw new ApiError(404, "Seat does not exist");
    if (seat.isBlocked) throw new ApiError(400, "Seat is blocked for maintenance");

    const now = new Date();
    const existingActive = await Membership.findOne({
      seatNumber,
      status: "active",
      expiryDate: { $gt: now },
      shifts: { $in: shiftIds },
    }).populate("studentId").session(session);

    if (existingActive && existingActive.studentId?.status === "active") {
      throw new ApiError(409, "Selected seat is already occupied for one of the chosen shifts");
    }

    const shifts = await Shift.find({ _id: { $in: shiftIds }, isActive: true }).session(session);
    if (shifts.length !== shiftIds.length) {
      throw new ApiError(400, "Invalid shifts selected");
    }
    const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
    const totalAmountPaid = monthlyFee * monthsCount;

    userDoc.firstName = firstName || userDoc.firstName;
    if (lastName !== undefined) userDoc.lastName = lastName;
    if (phone) userDoc.phone = phone;
    if (email) userDoc.email = email;
    const rawPassword = generateRandomPassword();
    userDoc.password = rawPassword;
    await userDoc.save({ session });

    studentDoc.parentName = parentName || "";
    studentDoc.parentPhone = parentPhone || "";
    studentDoc.address = address || "";
    studentDoc.education = education || "";
    studentDoc.aadharNumber = aadharNumber || "";
    studentDoc.status = "active";

    if (!studentDoc.libraryCardNumber) {
      let studentCount = await Student.countDocuments();
      let libraryCardNumber = generateLibraryCardNumber(studentCount);
      let cardExists = await Student.findOne({ libraryCardNumber });
      while (cardExists) {
        studentCount++;
        libraryCardNumber = generateLibraryCardNumber(studentCount);
        cardExists = await Student.findOne({ libraryCardNumber });
      }
      studentDoc.libraryCardNumber = libraryCardNumber;
    }

    await studentDoc.save({ session });

    const startDate = admissionDate ? new Date(admissionDate) : new Date();
    const expiryDate = new Date(startDate.getTime() + monthsCount * THIRTY_DAYS_MS);
    const membershipStatus = "active"; // Force active for new registrations regardless of start date

    const membership = await Membership.create([{
      studentId: studentDoc._id,
      seatNumber,
      shifts: shiftIds,
      startDate,
      expiryDate,
      totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      status: membershipStatus,
    }], { session });

    let txnCount = await Transaction.countDocuments();
    let receiptNumber = generateReceiptNumber(txnCount);
    let txnExists = await Transaction.findOne({ receiptNumber });
    while (txnExists) {
      txnCount++;
      receiptNumber = generateReceiptNumber(txnCount);
      txnExists = await Transaction.findOne({ receiptNumber });
    }

    const transaction = await Transaction.create([{
      studentId: studentDoc._id,
      membershipId: membership[0]._id,
      amount: totalAmountPaid,
      paymentMethod: paymentMethod || "cash",
      receiptNumber,
    }], { session });

    let emailResult = { sent: false, reason: "No email provided" };
    if (userDoc.email) {
      emailResult = await sendCredentialsEmail({
        to: userDoc.email,
        name: userDoc.firstName,
        phone: userDoc.phone,
        password: rawPassword,
      });
    }

    await session.commitTransaction();
    session.endSession();

    return res.status(200).json(new ApiResponse(200, {
      student: studentDoc,
      membership: membership[0],
      transaction: transaction[0],
      loginCredentials: { phone: userDoc.phone, password: rawPassword },
      emailResult,
    }, "Student admitted successfully"));

  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    session.endSession();
    throw error;
  }
});
