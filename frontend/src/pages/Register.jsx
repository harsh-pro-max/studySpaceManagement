import { useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import toast from "react-hot-toast";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const Register = () => {
  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    phone: "",
    password: "",
  });
  const [loading, setLoading] = useState(false);
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await axiosInstance.post("/auth/register", formData);
      toast.success("Registration request submitted! Please visit the office to activate.");
      navigate("/login");
    } catch (err) {
      toast.error(err.response?.data?.message || "Registration failed");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-100">
        <div className="bg-emerald-600 px-8 py-8 text-white text-center">
          <h1 className="text-2xl font-black tracking-tight">Join StudySpace</h1>
          <p className="text-xs text-emerald-100 mt-2">Request your seat at City Library Bhabua</p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-4">
          <div className="grid grid-cols-2 gap-4">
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
          </div>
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
          <button
            type="submit"
            disabled={loading}
            className={`w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white transition hover:bg-emerald-700 disabled:opacity-70 ${focusRing}`}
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
