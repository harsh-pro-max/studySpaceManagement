import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [statsRes, expiringRes] = await Promise.all([
          axiosInstance.get("/admin/dashboard-stats"),
          axiosInstance.get("/admin/memberships/expiring"),
        ]);
        setStats(statsRes.data.data);
        setExpiring(expiringRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const daysLeft = (expiryDate) =>
    Math.ceil((new Date(expiryDate) - new Date()) / (1000 * 60 * 60 * 24));

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-6xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <h2 className="text-xl font-semibold">Dashboard</h2>
          <div className="flex gap-3">
            <Link
              to="/admin/students"
              className="rounded-md border border-primary px-4 py-2 text-sm font-medium text-primary hover:bg-blue-50"
            >
              View All Students
            </Link>
            <Link
              to="/admin/students/add"
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
            >
              + Add Student
            </Link>
          </div>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : (
          <>
            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-5">
              <StatCard label="Total Students" value={stats?.totalStudents} />
              <StatCard label="Active Students" value={stats?.activeStudents} />
              <StatCard label="Revenue Today" value={`₹${stats?.revenueToday || 0}`} />
              <StatCard label="Total Revenue" value={`₹${stats?.totalRevenue || 0}`} />
              <StatCard
                label="Occupied Seats"
                value={`${stats?.occupiedSeatsCount || 0} / ${stats?.totalSeats || 0}`}
              />
            </div>
            
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="mb-4 font-semibold">⚠️ Expiring Soon (within 7 days)</h3>
              {expiring.length === 0 ? (
                <p className="text-sm text-gray-500">No memberships expiring soon.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {expiring.map((m) => {
                    const days = daysLeft(m.expiryDate);
                    const color =
                      days <= 1 ? "text-red-600" : days <= 3 ? "text-orange-500" : "text-yellow-600";
                    return (
                      <li key={m._id} className="flex items-center justify-between py-3">
                        <span>
                          {m.studentId?.userId?.firstName} — Seat #{m.seatNumber} —{" "}
                          {m.studentId?.libraryCardNumber}
                        </span>
                        <span className={`text-sm font-medium ${color}`}>{days} day(s) left</span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
};

const StatCard = ({ label, value }) => (
  <div className="rounded-xl bg-white p-5 shadow-sm">
    <p className="text-sm text-gray-500">{label}</p>
    <p className="mt-1 text-2xl font-bold text-gray-800">{value ?? "-"}</p>
  </div>
);

export default AdminDashboard;
