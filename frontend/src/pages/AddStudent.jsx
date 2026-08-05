import { useEffect, useState } from "react";
import { z } from "zod";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

// Same validation rules as the backend's admissionSchema — this copy exists purely
// for fast, friendly feedback in the UI. The backend re-validates independently,
// since this frontend check can always be bypassed by a determined user.
const admissionSchema = z.object({
  firstName: z.string().trim().min(2, "First name must be at least 2 characters"),
  lastName: z.string().trim().optional(),
  phone: z.string().trim().regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit mobile number"),
  email: z.string().trim().email("Enter a valid email address").optional().or(z.literal("")),
  parentName: z.string().trim().optional(),
  parentPhone: z
    .string()
    .trim()
    .regex(/^[6-9]\d{9}$/, "Enter a valid 10-digit parent phone number")
    .optional()
    .or(z.literal("")),
  education: z.string().trim().optional(),
  address: z.string().trim().optional(),
  seatNumber: z.coerce.number({ invalid_type_error: "Seat number is required" }).int().positive("Enter a valid seat number"),
  months: z.coerce.number().int().min(1).max(12),
});

const AddStudent = () => {
  const [form, setForm] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    email: "",
    parentName: "",
    parentPhone: "",
    address: "",
    education: "",
    seatNumber: "",
    paymentMethod: "cash",
    months: 1,
  });
  const [errors, setErrors] = useState({});
  const [shifts, setShifts] = useState([]);
  const [selectedShiftIds, setSelectedShiftIds] = useState([]);
  const [credentials, setCredentials] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const { data } = await axiosInstance.get("/admin/shifts");
        setShifts(data.data.filter((s) => s.isActive));
      } catch (err) {
        toast.error("Failed to load shifts");
      }
    };
    fetchShifts();
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    // Clear the field's error as soon as the user edits it
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: undefined });
    }
  };

  const toggleShift = (shiftId) => {
    setSelectedShiftIds((prev) =>
      prev.includes(shiftId) ? prev.filter((id) => id !== shiftId) : [...prev, shiftId]
    );
    if (errors.shiftIds) setErrors({ ...errors, shiftIds: undefined });
  };

  const monthlyFee = shifts
    .filter((s) => selectedShiftIds.includes(s._id))
    .reduce((sum, s) => sum + s.price, 0);
  const totalPrice = monthlyFee * Number(form.months || 1);

  const handleSubmit = async (e) => {
    e.preventDefault();

    // ---------- LEVEL 1: Frontend validation (Zod) ----------
    const result = admissionSchema.safeParse(form);
    const newErrors = {};

    if (!result.success) {
      result.error.issues.forEach((issue) => {
        newErrors[issue.path[0]] = issue.message;
      });
    }
    if (selectedShiftIds.length === 0) {
      newErrors.shiftIds = "Please select at least one shift";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      toast.error("Please fix the highlighted fields");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...result.data,
        shiftIds: selectedShiftIds,
      };
      const { data } = await axiosInstance.post("/admin/students/register", payload);
      toast.success("Student admitted successfully!");
      setCredentials(data.data.loginCredentials);
      if (data.data.emailResult?.sent) {
        toast.success("Credentials also emailed to the student");
      }
      setErrors({});
    } catch (err) {
      // ---------- LEVEL 2 feedback: server-side validation errors surface here ----------
      toast.error(err.response?.data?.message || "Admission failed");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-2xl p-6">
        <h2 className="mb-6 text-xl font-semibold">New Student Admission</h2>

        {credentials && (
          <div className="mb-6 rounded-md bg-green-50 p-4 text-sm text-green-800">
            ✅ Share these credentials with the student via WhatsApp:
            <br />
            Phone: <strong>{credentials.phone}</strong> | Password:{" "}
            <strong>{credentials.password}</strong>
          </div>
        )}

        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 rounded-xl bg-white p-6 shadow-sm md:grid-cols-2">
          <Input label="First Name" name="firstName" value={form.firstName} onChange={handleChange} error={errors.firstName} />
          <Input label="Last Name" name="lastName" value={form.lastName} onChange={handleChange} error={errors.lastName} />
          <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} />
          <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
          <Input label="Parent Name" name="parentName" value={form.parentName} onChange={handleChange} error={errors.parentName} />
          <Input label="Parent Phone" name="parentPhone" value={form.parentPhone} onChange={handleChange} error={errors.parentPhone} />
          <Input label="Education" name="education" value={form.education} onChange={handleChange} error={errors.education} />
          <Input label="Address" name="address" value={form.address} onChange={handleChange} error={errors.address} />
          <Input label="Seat Number" name="seatNumber" value={form.seatNumber} onChange={handleChange} error={errors.seatNumber} />

          <div className="col-span-full">
            <label className="mb-2 block text-sm font-medium text-gray-700">Select Shift(s)</label>
            {shifts.length === 0 ? (
              <p className="text-sm text-gray-500">
                No shifts found — run <code>npm run seed</code> in backend first.
              </p>
            ) : (
              <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
                {shifts.map((shift) => (
                  <label
                    key={shift._id}
                    className={`flex cursor-pointer items-center gap-2 rounded-md border px-3 py-2 text-sm ${
                      selectedShiftIds.includes(shift._id)
                        ? "border-primary bg-blue-50 text-primary"
                        : "border-gray-300 text-gray-700"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={selectedShiftIds.includes(shift._id)}
                      onChange={() => toggleShift(shift._id)}
                      className="accent-primary"
                    />
                    {shift.name} — ₹{shift.price}
                  </label>
                ))}
              </div>
            )}
            {errors.shiftIds && <p className="mt-1 text-xs text-red-600">{errors.shiftIds}</p>}
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Pay for how many months?</label>
            <select
              name="months"
              value={form.months}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-3 py-2"
            >
              {[1, 2, 3, 4, 5, 6, 9, 12].map((m) => (
                <option key={m} value={m}>
                  {m} month{m > 1 ? "s" : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Payment Method</label>
            <select
              name="paymentMethod"
              value={form.paymentMethod}
              onChange={handleChange}
              className="w-full rounded-md border border-gray-300 px-3 py-2"
            >
              <option value="cash">Cash</option>
              <option value="online">Online</option>
            </select>
          </div>

          {selectedShiftIds.length > 0 && (
            <div className="col-span-full rounded-md bg-blue-50 px-4 py-3 text-sm text-primary">
              Monthly fee: ₹{monthlyFee} × {form.months} month(s) = <strong>Total ₹{totalPrice}</strong>
            </div>
          )}

          <div className="col-span-full">
            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-md bg-primary py-2 font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {submitting ? "Admitting..." : "Admit Student"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

const Input = ({ label, error, ...props }) => (
  <div>
    <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
    <input
      {...props}
      className={`w-full rounded-md border px-3 py-2 focus:outline-none ${
        error ? "border-red-400 focus:border-red-500" : "border-gray-300 focus:border-primary"
      }`}
    />
    {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
  </div>
);

export default AddStudent;
