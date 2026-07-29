import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import User from "../models/User.model.js";
import Student from "../models/Student.model.js";
import { generateTokenAndSetCookie } from "../utils/generateToken.js";

// Shared login logic for both admin and student
// Login is done via phone + password (students get password via WhatsApp)
export const login = asyncHandler(async (req, res) => {
  const { phone, password } = req.body;

  if (!phone || !password) {
    throw new ApiError(400, "Phone and password are required");
  }

  const user = await User.findOne({ phone }).select("+password");
  if (!user) {
    throw new ApiError(401, "Invalid credentials");
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new ApiError(401, "Invalid credentials");
  }

  generateTokenAndSetCookie(res, user._id, user.role);

  const safeUser = {
    _id: user._id,
    firstName: user.firstName,
    lastName: user.lastName,
    phone: user.phone,
    role: user.role,
  };

  return res
    .status(200)
    .json(new ApiResponse(200, safeUser, "Login successful"));
});

export const logout = asyncHandler(async (req, res) => {
  res.clearCookie("token");
  return res.status(200).json(new ApiResponse(200, {}, "Logged out"));
});

// Lets any logged-in user (admin or student) change their own password
export const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  if (!currentPassword || !newPassword) {
    throw new ApiError(400, "Current and new password are required");
  }
  if (newPassword.length < 6) {
    throw new ApiError(400, "New password must be at least 6 characters");
  }

  const user = await User.findById(req.user._id).select("+password");
  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new ApiError(401, "Current password is incorrect");
  }

  user.password = newPassword;
  await user.save();

  return res.status(200).json(new ApiResponse(200, {}, "Password changed successfully"));
});

// Returns currently logged-in user (used on app load to check auth state)
export const checkAuth = asyncHandler(async (req, res) => {
  const user = req.user;

  let extra = {};
  if (user.role === "student") {
    const student = await Student.findOne({ userId: user._id });
    extra = { studentProfile: student };
  }

  return res.status(200).json(
    new ApiResponse(
      200,
      {
        _id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        phone: user.phone,
        role: user.role,
        ...extra,
      },
      "Authenticated"
    )
  );
});

