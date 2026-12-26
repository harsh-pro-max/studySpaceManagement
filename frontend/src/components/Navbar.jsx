import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link, useLocation } from "react-router-dom";
import { logoutUser } from "../store/authSlice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2";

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
    `text-sm font-medium transition-colors px-3 py-1.5 rounded-md ${
      isActive(path)
        ? "bg-indigo-50 text-indigo-700 font-semibold"
        : "text-slate-600 hover:text-slate-900 hover:bg-slate-50"
    } ${focusRing}`;

  return (
    <nav className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
        <Link
          to={user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}
          className={`flex items-center gap-2.5 group ${focusRing}`}
        >
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-600 text-lg shadow-sm group-hover:bg-indigo-700 transition-colors">
            📚
          </span>
          <div>
            <h1 className="text-base font-bold tracking-tight text-slate-900 leading-none">
              StudySpace
            </h1>
            <span className="text-[10px] font-semibold tracking-wider text-indigo-600 uppercase">
              Management
            </span>
          </div>
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <Link to="/" className={linkClass("/")}>
            Home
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
              <Link to="/admin/settings" className={linkClass("/admin/settings")}>
                Settings
              </Link>
            </>
          )}

          {user?.role === "student" && (
            <>
              <Link to="/student/dashboard" className={linkClass("/student/dashboard")}>
                Dashboard
              </Link>
              <Link to="/student/calendar" className={linkClass("/student/calendar")}>
                Study Timer
              </Link>
            </>
          )}

          <div className="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3">
            <span className="hidden text-xs text-slate-500 sm:inline-block">
              <span className="font-semibold text-slate-800">{user?.firstName}</span>
              <span className="ml-1 rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600 capitalize">
                {user?.role}
              </span>
            </span>
            <button
              onClick={handleLogout}
              className={`rounded-lg bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-red-50 hover:text-red-600 transition-colors ${focusRing}`}
            >
              Logout
            </button>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navbar;
