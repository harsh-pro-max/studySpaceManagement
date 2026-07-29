// Run once with: npm run seed
import dotenv from "dotenv";
dotenv.config();

import connectDB from "../config/db.js";
import Seat from "../models/Seat.model.js";
import Shift from "../models/Shift.model.js";
import User from "../models/User.model.js";

const seed = async () => {
  await connectDB();

  // 1. Seed 100 seats (1 to 100) if not already present
  const seatCount = await Seat.countDocuments();
  if (seatCount === 0) {
    const seats = Array.from({ length: 100 }, (_, i) => ({ seatNumber: i + 1 }));
    await Seat.insertMany(seats);
    console.log("✅ 100 seats created");
  } else {
    console.log("ℹ️ Seats already exist, skipping");
  }

  // 2. Seed default shifts (edit price/timings as needed)
  const shiftCount = await Shift.countDocuments();
  if (shiftCount === 0) {
    await Shift.insertMany([
      { name: "Morning (6 AM - 10 AM)", startTime: "06:00", endTime: "10:00", price: 250 },
      { name: "Day (10 AM - 2 PM)", startTime: "10:00", endTime: "14:00", price: 250 },
      { name: "Afternoon (2 PM - 6 PM)", startTime: "14:00", endTime: "18:00", price: 250 },
      { name: "Evening (6 PM - 10 PM)", startTime: "18:00", endTime: "22:00", price: 250 },
    ]);
    console.log("✅ Default shifts created");
  } else {
    console.log("ℹ️ Shifts already exist, skipping");
  }

  // 3. Seed the single admin account
  const adminExists = await User.findOne({ role: "admin" });
  if (!adminExists) {
    await User.create({
      firstName: "Admin",
      phone: process.env.ADMIN_PHONE || "9999999999",
      password: process.env.ADMIN_PASSWORD || "Admin@123",
      role: "admin",
    });
    console.log("✅ Admin account created (check .env for credentials)");
  } else {
    console.log("ℹ️ Admin already exists, skipping");
  }

  console.log("🌱 Seeding complete");
  process.exit(0);
};

seed().catch((err) => {
  console.error("❌ Seeding failed:", err);
  process.exit(1);
});
