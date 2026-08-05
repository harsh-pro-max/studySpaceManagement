import { z } from "zod";
import ApiError from "../utils/ApiError.js";

// Same schema philosophy as the frontend — but this is the copy that actually
// protects the database, since a request could reach the server without ever
// going through the React form (e.g. via Postman or a malicious script).
export const admissionSchema = z.object({
  firstName: z.string().trim().min(2, "First name must be at least 2 characters"),
  lastName: z.string().trim().optional().default(""),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number"),
  email: z
    .string()
    .trim()
    .email("Enter a valid email address")
    .optional()
    .or(z.literal("")),
  parentName: z.string().trim().optional().default(""),
  parentPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit parent phone number")
    .optional()
    .or(z.literal("")),
  education: z.string().trim().optional().default(""),
  address: z.string().trim().optional().default(""),
  seatNumber: z.coerce.number().int().positive("Seat number must be a positive number"),
  shiftIds: z.array(z.string().regex(/^[0-9a-fA-F]{24}$/, "Invalid shift ID")).min(1, "Select at least one shift"),
  months: z.coerce.number().int().min(1).max(12).default(1),
  paymentMethod: z.enum(["cash", "online"]).default("cash"),
});

// Generic middleware factory — validates req.body against any Zod schema
// BEFORE the controller (and therefore before any DB call) ever runs.
export const validateBody = (schema) => (req, res, next) => {
  const result = schema.safeParse(req.body);

  if (!result.success) {
    const firstIssue = result.error.issues[0];
    throw new ApiError(400, firstIssue.message, result.error.issues);
  }

  // Replace req.body with the parsed/sanitized data (trimmed strings,
  // coerced numbers, defaults applied) so the controller can trust it fully.
  req.body = result.data;
  next();
};
