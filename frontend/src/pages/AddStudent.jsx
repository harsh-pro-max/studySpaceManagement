import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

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

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const toggleShift = (shiftId) => {
    setSelectedShiftIds((prev) =>
      prev.includes(shiftId) ? prev.filter((id) => id !== shiftId) : [...prev, shiftId]
    );
  };

  const monthlyFee = shifts
    .filter((s) => selectedShiftIds.includes(s._id))
    .reduce((sum, s) => sum + s.price, 0);
  const totalPrice = monthlyFee * Number(form.months || 1);

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (selectedShiftIds.length === 0) {
      toast.error("Please select at least one shift");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        ...form,
        seatNumber: Number(form.seatNumber),
        months: Number(form.months),
        shiftIds: selectedShiftIds,
      };
      const { data } = await axiosInstance.post("/admin/students/register", payload);
      toast.success("Student admitted successfully!");
      setCredentials(data.data.loginCredentials);
      if (data.data.emailResult?.sent) {
        toast.success("Credentials also emailed to the student");
      }
    } catch (err) {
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
          <Input label="First Name" name="firstName" value={form.firstName} onChange={handleChange} required />
          <Input label="Last Name" name="lastName" value={form.lastName} onChange={handleChange} />
          <Input label="Phone" name="phone" value={form.phone} onChange={handleChange} required />
          <Input label="Email (optional)" name="email" type="email" value={form.email} onChange={handleChange} />
          <Input label="Parent Name" name="parentName" value={form.parentName} onChange={handleChange} />
          <Input label="Parent Phone" name="parentPhone" value={form.parentPhone} onChange={handleChange} />
          <Input label="Education" name="education" value={form.education} onChange={handleChange} />
          <Input label="Address" name="address" value={form.address} onChange={handleChange} />
          <Input label="Seat Number (1-100)" name="seatNumber" value={form.seatNumber} onChange={handleChange} required />

          {/* Shift selection — simple checkboxes, no manual ID entry needed */}
          <div className="col-span-full">
            <label className="mb-2 block text-sm font-medium text-gray-700">
              Select Shift(s)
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
          </div>

          {/* Months selection — student can pay for multiple months upfront */}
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
              Monthly fee: ₹{monthlyFee} × {form.months} month(s) ={" "}
              <strong>Total ₹{totalPrice}</strong>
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

const Input = ({ label, ...props }) => (
  <div>
    <label className="mb-1 block text-sm font-medium text-gray-700">{label}</label>
    <input {...props} className="w-full rounded-md border border-gray-300 px-3 py-2 focus:border-primary focus:outline-none" />
  </div>
);

export default AddStudent;