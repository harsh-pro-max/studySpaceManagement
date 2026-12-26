import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../store/authSlice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const Login = () => {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { isLoading } = useSelector((state) => state.auth);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const result = await dispatch(loginUser({ phone, password }));
    if (loginUser.fulfilled.match(result)) {
      const role = result.payload.role;
      navigate(role === "admin" ? "/admin/dashboard" : "/student/dashboard");
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-xl border border-slate-100">
        <div className="bg-emerald-600 px-8 py-8 text-white text-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl mb-3 shadow-sm">
            📚
          </span>
          <h1 className="text-2xl font-black tracking-tight">StudySpace Portal</h1>
          <p className="text-xs text-emerald-100 mt-1 font-medium">
            Sign In with your registered phone and password
          </p>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-5">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Phone Number
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                📞
              </span>
              <input
                type="tel"
                value={phone}
                maxLength={10}
                onChange={(e) => {
                  const val = e.target.value.replace(/\D/g, "");
                  if (val.length <= 10) setPhone(val);
                }}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder-slate-400 transition hover:border-slate-300 focus:bg-white focus:border-emerald-600 ${focusRing}`}
                placeholder="10-digit mobile number"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Password
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 flex items-center pl-3.5 text-slate-400">
                🔒
              </span>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-10 text-sm font-medium text-slate-900 placeholder-slate-400 transition hover:border-slate-300 focus:bg-white focus:border-emerald-600 ${focusRing}`}
                placeholder="••••••••"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute inset-y-0 right-0 flex items-center pr-3.5 text-slate-400 hover:text-slate-600"
              >
                {showPassword ? "👁️" : "👁️‍🗨️"}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full rounded-xl bg-emerald-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-200 transition hover:bg-emerald-700 active:scale-[0.98] disabled:opacity-70 ${focusRing}`}
          >
            {isLoading ? "Signing in..." : "Sign In to Dashboard"}
          </button>

          <div className="text-center pt-3 border-t border-slate-100 flex flex-col gap-2">
            <Link
              to="/register"
              className={`text-xs font-semibold text-emerald-600 hover:text-emerald-800 transition ${focusRing}`}
            >
              Don't have an account? Request Admission / Register
            </Link>
            <Link
              to="/"
              className={`text-xs text-slate-500 hover:text-slate-700 transition ${focusRing}`}
            >
              ← Back to Public Homepage
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
};

export default Login;
