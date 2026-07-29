import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import Student from "../models/Student.model.js";
import Membership from "../models/Membership.model.js";
import Transaction from "../models/Transaction.model.js";
import Settings from "../models/Settings.model.js";

// Helper: get the logged-in student's profile doc from req.user
const getStudentProfile = async (userId) => {
  const student = await Student.findOne({ userId }).populate("userId");
  if (!student) throw new ApiError(404, "Student profile not found");
  return student;
};

export const getProfile = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  return res.status(200).json(new ApiResponse(200, student));
});

// Digital ID card data: name, card no, seat no, shift, expiry
export const getDigitalId = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);

  const membership = await Membership.findOne({
    studentId: student._id,
    status: "active",
  })
    .populate("shifts")
    .sort({ createdAt: -1 });

  if (!membership) {
    throw new ApiError(404, "No active membership found");
  }

  return res.status(200).json(
    new ApiResponse(200, {
      name: `${student.userId.firstName} ${student.userId.lastName || ""}`.trim(),
      libraryCardNumber: student.libraryCardNumber,
      seatNumber: membership.seatNumber,
      shifts: membership.shifts.map((s) => ({ name: s.name, time: `${s.startTime} - ${s.endTime}` })),
      expiryDate: membership.expiryDate,
      status: student.status,
    })
  );
});

// Current membership status (used to show "X days left" banner)
export const getMembershipStatus = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);

  const membership = await Membership.findOne({ studentId: student._id })
    .populate("shifts")
    .sort({ createdAt: -1 });

  if (!membership) {
    return res.status(200).json(new ApiResponse(200, null, "No membership found"));
  }

  const daysLeft = Math.ceil((membership.expiryDate - new Date()) / (1000 * 60 * 60 * 24));

  return res.status(200).json(new ApiResponse(200, { ...membership.toObject(), daysLeft }));
});

export const getPaymentHistory = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);
  const transactions = await Transaction.find({ studentId: student._id }).sort({ createdAt: -1 });
  return res.status(200).json(new ApiResponse(200, transactions));
});

// Wi-Fi info is only shown if the student's membership is currently active
export const getWifiInfo = asyncHandler(async (req, res) => {
  const student = await getStudentProfile(req.user._id);

  const activeMembership = await Membership.findOne({
    studentId: student._id,
    status: "active",
    expiryDate: { $gte: new Date() },
  });

  if (!activeMembership) {
    throw new ApiError(403, "Wi-Fi access is only available for active members");
  }

  const settings = await Settings.findOne();

  return res.status(200).json(
    new ApiResponse(200, {
      ssid: settings?.wifiSsid || process.env.LIBRARY_WIFI_SSID || "Library-WiFi",
      password: settings?.wifiPassword || process.env.LIBRARY_WIFI_PASSWORD || "changeMe123",
    })
  );
});
