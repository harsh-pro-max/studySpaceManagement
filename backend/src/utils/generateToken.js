import jwt from "jsonwebtoken";

// Generates a JWT and sets it as an HTTP-only cookie
const generateTokenAndSetCookie = (res, userId, role) => {
  const token = jwt.sign({ id: userId, role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRY || "7d",
  });

  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  });

  return token;
};

// Auto-generates library card number like LIB-001, LIB-002...
const generateLibraryCardNumber = (count) => {
  const nextNumber = count + 1;
  return `LIB-${String(nextNumber).padStart(3, "0")}`;
};

// Auto-generates a receipt number like RCPT-0001
const generateReceiptNumber = (count) => {
  const nextNumber = count + 1;
  return `RCPT-${String(nextNumber).padStart(4, "0")}`;
};

// Generates a simple random password to send students via WhatsApp/email
const generateRandomPassword = (length = 8) => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
  let password = "";
  for (let i = 0; i < length; i++) {
    password += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return password;
};

export {
  generateTokenAndSetCookie,
  generateLibraryCardNumber,
  generateReceiptNumber,
  generateRandomPassword,
};
