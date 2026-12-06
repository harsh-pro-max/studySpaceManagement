import { useState } from "react";
import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { loginUser } from "../store/authSlice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 focus-visible:ring-offset-2";

const Login = () => {
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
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
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-2xl border border-slate-100">
        <div className="bg-indigo-600 px-8 py-8 text-white text-center relative overflow-hidden">
          <div className="absolute -right-10 -top-10 h-32 w-32 rounded-full bg-white/10 blur-xl pointer-events-none" />
          <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-white/20 text-2xl mb-3 shadow-sm">
            📚
          </span>
          <h1 className="text-2xl font-black tracking-tight">StudySpace Portal</h1>
          <p className="text-xs text-indigo-100 mt-1 font-medium">
            Enter your registered phone and password to continue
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
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder-slate-400 transition hover:border-slate-300 focus:bg-white focus:border-indigo-600 ${focusRing}`}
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
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={`w-full rounded-xl border border-slate-200 bg-slate-50/50 py-3 pl-10 pr-4 text-sm font-medium text-slate-900 placeholder-slate-400 transition hover:border-slate-300 focus:bg-white focus:border-indigo-600 ${focusRing}`}
                placeholder="••••••••"
                required
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className={`w-full rounded-xl bg-indigo-600 py-3.5 text-sm font-bold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 active:scale-[0.98] disabled:opacity-70 ${focusRing}`}
          >
            {isLoading ? "Signing in..." : "Sign In to Dashboard"}
          </button>

          <div className="text-center pt-3 border-t border-slate-100">
            <Link
              to="/"
              className={`text-xs font-semibold text-indigo-600 hover:text-indigo-800 transition ${focusRing}`}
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
