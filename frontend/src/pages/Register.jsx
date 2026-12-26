import { useState, useEffect } from "react";
import { useNavigate, Link } from "react-router-dom";
import { useDispatch } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import toast from "react-hot-toast";
import { checkAuth } from "../store/authSlice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    password: "",
    aadharNumber: "",
    parentName: "",
    parentPhone: "",
    address: "",
    education: "",
    requestedShiftIds: [],
  });
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();
  const dispatch = useDispatch();

  useEffect(() => {
    const fetchShifts = async () => {
      try {
        const { data } = await axiosInstance.get("/content/shifts");
        setShifts(data.data);
      } catch (err) {
        toast.error("Failed to load shifts");
      }
    };
    fetchShifts();
  }, []);

  const handleShiftToggle = (id) => {
    const current = [...formData.requestedShiftIds];
    const index = current.indexOf(id);
    if (index > -1) {
      current.splice(index, 1);
    } else {
      current.push(id);
    }
    setFormData({ ...formData, requestedShiftIds: current });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.requestedShiftIds.length === 0) {
      toast.error("Please select at least one shift");
      return;
    }
    setLoading(true);
    try {
      await axiosInstance.post("/auth/register", formData);
      toast.success("Registration request submitted!");
      await dispatch(checkAuth());
      navigate("/student/dashboard");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-2xl overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-100">
        <div className="bg-emerald-600 px-8 py-8 text-white text-center">
          <h1 className="text-2xl font-black tracking-tight">Join StudySpace</h1>
          <p className="text-xs text-emerald-100 mt-2">Request your seat at City Library Bhabua</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Personal Information</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                placeholder="First Name"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.firstName}
                onChange={(e) => setFormData({...formData, firstName: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Last Name"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.lastName}
                onChange={(e) => setFormData({...formData, lastName: e.target.value})}
              />
              <input
                type="tel"
                placeholder="Phone Number (10 digits)"
                maxLength={10}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.phone}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 10) setFormData({ ...formData, phone: val });
                }}
                required
              />
              <input
                type="password"
                placeholder="Create Password"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.password}
                onChange={(e) => setFormData({...formData, password: e.target.value})}
                required
              />
              <input
                type="text"
                placeholder="Aadhar Number (12 digits)"
                maxLength={12}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.aadharNumber}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 12) setFormData({ ...formData, aadharNumber: val });
                }}
              />
              <input
                type="text"
                placeholder="Education (e.g. B.Tech, UPSC)"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.education}
                onChange={(e) => setFormData({...formData, education: e.target.value})}
              />
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Contact & Address</h3>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <input
                type="text"
                placeholder="Parent/Guardian Name"
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.parentName}
                onChange={(e) => setFormData({...formData, parentName: e.target.value})}
              />
              <input
                type="tel"
                placeholder="Parent Phone Number"
                maxLength={10}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
                value={formData.parentPhone}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 10) setFormData({ ...formData, parentPhone: val });
                }}
              />
            </div>
            <textarea
              placeholder="Full Address"
              rows={2}
              className={`w-full rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm ${focusRing}`}
              value={formData.address}
              onChange={(e) => setFormData({...formData, address: e.target.value})}
            />
          </div>

          <div className="space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-slate-500">Preferred Shifts</h3>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {shifts.map((s) => (
                <button
                  key={s._id}
                  type="button"
                  onClick={() => handleShiftToggle(s._id)}
                  className={`flex flex-col items-start rounded-xl border p-3 text-left transition ${
                    formData.requestedShiftIds.includes(s._id)
                      ? "border-emerald-500 bg-emerald-50"
                      : "border-slate-200 bg-slate-50 hover:border-slate-300"
                  }`}
                >
                  <span className="text-sm font-bold text-slate-800">{s.name}</span>
                  <span className="text-xs text-slate-500">{s.startTime} - {s.endTime}</span>
                  <span className="mt-1 text-xs font-semibold text-emerald-600">₹{s.price} / month</span>
                </button>
              ))}
              {shifts.length === 0 && <p className="text-xs text-slate-400">Loading shifts...</p>}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl bg-emerald-600 py-4 text-sm font-bold text-white shadow-lg shadow-emerald-100 transition hover:bg-emerald-700 disabled:opacity-70 ${focusRing}`}
          >
            {loading ? "Submitting..." : "Submit Registration Request"}
          </button>

          <div className="text-center pt-2">
            <Link to="/login" className="text-xs text-emerald-600 font-semibold hover:underline">Already have an account? Login</Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Register;
