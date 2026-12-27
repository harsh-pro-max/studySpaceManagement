import { useEffect, useState } from "react";
import { z } from "zod";
import toast from "react-hot-toast";
import { useSearchParams } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import { fetchShareInfo, buildCredentialsMessage, buildWhatsappLink } from "../utils/whatsappMessage";
import Navbar from "../components/Navbar";

const todayStr = () => new Date().toISOString().slice(0, 10);

// Same validation rules as the backend's admissionSchema — this copy exists purely
// for fast, friendly feedback in the UI. The backend re-validates independently.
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
  aadharNumber: z
    .string()
    .trim()
    .regex(/^\d{12}$/, "Aadhar card must be exactly 12 digits")
    .optional()
    .or(z.literal("")),
  seatNumber: z.coerce.number({ invalid_type_error: "Seat number is required" }).int().positive("Enter a valid seat number"),
  months: z.coerce.number().int().min(1).max(12),
  admissionDate: z
    .string()
    .trim()
    .optional()
    .refine((val) => !val || new Date(val) <= new Date(), {
      message: "Admission date cannot be in the future",
    }),
});

const emptyForm = () => ({
  firstName: "",
  lastName: "",
  phone: "",
  email: "",
  parentName: "",
  parentPhone: "",
  education: "",
  address: "",
  aadharNumber: "",
  seatNumber: "",
  paymentMethod: "cash",
  months: 1,
  admissionDate: todayStr(), // defaults to today — staff only needs to change it for backdated entries
});

const AddStudent = () => {
  const [searchParams] = useSearchParams();
  const requestId = searchParams.get("requestId");
  const [form, setForm] = useState(emptyForm());
  const [errors, setErrors] = useState({});
  const [shifts, setShifts] = useState([]);
  const [seats, setSeats] = useState([]);
  const [loadingSeats, setLoadingSeats] = useState(true);
  const [selectedSeatDetails, setSelectedSeatDetails] = useState(null);
  const [selectedShiftIds, setSelectedShiftIds] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  // Snapshot of the admitted student (so the WhatsApp message doesn't change if the form is edited afterwards)
  const [admitted, setAdmitted] = useState(null);
  // Wi-Fi details + library name used in the WhatsApp message
  const [shareInfo, setShareInfo] = useState({ libraryName: "Study Space", wifi: { ssid: "", password: "" } });

  const fetchSeats = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/seats");
      setSeats(data.data);
    } catch (err) {
      console.error("Failed to load seats", err);
    } finally {
      setLoadingSeats(false);
    }
  };

  useEffect(() => {
    const id = searchParams.get("requestId") || searchParams.get("studentId");
    if (id) {
        const fetchStudentData = async () => {
            try {
                // Try fetching as a student detail first (if studentId was passed)
                const { data } = await axiosInstance.get(`/admin/students/${id}`);
                if (data && data.data) {
                    const { student, activeMembership } = data.data;
                    const user = student.userId || {};
                    setForm(prev => ({
                        ...prev,
                        firstName: user.firstName || "",
                        lastName: user.lastName || "",
                        phone: user.phone || "",
                        email: user.email || "",
                        parentName: student.parentName || "",
                        parentPhone: student.parentPhone || "",
                        education: student.education || "",
                        address: student.address || "",
                        aadharNumber: student.aadharNumber || "",
                    }));
                    if (activeMembership?.shifts) {
                        setSelectedShiftIds(activeMembership.shifts.map(s => s._id || s));
                    }
                    if (activeMembership?.seatNumber) {
                        setForm(prev => ({ ...prev, seatNumber: activeMembership.seatNumber }));
                    }
                }
            } catch (err) {
                // Fallback: try pending-requests if it was a requestId
                try {
                    const { data } = await axiosInstance.get("/admin/pending-requests");
                    const request = data.data.find(r => r._id === id);
                    if (request) {
                        setForm(prev => ({
                            ...prev,
                            firstName: request.userId?.firstName || "",
                            lastName: request.userId?.lastName || "",
                            phone: request.userId?.phone || "",
                            email: request.userId?.email || "",
                            parentName: request.parentName || "",
                            parentPhone: request.parentPhone || "",
                            education: request.education || "",
                            address: request.address || ""
                        }));
                        if (request.requestedShifts) {
                            setSelectedShiftIds(request.requestedShifts.map(s => s._id || s));
                        }
                    }
                } catch (innerErr) {
                    toast.error("Failed to load prefill data");
                }
            }
        };
        fetchStudentData();
    }
  }, [searchParams]);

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
    fetchSeats();
    fetchShareInfo().then(setShareInfo);
  }, []);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
    if (errors[e.target.name]) {
      setErrors({ ...errors, [e.target.name]: undefined });
    }
  };

  const handleSeatClick = (seat) => {
    setSelectedSeatDetails(seat);
    if (!seat.isBlocked) {
      setForm((prev) => ({ ...prev, seatNumber: seat.seatNumber }));
      if (errors.seatNumber) setErrors({ ...errors, seatNumber: undefined });
    }
  };

  const seatColor = (seat) => {
    if (seat.isBlocked) return "bg-slate-200 border-slate-300 text-slate-500 cursor-not-allowed";
    if (seat.occupiedShifts.length === 0) return "bg-white border-emerald-100 text-emerald-800 hover:ring-2 hover:ring-emerald-500 shadow-sm";
    if (seat.isFullyOccupied) return "bg-rose-50 border-rose-200 text-rose-800 hover:ring-2 hover:ring-emerald-500 shadow-sm";
    return "bg-emerald-50 border-emerald-200 text-emerald-800 hover:ring-2 hover:ring-emerald-500 shadow-sm";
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
      const studentIdParam = searchParams.get("studentId") || searchParams.get("requestId");
      const payload = {
        ...result.data,
        shiftIds: selectedShiftIds,
      };

      let response;
      if (studentIdParam) {
        response = await axiosInstance.post(`/admin/students/admit-pending/${studentIdParam}`, payload);
      } else {
        response = await axiosInstance.post("/admin/students/register", payload);
      }
      const data = response.data;
      toast.success("Student admitted successfully!");

      const creds = data.data.loginCredentials;
      setAdmitted({
        name: `${form.firstName} ${form.lastName}`.trim(),
        phone: creds.phone,
        password: creds.password,
        cardNumber: data.data.student?.libraryCardNumber ?? data.data.libraryCardNumber,
        seatNumber: form.seatNumber,
        shiftNames: shifts.filter((s) => selectedShiftIds.includes(s._id)).map((s) => s.name),
        months: Number(form.months),
        amount: totalPrice,
      });

      if (data.data.emailResult?.sent) {
        toast.success("Credentials also emailed to the student");
      }
      setErrors({});
      fetchSeats(); // Refresh seat layout after successful admission
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Admission failed");
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdmitAnother = () => {
    setAdmitted(null);
    setForm(emptyForm());
    setSelectedShiftIds([]);
    setErrors({});
    setSelectedSeatDetails(null);
    fetchSeats();
  };

  const whatsappMessage = admitted
    ? buildCredentialsMessage({
        type: "admission",
        libraryName: shareInfo.libraryName,
        wifi: shareInfo.wifi,
        ...admitted,
      })
    : "";

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(whatsappMessage);
      toast.success("Message copied");
    } catch (err) {
      toast.error("Could not copy the message");
    }
  };

  const isBackdated = form.admissionDate && form.admissionDate !== todayStr();

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-7xl p-6">
        <h2 className="mb-6 text-xl font-semibold">New Student Admission</h2>

        {admitted && (
          <div className="mb-6 overflow-hidden rounded-xl border border-green-200 bg-green-50">
            <div className="p-5">
              <p className="font-semibold text-green-900">✅ {admitted.name} has been admitted</p>
              <p className="mt-1 text-sm text-green-800">
                Send the login and Wi-Fi details to the student on WhatsApp. The password is shown only now and
                cannot be viewed again.
              </p>

              <div className="mt-4 grid gap-2 rounded-lg bg-white p-4 text-sm text-gray-700 sm:grid-cols-2">
                <p>
                  Login phone: <strong>{admitted.phone}</strong>
                </p>
                <p>
                  Password: <strong>{admitted.password}</strong>
                </p>
                {shareInfo.wifi.ssid ? (
                  <>
                    <p>
                      Wi-Fi name: <strong>{shareInfo.wifi.ssid}</strong>
                    </p>
                    <p>
                      Wi-Fi password: <strong>{shareInfo.wifi.password || "-"}</strong>
                    </p>
                  </>
                ) : (
                  <p className="text-orange-600 sm:col-span-2">
                    Wi-Fi details are not set yet — add them in Settings so they are included in the message.
                  </p>
                )}
              </div>

              <div className="mt-4 flex flex-wrap gap-3">
                <a
                  href={buildWhatsappLink(admitted.phone, whatsappMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  📲 Send on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="rounded-md border border-green-300 bg-white px-4 py-2 text-sm font-medium text-green-800 hover:bg-green-100"
                >
                  Copy message
                </button>
                <button
                  type="button"
                  onClick={handleAdmitAnother}
                  className="rounded-md px-4 py-2 text-sm font-medium text-green-900 hover:bg-green-100"
                >
                  Admit another student
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Left Side: Form */}
          <div className="lg:col-span-7">
            <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-4 rounded-xl bg-white p-6 shadow-sm md:grid-cols-2">
              <Input label="First Name" required name="firstName" value={form.firstName} onChange={handleChange} error={errors.firstName} />
              <Input label="Last Name" name="lastName" value={form.lastName} onChange={handleChange} error={errors.lastName} />
              <Input label="Phone" required name="phone" maxLength="10" value={form.phone} onChange={(e) => e.target.value.length <= 10 && handleChange(e)} error={errors.phone} />
              <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} />
              <Input label="Parent Name" name="parentName" value={form.parentName} onChange={handleChange} error={errors.parentName} />
              <Input label="Parent Phone" name="parentPhone" maxLength="10" value={form.parentPhone} onChange={(e) => e.target.value.length <= 10 && handleChange(e)} error={errors.parentPhone} />
              <Input label="Education" name="education" value={form.education} onChange={handleChange} error={errors.education} />
              <Input label="Address" name="address" value={form.address} onChange={handleChange} error={errors.address} />
              <Input label="Aadhar Number" name="aadharNumber" type="number" maxLength="12" value={form.aadharNumber} onChange={(e) => e.target.value.length <= 12 && handleChange(e)} error={errors.aadharNumber} />
              <Input label="Seat Number" required name="seatNumber" type="number" value={form.seatNumber} onChange={handleChange} error={errors.seatNumber} />

              {/* Admission Date — lets staff backdate an entry when digitizing an old paper record */}
              <div>
                <Input
                  label="Admission Date"
                  required
                  name="admissionDate"
                  type="date"
                  max={todayStr()}
                  value={form.admissionDate}
                  onChange={handleChange}
                  error={errors.admissionDate}
                />
                {isBackdated && (
                  <p className="mt-1 text-xs text-orange-600">
                    ⓘ Backdated entry — membership will be calculated from this past date, not today.
                  </p>
                )}
              </div>

              <div className="col-span-full">
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Select Shift(s) <span className="text-red-500">*</span>
                </label>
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
                <p className="mb-2 text-xs text-gray-400">
                  <span className="text-red-500">*</span> Required fields
                </p>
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

          {/* Right Side: Live Seat Selector Sidebar */}
          <div className="lg:col-span-5">
            <div className="sticky top-20 rounded-xl bg-white p-5 shadow-sm border border-gray-100">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold text-gray-800">Select Seat & Availability</h3>
                <span className="text-xs text-gray-500">Click seat to select</span>
              </div>

              {/* Mini Legend */}
              <div className="mb-4 flex flex-wrap gap-3 text-xs text-gray-600">
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-green-100 border border-green-300"></span>Free</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-yellow-100 border border-yellow-300"></span>Partial</span>
                <span className="flex items-center gap-1"><span className="h-2.5 w-2.5 rounded bg-red-100 border border-red-300"></span>Full</span>
              </div>

              {loadingSeats ? (
                <p className="py-8 text-center text-sm text-gray-400">Loading seat layout...</p>
              ) : seats.length === 0 ? (
                <p className="py-8 text-center text-sm text-gray-400">No seats configured.</p>
              ) : (
                <div className="grid grid-cols-5 gap-2 max-h-[420px] overflow-y-auto pr-1">
                  {seats.map((seat) => (
                    <button
                      key={seat.seatNumber}
                      type="button"
                      onClick={() => handleSeatClick(seat)}
                      className={`flex flex-col items-center justify-center rounded border p-1.5 text-xs transition ${
                        String(form.seatNumber) === String(seat.seatNumber)
                          ? "ring-2 ring-primary border-primary bg-blue-50 font-bold"
                          : ""
                      } ${seatColor(seat)}`}
                    >
                      <span className="font-bold">#{seat.seatNumber}</span>
                      <span className="text-[10px] opacity-75">{seat.occupiedShifts.length} booked</span>
                    </button>
                  ))}
                </div>
              )}

              {/* Clicked Seat Details Preview */}
              {selectedSeatDetails && (
                <div className="mt-4 rounded-lg bg-gray-50 p-3 border border-gray-200 text-xs">
                  <p className="font-semibold text-gray-800 mb-1">
                    Seat #{selectedSeatDetails.seatNumber} Status:
                  </p>
                  {selectedSeatDetails.isBlocked ? (
                    <span className="text-red-600 font-medium">Blocked for maintenance</span>
                  ) : selectedSeatDetails.occupiedShifts.length === 0 ? (
                    <span className="text-green-600 font-medium">Fully Available for all shifts!</span>
                  ) : (
                    <div className="space-y-1 mt-1">
                      {selectedSeatDetails.occupiedShifts.map((occ, idx) => (
                        <div key={idx} className="flex justify-between text-gray-600">
                          <span>{occ.shiftName}:</span>
                          <span className="font-medium text-red-600">{occ.studentName || "Occupied"}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

const Input = ({ label, error, required, ...props }) => (
  <div>
    <label className="mb-1 block text-sm font-medium text-gray-700">
      {label} {required && <span className="text-red-500">*</span>}
    </label>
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