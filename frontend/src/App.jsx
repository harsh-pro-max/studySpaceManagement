import { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { Toaster } from "react-hot-toast";

import { checkAuth } from "./store/authSlice";
import ProtectedRoute from "./components/ProtectedRoute";
import axiosInstance from "./utils/axiosInstance";
import { useTheme } from "./context/ThemeContext";

import Home from "./pages/Home";
import HomeModern from "./pages/Home-Modern";
import Login from "./pages/Login";
import Register from "./pages/Register";
import AdminDashboard from "./pages/AdminDashboard";
import AddStudent from "./pages/AddStudent";
import StudentsList from "./pages/StudentsList";
import StudentDetail from "./pages/StudentDetail";
import ManageShifts from "./pages/ManageShifts";
import SeatsOverview from "./pages/SeatsOverview";
import Settings from "./pages/Settings";
import ManageHome from "./pages/ManageHome";
import StudentDashboard from "./pages/StudentDashboard";
import StudyCalendar from "./pages/StudyCalendar";
import PendingRequests from "./pages/PendingRequests";

function App() {
  const dispatch = useDispatch();
  const { layout } = useTheme();

  useEffect(() => {
    dispatch(checkAuth());

    // Ping backend every 4 minutes to keep Render free-tier & DB awake
    const pingInterval = setInterval(() => {
      axiosInstance.get("/ping").catch(() => {});
    }, 4 * 60 * 1000);

    return () => clearInterval(pingInterval);
  }, [dispatch]);

  // Render correct home based on theme layout selection
  const renderHome = () => {
    switch (layout) {
      case "modern":
        return <HomeModern />;
      default:
        return <Home />;
    }
  };

  return (
    <>
      <Toaster position="top-center" />
      <Routes>
        <Route path="/" element={renderHome()} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />

        <Route
          path="/admin/dashboard"
          element={
            <ProtectedRoute allowedRole="admin">
              <AdminDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students"
          element={
            <ProtectedRoute allowedRole="admin">
              <StudentsList />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students/:studentId"
          element={
            <ProtectedRoute allowedRole="admin">
              <StudentDetail />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/pending-requests"
          element={
            <ProtectedRoute allowedRole="admin">
              <PendingRequests />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/students/add"
          element={
            <ProtectedRoute allowedRole="admin">
              <AddStudent />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/manage-home"
          element={
            <ProtectedRoute allowedRole="admin">
              <ManageHome />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/shifts"
          element={
            <ProtectedRoute allowedRole="admin">
              <ManageShifts />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/seats"
          element={
            <ProtectedRoute allowedRole="admin">
              <SeatsOverview />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin/settings"
          element={
            <ProtectedRoute allowedRole="admin">
              <Settings />
            </ProtectedRoute>
          }
        />

        <Route
          path="/student/dashboard"
          element={
            <ProtectedRoute allowedRole="student">
              <StudentDashboard />
            </ProtectedRoute>
          }
        />
        <Route
          path="/student/calendar"
          element={
            <ProtectedRoute allowedRole="student">
              <StudyCalendar />
            </ProtectedRoute>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </>
  );
}

export default App;
