import Student from "../models/Student.model.js";
import { User } from "../models/User.model.js";
import Membership from "../models/Membership.model.js";
import Shift from "../models/Shift.model.js";
import Seat from "../models/Seat.model.js";
import Transaction from "../models/Transaction.model.js";
import Attendance from "../models/Attendance.model.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import asyncHandler from "../utils/asyncHandler.js";
import mongoose from "mongoose";
import { generateLibraryCardNumber, generateRandomPassword, generateReceiptNumber } from "../utils/generateToken.js";
import { sendCredentialsEmail } from "../utils/sendEmail.js";

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;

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

    const seat = await Seat.findOne({ seatNumber }).session(session);
    if (!seat) throw new ApiError(404, "Seat does not exist");
    if (seat.isBlocked) throw new ApiError(400, "This seat is currently blocked for maintenance");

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
      throw new ApiError(400, "One or more selected shifts are invalid");
    }
    const monthlyFee = shifts.reduce((sum, s) => sum + s.price, 0);
    const totalAmountPaid = monthlyFee * monthsCount;

    const rawPassword = generateRandomPassword();
    const user = await User.create([{
      firstName,
      lastName: lastName || "",
      phone,
      email: email || undefined,
      password: rawPassword,
      role: "student",
    }], { session });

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

    const startDate = admissionDate ? new Date(admissionDate) : new Date();
    const expiryDate = new Date(startDate.getTime() + monthsCount * THIRTY_DAYS_MS);
    const membershipStatus = expiryDate < new Date() ? "expired" : "active";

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
      new ApiResponse(201, {
        student: student[0],
        membership: membership[0],
        transaction: transaction[0],
        loginCredentials: { phone, password: rawPassword },
        emailResult,
      }, "Student admitted successfully")
    );
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    throw error;
  }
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
    if (!studentDoc) throw new ApiError(404, "Student record not found");
    if (studentDoc.status !== "pending") {
      throw new ApiError(400, `Student is already ${studentDoc.status}. Cannot admit.`);
    }

    const userDoc = await User.findById(studentDoc.userId).session(session);
    if (!userDoc) throw new ApiError(404, "User account not found");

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
    if (shifts.length !== shiftIds.length) throw new ApiError(400, "Invalid shifts selected");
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
    const membershipStatus = expiryDate < new Date() ? "expired" : "active";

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
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

export const getDashboardStats = asyncHandler(async (req, res) => {
  const now = new Date();
  await Membership.updateMany({ status: "active", expiryDate: { $lte: now } }, { status: "expired" });
  
  const activeStudentIds = await Membership.distinct("studentId", { status: "active", expiryDate: { $gt: now } });
  await Student.updateMany({ _id: { $nin: activeStudentIds }, status: "active" }, { status: "expired" });

  const totalStudents = await Student.countDocuments({ status: { $ne: "pending" } });
  const activeStudents = await Student.countDocuments({ status: "active" });

  const todayStart = new Date();
  todayStart.setHours(0, 0, 0, 0);
  const todaysTransactions = await Transaction.find({ createdAt: { $gte: todayStart } });
  const revenueToday = todaysTransactions.reduce((sum, t) => sum + t.amount, 0);
  const allTransactions = await Transaction.find();
  const totalRevenue = allTransactions.reduce((sum, t) => sum + t.amount, 0);

  const activeMemberships = await Membership.find({ status: "active", expiryDate: { $gt: now } }).populate("studentId");
  const validMemberships = activeMemberships.filter((m) => m.studentId && m.studentId.status === "active");
  const occupiedSeatsCount = new Set(validMemberships.map((m) => m.seatNumber)).size;
  const totalSeats = await Seat.countDocuments();

  return res.status(200).json(new ApiResponse(200, {
    totalStudents, activeStudents, revenueToday, totalRevenue, occupiedSeatsCount, totalSeats
  }));
});

export const getSeatLayout = asyncHandler(async (req, res) => {
  const { onlyAvailable } = req.query;
  const seats = await Seat.find().sort({ seatNumber: 1 });
  const now = new Date();
  const activeMemberships = await Membership.find({ status: "active", expiryDate: { $gt: now } })
    .populate("shifts")
    .populate({ path: "studentId", populate: { path: "userId" } });

  let seatLayout = seats.map((seat) => {
    const validMemberships = activeMemberships.filter((m) => {
      if (m.seatNumber !== seat.seatNumber) return false;
      const student = m.studentId;
      if (!student || student.status === "blocked" || student.status === "expired" || student.status === "pending") return false;
      return true;
    });

    const occupiedShifts = [];
    validMemberships.forEach((m) => {
      m.shifts.forEach((s) => {
        occupiedShifts.push({ shiftId: s._id, shiftName: s.name, studentName: `${m.studentId.userId.firstName} ${m.studentId.userId.lastName}` });
      });
    });

    return { ...seat.toObject(), occupiedShifts, isFullyOccupied: occupiedShifts.length >= 3 };
  });

  if (onlyAvailable === "true") {
    seatLayout = seatLayout.filter((s) => s.occupiedShifts.length === 0 && !s.isBlocked);
  }
  return res.status(200).json(new ApiResponse(200, seatLayout));
});

export const getAllStudents = asyncHandler(async (req, res) => {
  const { search, status, sortBy = "admissionDate", order = "desc" } = req.query;

  const studentFilter = { status: { $ne: "pending" } };
  if (status) studentFilter.status = status;

  let students = await Student.find(studentFilter).populate("userId").lean();
  const studentIds = students.map((s) => s._id);
  const memberships = await Membership.find({ studentId: { $in: studentIds } }).populate("shifts").sort({ createdAt: -1 }).lean();

  students = students.map((student) => {
    const membership = memberships.find((m) => m.studentId.toString() === student._id.toString());
    const daysLeft = membership ? Math.ceil((new Date(membership.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
    const calculatedStatus = student.status === "blocked" ? "blocked" : (daysLeft !== null && daysLeft < 0 ? "expired" : student.status);
    const finalDaysLeft = (calculatedStatus === "expired") ? 0 : daysLeft;

    return {
      ...student,
      status: calculatedStatus,
      admissionDate: membership?.startDate || student.createdAt,
      membership: membership ? { _id: membership._id, seatNumber: membership.seatNumber, shifts: membership.shifts.map((s) => s.name), expiryDate: membership.expiryDate, daysLeft: finalDaysLeft, status: membership.status } : null,
    };
  });

  if (search) {
    const term = search.toLowerCase();
    students = students.filter((s) => s.userId?.firstName?.toLowerCase().includes(term) || s.userId?.phone?.includes(term) || s.libraryCardNumber?.toLowerCase().includes(term));
  }

  const dir = order === "asc" ? 1 : -1;
  students.sort((a, b) => {
    if (sortBy === "name") return dir * (a.userId?.firstName || "").localeCompare(b.userId?.firstName || "");
    if (sortBy === "daysLeft") return dir * ((a.membership?.daysLeft ?? Infinity) - (b.membership?.daysLeft ?? Infinity));
    if (sortBy === "seatNumber") return dir * ((a.membership?.seatNumber ?? Infinity) - (b.membership?.seatNumber ?? Infinity));
    return dir * (new Date(a.admissionDate) - new Date(b.admissionDate));
  });

  return res.status(200).json(new ApiResponse(200, students));
});

export const getStudentById = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const student = await Student.findById(studentId).populate("userId").populate("requestedShifts");
  if (!student) throw new ApiError(404, "Student not found");
  const memberships = await Membership.find({ studentId }).populate("shifts").sort({ createdAt: -1 });
  const transactions = await Transaction.find({ studentId }).sort({ createdAt: -1 });
  const activeMembership = memberships.find((m) => m.status === "active") || memberships[0] || null;
  const daysLeft = activeMembership ? Math.ceil((new Date(activeMembership.expiryDate) - new Date()) / (1000 * 60 * 60 * 24)) : null;
  return res.status(200).json(new ApiResponse(200, { student, memberships, transactions, activeMembership, daysLeft }));
});

export const getAllShifts = asyncHandler(async (req, res) => {
  const shifts = await Shift.find({ isActive: true });
  return res.status(200).json(new ApiResponse(200, shifts, "Shifts fetched"));
});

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

export const deleteShift = asyncHandler(async (req, res) => {
  const { shiftId } = req.params;
  const inUse = await Membership.findOne({ shifts: shiftId, status: "active" });
  if (inUse) throw new ApiError(409, "Cannot delete — this shift is currently used by an active membership. Deactivate it instead.");
  await Shift.findByIdAndDelete(shiftId);
  return res.status(200).json(new ApiResponse(200, {}, "Shift deleted"));
});

export const getExpiringMemberships = asyncHandler(async (req, res) => {
  const now = new Date();
  const sevenDaysNow = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const expiring = await Membership.find({ status: "active", expiryDate: { $gte: now, $lte: sevenDaysNow } })
    .populate({ path: "studentId", populate: { path: "userId" } }).populate("shifts").sort({ expiryDate: 1 });
  return res.status(200).json(new ApiResponse(200, expiring));
});

export const renewMembership = asyncHandler(async (req, res) => {
  const { membershipId } = req.params;
  const { months, seatNumber, shiftIds, amount, paymentMethod } = req.body;
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const membership = await Membership.findById(membershipId).session(session);
    if (!membership) throw new ApiError(404, "Membership not found");
    const monthsCount = Number(months) || 1;
    const finalSeatNumber = seatNumber || membership.seatNumber;
    const finalShiftIds = shiftIds || membership.shifts;
    if (seatNumber || shiftIds) {
      const now = new Date();
      const existingActive = await Membership.findOne({ _id: { $ne: membershipId }, studentId: { $ne: membership.studentId }, seatNumber: finalSeatNumber, status: "active", shifts: { $in: finalShiftIds }, expiryDate: { $gt: now } }).populate("studentId").session(session);
      if (existingActive && existingActive.studentId?.status === "active") throw new ApiError(409, "Selected seat/shift is already occupied by another active member");
    }
    const baseDate = new Date(membership.expiryDate) > new Date() ? new Date(membership.expiryDate) : new Date();
    membership.expiryDate = new Date(baseDate.getTime() + monthsCount * THIRTY_DAYS_MS);
    membership.seatNumber = finalSeatNumber;
    membership.shifts = finalShiftIds;
    membership.status = "active";
    membership.isRenewed = true;
    membership.totalAmountPaid += amount;
    await membership.save({ session });
    await Student.findByIdAndUpdate(membership.studentId, { status: "active" }).session(session);
    let txnCount = await Transaction.countDocuments().session(session);
    let receiptNumber = generateReceiptNumber(txnCount);
    await Transaction.create([{ studentId: membership.studentId, membershipId: membership._id, amount, paymentMethod: paymentMethod || "cash", receiptNumber }], { session });
    await session.commitTransaction();
    session.endSession();
    return res.status(200).json(new ApiResponse(200, membership, `Membership renewed for ${monthsCount} month(s)`));
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    session.endSession();
    throw error;
  }
});

export const updateMembershipSeat = asyncHandler(async (req, res) => {
  const { membershipId } = req.params;
  const { seatNumber, shiftIds } = req.body;
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const membership = await Membership.findById(membershipId).session(session);
    if (!membership) throw new ApiError(404, "Membership not found");
    const now = new Date();
    const existingActive = await Membership.findOne({ _id: { $ne: membershipId }, studentId: { $ne: membership.studentId }, seatNumber: Number(seatNumber), status: "active", shifts: { $in: shiftIds }, expiryDate: { $gt: now } }).populate("studentId").session(session);
    if (existingActive && existingActive.studentId?.status === "active") throw new ApiError(409, "Selected seat/shift is already occupied by another active member");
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

export const checkInStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const membership = await Membership.findOne({ studentId, status: "active" });
  if (!membership) throw new ApiError(400, "No active membership found for this student");
  const attendance = await Attendance.create({ studentId, membershipId: membership._id, checkIn: new Date(), status: "checked-in" });
  return res.status(201).json(new ApiResponse(201, attendance, "Checked in"));
});

export const checkOutStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const attendance = await Attendance.findOne({ studentId, status: "checked-in" }).sort({ createdAt: -1 });
  if (!attendance) throw new ApiError(400, "No active check-in found for this student");
  attendance.checkOut = new Date();
  attendance.status = "checked-out";
  await attendance.save();
  return res.status(200).json(new ApiResponse(200, attendance, "Checked out"));
});

export const resetStudentPassword = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");
  const user = await User.findById(student.userId);
  const newPassword = generateRandomPassword();
  user.password = newPassword;
  await user.save();
  return res.status(200).json(new ApiResponse(200, { loginCredentials: { phone: user.phone, password: newPassword } }, "Password reset successful"));
});

export const registerStaff = asyncHandler(async (req, res) => {
  const { firstName, lastName, phone, email, password } = req.body;
  const existingUser = await User.findOne({ phone });
  if (existingUser) throw new ApiError(409, "Phone number already registered");
  const staff = await User.create({ firstName, lastName: lastName || "", phone, email: email || undefined, password, role: "admin" });
  return res.status(201).json(new ApiResponse(201, { _id: staff._id, firstName: staff.firstName, lastName: staff.lastName, phone: staff.phone }, "Staff account created"));
});

export const getAllStaff = asyncHandler(async (req, res) => {
  const staff = await User.find({ role: "admin" }).select("firstName lastName phone email createdAt");
  return res.status(200).json(new ApiResponse(200, staff));
});

export const deleteStaff = asyncHandler(async (req, res) => {
  const { staffId } = req.params;
  const staff = await User.findOneAndDelete({ _id: staffId, role: "admin" });
  if (!staff) throw new ApiError(404, "Staff account not found");
  return res.status(200).json(new ApiResponse(200, null, "Staff account deleted successfully"));
});

export const updateStudentStatus = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { status } = req.body;
  if (!["active", "expired", "blocked"].includes(status)) throw new ApiError(400, "Invalid status");
  if (status === "active") {
    const student = await Student.findById(studentId);
    const now = new Date();
    const activeMembership = await Membership.findOne({ studentId, status: "active", expiryDate: { $gt: now } });
    if (!activeMembership) throw new ApiError(400, "Cannot activate: No valid membership found. Please use the 'Renew' option instead.");
    const existingActive = await Membership.findOne({ _id: { $ne: activeMembership._id }, seatNumber: activeMembership.seatNumber, status: "active", shifts: { $in: activeMembership.shifts }, expiryDate: { $gt: now } }).populate("studentId");
    if (existingActive && existingActive.studentId?.status === "active") throw new ApiError(409, `Cannot activate: Seat ${activeMembership.seatNumber} is now occupied by another student.`);
  }
  if (status === "expired") await Membership.updateMany({ studentId, status: "active" }, { status: "expired" });
  const student = await Student.findByIdAndUpdate(studentId, { status }, { new: true });
  return res.status(200).json(new ApiResponse(200, student, "Status updated"));
});

export const updateStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const { firstName, lastName, phone, email, parentName, parentPhone, address, education, aadharNumber } = req.body;
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");
  const user = await User.findById(student.userId);
  if (firstName) user.firstName = firstName;
  if (lastName !== undefined) user.lastName = lastName;
  if (phone && phone !== user.phone) {
    const exists = await User.findOne({ phone });
    if (exists) throw new ApiError(409, "Phone number in use");
    user.phone = phone;
  }
  if (email !== undefined) user.email = email;
  await user.save();
  if (parentName !== undefined) student.parentName = parentName;
  if (parentPhone !== undefined) student.parentPhone = parentPhone;
  if (address !== undefined) student.address = address;
  if (education !== undefined) student.education = education;
  if (aadharNumber !== undefined) student.aadharNumber = aadharNumber;
  await student.save();
  return res.status(200).json(new ApiResponse(200, student, "Student updated"));
});

export const deleteStudent = asyncHandler(async (req, res) => {
  const { studentId } = req.params;
  const student = await Student.findById(studentId);
  if (!student) throw new ApiError(404, "Student not found");
  await Promise.all([Membership.deleteMany({ studentId }), Transaction.deleteMany({ studentId }), Attendance.deleteMany({ studentId }), User.findByIdAndDelete(student.userId), Student.findByIdAndDelete(studentId)]);
  return res.status(200).json(new ApiResponse(200, {}, "Student deleted"));
});

export const createShift = asyncHandler(async (req, res) => {
  const { name, startTime, endTime, price } = req.body;
  const shift = await Shift.create({ name, startTime, endTime, price });
  return res.status(201).json(new ApiResponse(201, shift, "Shift created"));
});
