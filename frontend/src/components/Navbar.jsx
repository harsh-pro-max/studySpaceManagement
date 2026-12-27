import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { logoutUser } from "../store/authSlice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2";

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate("/");
  };

  const isActive = (path) => location.pathname === path;

  const linkClass = (path) =>
    `text-[10px] font-black uppercase tracking-widest transition-all px-4 py-2 rounded-xl flex items-center gap-2 ${
      isActive(path)
        ? "bg-emerald-800 text-white shadow-lg shadow-emerald-100"
        : "text-slate-500 hover:text-emerald-900 hover:bg-emerald-50"
    } ${focusRing}`;

  return (
    <nav className="sticky top-0 z-[100] border-b border-emerald-100/50 bg-white/95 backdrop-blur-md shadow-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6 py-4">

        {/* Brand / Logo */}
        <Link
          to={user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}
          className={`flex items-center gap-3 group ${focusRing}`}
        >
          <div className="w-10 h-10 bg-emerald-800 rounded-xl flex items-center justify-center shadow-lg group-hover:bg-emerald-900 group-hover:-rotate-6 transition-all duration-500">
            <span className="text-xl text-white">📖</span>
          </div>
          <div className="hidden sm:block">
            <h1 className="text-base font-black uppercase tracking-tighter text-emerald-900 leading-none">
              StudySpace
            </h1>
            <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mt-1">
              Management
            </p>
          </div>
        </Link>

        {/* Navigation Links */}
        <div className="flex items-center gap-1">
          <Link to="/" className={linkClass("/")}>
            <span className="sm:inline hidden">Portal</span> Home
          </Link>

          {user?.role === "admin" && (
            <>
              <Link to="/admin/dashboard" className={linkClass("/admin/dashboard")}>
                Dashboard
              </Link>
              <Link to="/admin/students" className={linkClass("/admin/students")}>
                Students
              </Link>
              <Link to="/admin/pending-requests" className={linkClass("/admin/pending-requests")}>
                Pending
              </Link>
              <Link to="/admin/seats" className={linkClass("/admin/seats")}>
                Seats
              </Link>
              <Link to="/admin/shifts" className={linkClass("/admin/shifts")}>
                Shifts
              </Link>
              <Link to="/admin/manage-home" className={linkClass("/admin/manage-home")}>
                Homepage
              </Link>
            </>
          )}

          {user?.role === "student" && (
            <>
              <Link to="/student/dashboard" className={linkClass("/student/dashboard")}>
                Dashboard
              </Link>
              <Link to="/student/calendar" className={linkClass("/student/calendar")}>
                Timer
              </Link>
            </>
          )}

          {/* User Profile / Logout */}
          <div className="ml-4 flex items-center gap-4 border-l border-emerald-100 pl-4">
            <div className="hidden md:flex flex-col items-end">
              <span className="text-[10px] font-black text-emerald-900 uppercase tracking-tight italic leading-none">
                {user?.firstName}
              </span>
              <span className="text-[8px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
                {user?.role} Access
              </span>
            </div>
            <button
              onClick={handleLogout}
              className={`group flex items-center gap-2 rounded-xl bg-slate-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-slate-600 hover:bg-rose-50 hover:text-rose-600 transition-all active:scale-95 ${focusRing}`}
            >
              Logout
              <span className="group-hover:translate-x-0.5 transition-transform duration-300">→</span>
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
