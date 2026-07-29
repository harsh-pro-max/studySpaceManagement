import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

// Usage: <ProtectedRoute allowedRole="admin"><AdminDashboard /></ProtectedRoute>
const ProtectedRoute = ({ children, allowedRole }) => {
  const { user, isAuthenticated, isCheckingAuth } = useSelector((state) => state.auth);

  if (isCheckingAuth) {
    return <div className="flex h-screen items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (allowedRole && user?.role !== allowedRole) {
    return <Navigate to="/login" replace />;
  }

  return children;
};

export default ProtectedRoute;
