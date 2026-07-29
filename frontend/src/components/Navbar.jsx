import { useDispatch, useSelector } from "react-redux";
import { useNavigate, Link } from "react-router-dom";
import { logoutUser } from "../store/authSlice";

const Navbar = () => {
  const { user } = useSelector((state) => state.auth);
  const dispatch = useDispatch();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await dispatch(logoutUser());
    navigate("/");
  };

  return (
    <nav className="flex items-center justify-between bg-white px-6 py-4 shadow-sm">
      <Link to={user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard"}>
        <h1 className="text-lg font-semibold text-primary">📚 Library Manager</h1>
      </Link>
      <div className="flex items-center gap-4">
        <Link to="/" className="text-sm text-gray-600 hover:text-primary">
          Home
        </Link>
        {user?.role === "admin" && (
          <>
            <Link to="/admin/manage-home" className="text-sm text-gray-600 hover:text-primary">
              Manage Homepage
            </Link>
            <Link to="/admin/shifts" className="text-sm text-gray-600 hover:text-primary">
              Manage Shifts
            </Link>
            <Link to="/admin/seats" className="text-sm text-gray-600 hover:text-primary">
              Seats
            </Link>
            <Link to="/admin/settings" className="text-sm text-gray-600 hover:text-primary">
              Settings
            </Link>
          </>
        )}
        {user?.role === "student" && (
          <Link to="/student/calendar" className="text-sm text-gray-600 hover:text-primary">
            Calendar
          </Link>
        )}
        <span className="text-sm text-gray-600">
          {user?.firstName} ({user?.role})
        </span>
        <button
          onClick={handleLogout}
          className="rounded-md bg-red-50 px-3 py-1.5 text-sm text-red-600 hover:bg-red-100"
        >
          Logout
        </button>
      </div>
    </nav>
  );
};

export default Navbar;
