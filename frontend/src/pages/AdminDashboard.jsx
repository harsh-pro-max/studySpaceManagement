import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";
import { buildExpiryReminderMessage, buildWhatsappLink, fetchShareInfo } from "../utils/whatsappMessage";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("renewals");
  const [shareInfo, setShareInfo] = useState({ libraryName: "Study Space" });

  useEffect(() => {
    const loadData = async () => {
      const info = await fetchShareInfo();
      setShareInfo(info);
    };
    loadData();
  }, []);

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
          .filter((s) => s.status === "expired" || (s.status === "active" && s.membership?.daysLeft <= 7))
          .map((s) => ({
            _id: s.membership?._id || s._id,
            studentId: s._id,
            name: `${s.userId?.firstName || ""} ${s.userId?.lastName || ""}`.trim(),
            card: s.libraryCardNumber,
            seat: s.membership?.seatNumber,
            days: s.membership?.daysLeft,
            status: s.status,
            phone: s.userId?.phone,
            admissionDate: s.admissionDate,
            expiryDate: s.membership?.expiryDate,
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
      <div className="min-h-screen bg-[#FDFCF6]">
        <Navbar />
        <div className="flex items-center justify-center py-20 text-emerald-900 font-black uppercase tracking-widest text-xs italic animate-pulse">
          Loading dashboard data...
        </div>
      </div>
    );
  }

  const occupancyPercent = stats ? Math.round((stats.occupiedSeatsCount / (stats.totalSeats || 1)) * 100) : 0;

  return (
    <div className="min-h-screen bg-[#FDFCF6] text-slate-900 pb-16">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-black text-emerald-950 tracking-tighter italic uppercase leading-none">
              Control Center
            </h2>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-2 flex items-center gap-2">
              <span className="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
              Real-time Library Analytics & Management
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Link
              to="/admin/students"
              className="rounded-xl border border-emerald-100 bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-800 shadow-sm hover:bg-emerald-50 hover:shadow transition-all active:scale-95"
            >
              Directory
            </Link>
            <Link
              to="/admin/students/add"
              className="rounded-xl bg-emerald-800 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-100 hover:bg-emerald-900 hover:-translate-y-0.5 transition-all active:scale-95 flex items-center gap-2"
            >
              <span className="text-base">+</span> Add Student
            </Link>
          </div>
        </div>

        {/* 5 Stat Cards */}
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-5 mb-12">
          <StatCard title="Total students" value={stats?.totalStudents || 0} icon="🎓" color="bg-emerald-50 text-emerald-600" />
          <StatCard title="Active users" value={stats?.activeStudents || 0} icon="✅" color="bg-emerald-50 text-emerald-600" />
          <StatCard title="Revenue today" value={`₹${stats?.revenueToday || 0}`} icon="💰" color="bg-amber-50 text-amber-600" />
          <StatCard title="Total income" value={`₹${stats?.totalRevenue || 0}`} icon="📈" color="bg-emerald-50 text-emerald-600" />

          <div className="rounded-3xl bg-white p-6 shadow-sm border border-emerald-100/50 flex flex-col justify-between sm:col-span-2 lg:col-span-1 hover:shadow-md transition-shadow group">
            <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase tracking-widest">
              <span>Occupancy</span>
              <span className="p-2 rounded-xl bg-emerald-50 text-emerald-600 text-lg group-hover:scale-110 transition-transform">🪑</span>
            </div>
            <div className="mt-4">
              <p className="text-3xl font-black text-emerald-950 italic tracking-tight">
                {stats?.occupiedSeatsCount || 0} <span className="text-xs font-bold text-slate-300 uppercase italic">/ {stats?.totalSeats || 0}</span>
              </p>
              <div className="mt-4 w-full bg-emerald-50 rounded-full h-1.5 overflow-hidden">
                <div
                    className="bg-emerald-600 h-1.5 rounded-full transition-all duration-1000 ease-out shadow-[0_0_8px_rgba(5,150,105,0.4)]"
                    style={{ width: `${occupancyPercent}%` }}
                ></div>
              </div>
            </div>
          </div>
        </div>

        {/* Tabs for Renewals & Pending Requests */}
        <div className="rounded-3xl bg-white shadow-sm border border-emerald-100/50 overflow-hidden">
          <div className="flex border-b border-emerald-50 bg-emerald-50/20 px-8 pt-5 gap-8">
            <button
              onClick={() => setActiveTab("renewals")}
              className={`pb-4 text-[10px] font-black uppercase tracking-widest transition-all relative ${
                activeTab === "renewals" ? "text-emerald-800" : "text-slate-400 hover:text-emerald-600"
              }`}
            >
              Renewals Needed ({expiring.length})
              {activeTab === "renewals" && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-800 rounded-full"></span>}
            </button>
            <button
              onClick={() => setActiveTab("requests")}
              className={`pb-4 text-[10px] font-black uppercase tracking-widest transition-all relative ${
                activeTab === "requests" ? "text-emerald-800" : "text-slate-400 hover:text-emerald-600"
              }`}
            >
              Requests ({pendingRequests.length})
              {activeTab === "requests" && <span className="absolute bottom-0 left-0 w-full h-0.5 bg-emerald-800 rounded-full"></span>}
            </button>
          </div>

          <div className="p-8">
            {activeTab === "renewals" ? (
              <div>
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-6">Upcoming Expirations (Next 7 Days)</p>
                {expiring.length === 0 ? (
                  <div className="py-20 text-center">
                    <span className="text-4xl block mb-4">✨</span>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">All memberships are current</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {expiring.map((m) => (
                      <div key={m._id} className="p-5 rounded-2xl border border-emerald-50 bg-emerald-50/5 flex items-center justify-between group hover:bg-emerald-50/20 transition-all">
                        <div>
                          <p className="font-black text-emerald-950 uppercase tracking-tight italic">{m.name}</p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Seat #{m.seat} • Card: {m.card || "N/A"}</p>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className={`px-3 py-1.5 rounded-lg text-[9px] font-black uppercase tracking-widest ${m.days < 0 ? "bg-rose-50 text-rose-600" : "bg-amber-50 text-amber-700"}`}>
                            {m.days < 0 ? `${Math.abs(m.days)}d Overdue` : `${m.days}d Left`}
                          </span>
                          <Link
                            to={`/admin/students/${m.studentId}`}
                            className="rounded-xl bg-white border border-emerald-100 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-emerald-800 shadow-sm hover:bg-emerald-800 hover:text-white transition-all active:scale-95"
                          >
                            Renew
                          </Link>
                          <a
                            href={buildWhatsappLink(
                              m.phone,
                              buildExpiryReminderMessage({
                                libraryName: shareInfo.libraryName,
                                name: m.name,
                                admissionDate: m.admissionDate,
                                validTill: m.expiryDate,
                              })
                            )}
                            target="_blank"
                            rel="noreferrer"
                            className="rounded-xl bg-green-50 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-green-700 shadow-sm hover:bg-green-600 hover:text-white transition-all active:scale-95"
                            title="Send Alert via WhatsApp"
                          >
                            Send Alert 📲
                          </a>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div>
                <div className="flex items-center justify-between mb-6">
                  <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Student applications awaiting approval</p>
                  <Link to="/admin/pending-requests" className="text-[10px] font-black uppercase tracking-widest text-emerald-700 hover:underline">
                    View full list →
                  </Link>
                </div>
                {pendingRequests.length === 0 ? (
                  <div className="py-20 text-center">
                    <span className="text-4xl block mb-4">📥</span>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">No pending applications</p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {pendingRequests.map((req) => (
                      <div key={req._id} className="p-5 rounded-2xl border border-emerald-50 bg-emerald-50/5 flex items-center justify-between group hover:bg-emerald-50/20 transition-all">
                        <div>
                          <p className="font-black text-emerald-950 uppercase tracking-tight italic">
                            {req.userId?.firstName} {req.userId?.lastName}
                          </p>
                          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-1">Phone: {req.userId?.phone}</p>
                        </div>
                        <Link
                          to={`/admin/students/add?requestId=${req._id}`}
                          className="rounded-xl bg-emerald-800 px-4 py-2 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-100 hover:bg-emerald-900 transition-all active:scale-95 flex items-center gap-2"
                        >
                          ✓ Admit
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

const StatCard = ({ title, value, icon, color = "bg-emerald-50 text-emerald-600" }) => (
  <div className="rounded-3xl bg-white p-6 shadow-sm border border-emerald-100/50 hover:shadow-md transition-shadow group">
    <div className="flex items-center justify-between text-slate-400 text-[10px] font-bold uppercase tracking-widest">
      <span>{title}</span>
      <span className={`p-2 rounded-xl ${color} text-lg group-hover:scale-110 transition-transform`}>{icon}</span>
    </div>
    <div className="mt-4">
      <p className="text-3xl font-black text-emerald-950 italic tracking-tight">{value}</p>
    </div>
  </div>
);

export default AdminDashboard;
