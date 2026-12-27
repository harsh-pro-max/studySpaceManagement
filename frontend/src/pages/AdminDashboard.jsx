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
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="flex items-center justify-center py-20 text-gray-500 font-medium">Loading dashboard...</div>
      </div>
    );
  }

  const occupancyPercent = stats ? Math.round((stats.occupiedSeatsCount / (stats.totalSeats || 1)) * 100) : 0;

  return (
    <div className="min-h-screen bg-gray-50 text-slate-800 pb-16">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-8">

        {/* Header */}
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Admin Dashboard</h2>
            <p className="text-sm text-slate-500 mt-1">Students, revenue, seats and renewals at a glance.</p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/admin/students"
              className="rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 shadow-sm hover:bg-gray-50 transition"
            >
              View all students
            </Link>
            <Link
              to="/admin/students/add"
              className="rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 transition"
            >
              + Add student
            </Link>
          </div>
        </div>

        {/* 5 Stat Cards */}
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-5 mb-8">
          <StatCard title="Total students" value={stats?.totalStudents || 0} icon="🎓" />
          <StatCard title="Active students" value={stats?.activeStudents || 0} icon="✅" />
          <StatCard title="Revenue today" value={`₹${stats?.revenueToday || 0}`} icon="💰" />
          <StatCard title="Total revenue" value={`₹${stats?.totalRevenue || 0}`} icon="📈" />

          <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-200/80 flex flex-col justify-between sm:col-span-2 lg:col-span-1">
            <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider">
              <span>Occupied seats</span>
              <span className="p-2 rounded-xl bg-indigo-50 text-indigo-600 text-base">🪑</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-slate-900">
                {stats?.occupiedSeatsCount || 0} <span className="text-sm font-semibold text-gray-400">/ {stats?.totalSeats || 0}</span>
              </p>
              <div className="mt-3 w-full bg-gray-100 rounded-full h-2 overflow-hidden">
                <div className="bg-indigo-600 h-2 rounded-full transition-all duration-500" style={{ width: `${occupancyPercent}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs for Renewals & Pending Requests */}
        <div className="rounded-2xl bg-white shadow-sm border border-gray-200/80 overflow-hidden">
          <div className="flex border-b border-gray-100 bg-gray-50/50 px-6 pt-4 gap-6">
            <button
              onClick={() => setActiveTab("renewals")}
              className={`pb-3 text-sm font-semibold transition relative ${
                activeTab === "renewals" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Renewals needed ({expiring.length})
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`pb-3 text-sm font-semibold transition relative ${
                activeTab === "requests" ? "text-indigo-600 border-b-2 border-indigo-600" : "text-gray-500 hover:text-gray-800"
              }`}
            >
              Pending requests ({pendingRequests.length})
            </button>
          </div>

          <div className="p-6">
            {activeTab === "renewals" ? (
              <div>
                <p className="text-xs text-gray-400 mb-4">Expired memberships and those ending within 7 days</p>
                {expiring.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">No renewals needed right now.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {expiring.map((m) => (
                      <div key={m._id} className="py-3.5 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">{m.name}</p>
                          <p className="text-xs text-gray-500">Seat #{m.seat} • Card: {m.card || "N/A"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1 rounded-full text-xs font-medium ${m.days < 0 ? "bg-red-100 text-red-700" : "bg-amber-100 text-amber-800"}`}>
                            {m.days < 0 ? `${Math.abs(m.days)} days overdue` : `${m.days} days left`}
                          </span>
                          <Link
                            to={`/admin/students/${m.studentId}`}
                            className="rounded-lg bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-600 hover:bg-indigo-100 transition"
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
                  <Link to="/admin/pending-requests" className="text-xs font-semibold text-indigo-600 hover:underline">
                    View full list →
                  </Link>
                </div>
                {pendingRequests.length === 0 ? (
                  <p className="text-sm text-gray-500 py-8 text-center">No pending registration requests.</p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {pendingRequests.map((req) => (
                      <div key={req._id} className="py-3.5 flex items-center justify-between">
                        <div>
                          <p className="font-semibold text-slate-900">
                            {req.userId?.firstName} {req.userId?.lastName}
                          </p>
                          <p className="text-xs text-gray-500">Phone: {req.userId?.phone}</p>
                        </div>
                        <Link
                          to={`/admin/students/add?requestId=${req._id}`}
                          className="rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition"
                        >
                          ✓ Admit Student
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

const StatCard = ({ title, value, icon }) => (
  <div className="rounded-2xl bg-white p-5 shadow-sm border border-gray-200/85 flex flex-col justify-between">
    <div className="flex items-center justify-between text-gray-500 text-xs font-semibold uppercase tracking-wider">
      <span>{title}</span>
      <span className="p-2 rounded-xl bg-gray-50 text-lg">{icon}</span>
    </div>
    <div className="mt-4">
      <p className="text-3xl font-bold text-slate-900">{value}</p>
    </div>
  </div>
);

export default AdminDashboard;
