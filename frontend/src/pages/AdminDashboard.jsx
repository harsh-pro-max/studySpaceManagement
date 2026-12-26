import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("renewals");

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const [statsRes, studentsRes, requestsRes] = await Promise.all([
          axiosInstance.get("/admin/dashboard-stats"),
          axiosInstance.get("/admin/students", { params: { sortBy: "daysLeft", order: "asc" } }),
          axiosInstance.get("/admin/pending-requests")
        ]);
        setStats(statsRes.data.data);
        setPendingRequests(requestsRes.data.data || []);

        const needRenewal = (studentsRes.data.data || [])
          .filter((s) => s.status === "active" && s.membership?.daysLeft <= 7)
          .map((s) => ({
            _id: s.membership._id || s._id,
            studentId: s._id,
            name: `${s.userId?.firstName || ""} ${s.userId?.lastName || ""}`.trim(),
            card: s.libraryCardNumber,
            seat: s.membership.seatNumber,
            days: s.membership.daysLeft,
          }));
        setExpiring(needRenewal);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="flex items-center justify-center py-20 text-gray-500">Loading dashboard...</div>
      </div>
    );
  }

  const occupancyPercent = stats ? Math.round((stats.occupiedSeatsCount / (stats.totalSeats || 1)) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 pb-12">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-8">
        {/* Header & Action Buttons */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-black text-gray-900 tracking-tight">Dashboard</h2>
            <p className="text-sm text-gray-500 mt-0.5">Students, revenue, seats and renewals at a glance.</p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/admin/students"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm hover:bg-gray-50 transition"
            >
              View all students
            </Link>
            <Link
              to="/admin/students/add"
              className="rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-blue-700 transition"
            >
              + Add student
            </Link>
          </div>
        </div>

        {/* 5 Rich Stat Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 mb-8">
          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider">
              <span>Total students</span>
              <span className="p-2 rounded-xl bg-blue-50 text-primary text-base">🎓</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-gray-900">{stats?.totalStudents || 0}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider">
              <span>Active students</span>
              <span className="p-2 rounded-xl bg-green-50 text-green-600 text-base">✅</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-gray-900">{stats?.activeStudents || 0}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider">
              <span>Revenue today</span>
              <span className="p-2 rounded-xl bg-amber-50 text-amber-600 text-base">💰</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-gray-900">₹{stats?.revenueToday || 0}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 flex flex-col justify-between">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider">
              <span>Total revenue</span>
              <span className="p-2 rounded-xl bg-purple-50 text-purple-600 text-base">📈</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-gray-900">₹{stats?.totalRevenue || 0}</p>
            </div>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-100 flex flex-col justify-between sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-gray-500 text-xs font-bold uppercase tracking-wider">
              <span>Occupied seats</span>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 text-base">🪑</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-gray-900">
                {stats?.occupiedSeatsCount || 0} <span className="text-sm font-semibold text-gray-400">/ {stats?.totalSeats || 0}</span>
              </p>
              <div className="mt-3 w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div className="bg-primary h-2 rounded-full transition-all duration-500" style={{ width: `${occupancyPercent}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs for Renewals & Pending Requests */}
        <div className="rounded-2xl bg-white shadow-sm border border-gray-100 overflow-hidden">
          <div className="flex border-b border-gray-100 bg-gray-50/50 px-6 pt-4 gap-6">
            <button
              onClick={() => setActiveTab("renewals")}
              className={`pb-3 text-sm font-bold transition relative ${
                activeTab === "renewals" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Renewals needed ({expiring.length})
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`pb-3 text-sm font-bold transition relative ${
                activeTab === "requests" ? "text-primary border-b-2 border-primary" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Pending requests ({pendingRequests.length})
            </button>
          </div>

          <div className="p-6">
            {activeTab === "renewals" ? (
              <div>
                <p className="test-xs text-gray-400 mb-4">Expired memberships and those ending within 7 days</p>
                {expiring.length === 0 ? (
                  <p className="text-sm text-gray-500 py-6 text-center">No renewals needed right now.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {expiring.map((m) => (
                      <div key={m._id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">{m.name}</p>
                          <p className="text-xs text-gray-500">Seat #{m.seat} • Card: {m.card || "N/A"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-semibold ${m.days < 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                            {m.days < 0 ? `${Math.abs(m.days)} days overdue` : `${m.days} days left`}
                          </span>
                          <Link
                            to={`/admin/students/${m.studentId}`}
                            className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary hover:bg-primary/20 transition"
                          >
                            Renew
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-4">
                  <p className="text-xs text-gray-400">Student admission requests awaiting approval</p>
                  <Link
                    to="/admin/pending-requests"
                    className="text-xs font-bold text-primary hover:underline"
                  >
                    View All Pending Requests →
                  </Link>
                </div>
                {pendingRequests.length === 0 ? (
                  <p className="text-sm text-gray-500 py-6 text-center">No pending registration requests.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {pendingRequests.map((req) => (
                      <div key={req._id} className="py-3 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-gray-900">
                            {req.userId?.firstName} {req.userId?.lastName}
                          </p>
                          <p className="text-xs text-gray-500">Phone: {req.userId?.phone}</p>
                        </div>
                        <Link
                          to={`/admin/students/add?requestId=${req._id}`}
                          className="rounded-xl bg-green-600 px-4 py-2 text-xs font-bold text-white hover:bg-green-700 transition"
                        >
                          ✅ Admit Student
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AdminDashboard;
