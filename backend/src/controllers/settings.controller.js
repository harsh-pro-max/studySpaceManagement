import asyncHandler from "../utils/asyncHandler.js";
import ApiError from "../utils/ApiError.js";
import ApiResponse from "../utils/ApiResponse.js";
import Settings from "../models/Settings.model.js";
import Seat from "../models/Seat.model.js";
import Membership from "../models/Membership.model.js";

const getOrCreateSettings = async () => {
  let settings = await Settings.findOne();
  if (!settings) {
    settings = await Settings.create({});
  }
  return settings;
};

// PUBLIC-ish (admin only in practice): current settings, e.g. totalSeats
export const getSettings = asyncHandler(async (req, res) => {
  const settings = await getOrCreateSettings();
  const actualSeatCount = await Seat.countDocuments();
  return res.status(200).json(new ApiResponse(200, { ...settings.toObject(), actualSeatCount }));
});

// ADMIN: change total seat capacity — grows or shrinks the Seat collection to match.
export const updateTotalSeats = asyncHandler(async (req, res) => {
  const session = req.session;

  const { totalSeats } = req.body;

  if (!totalSeats || totalSeats < 1) {
    throw new ApiError(400, "totalSeats must be a positive number");
  }

  const currentCount = await Seat.countDocuments();

  if (totalSeats > currentCount) {
    // Growing: add new seats numbered from currentCount+1 to totalSeats
    const newSeats = [];
    for (let i = currentCount + 1; i <= totalSeats; i++) {
      newSeats.push({ seatNumber: i });
    }
    await Seat.insertMany(newSeats);
  } else if (totalSeats < currentCount) {
    // Shrinking: only allowed if none of the seats being removed have an active membership
    // Use a session-aware query to prevent race conditions between checking and deleting
    const seatsToRemove = await Seat.find({ seatNumber: { $gt: totalSeats } }).session(session);
    const seatNumbersToRemove = seatsToRemove.map((s) => s.seatNumber);

    // Check if any of these seats are currently occupied by an active membership
    // We check all seat numbers at once for efficiency
    const inUse = await Membership.findOne({
      seatNumber: { $in: seatNumbersToRemove },
      status: "active",
    }).session(session);

    if (inUse) {
      await session.abortTransaction();
      throw new ApiError(
        409,
        `Cannot reduce seats below ${currentCount} — seat #${inUse.seatNumber} is currently occupied. Free it up first or choose a higher number.`
      );
    }

    await Seat.deleteMany({ seatNumber: { $gt: totalSeats } });
  }

  const settings = await getOrCreateSettings();
  settings.totalSeats = totalSeats;
  await settings.save();

  return res.status(200).json(new ApiResponse(200, settings, "Seat capacity updated"));
});

// ADMIN: update WiFi SSID/password shown to active students
export const updateWifiSettings = asyncHandler(async (req, res) => {
  const { wifiSsid, wifiPassword } = req.body;

  const settings = await getOrCreateSettings();
  if (wifiSsid !== undefined) settings.wifiSsid = wifiSsid;
  if (wifiPassword !== undefined) settings.wifiPassword = wifiPassword;
  await settings.save();

  return res.status(200).json(new ApiResponse(200, settings, "WiFi settings updated"));
});
