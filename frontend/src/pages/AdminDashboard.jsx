import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2";

const AdminDashboard = () => {
  const [stats, setStats] = useState(null);
  const [expiring, setExpiring] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filter, setFilter] = useState("all"); // all | expired | soon

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Students list API already returns membership.daysLeft (negative = expired),
        // so we reuse it to build the "Renewals needed" list.
        const [statsRes, studentsRes] = await Promise.all([
          axiosInstance.get("/admin/dashboard-stats"),
          axiosInstance.get("/admin/students", { params: { sortBy: "daysLeft", order: "asc" } }),
        ]);
        setStats(statsRes.data.data);

        const needRenewal = (studentsRes.data.data || [])
          .filter((s) => typeof s.membership?.daysLeft === "number" && s.membership.daysLeft <= 7)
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
        setError("Could not load dashboard data. Please refresh the page.");
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  // Most overdue first
  const rows = [...expiring].sort((a, b) => a.days - b.days);

  const expiredCount = rows.filter((m) => m.days <= 0).length;
  const soonCount = rows.length - expiredCount;

  const visibleRows = rows.filter((m) =>
    filter === "expired" ? m.days <= 0 : filter === "soon" ? m.days > 0 : true
  );

  const occupied = stats?.occupiedSeatsCount || 0;
  const totalSeats = stats?.totalSeats || 0;
  const occupiedPercent = totalSeats > 0 ? Math.min((occupied / totalSeats) * 100, 100) : 0;

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />

      <div className="mx-auto max-w-6xl px-6 py-8">
        {/* Page header */}
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-2xl font-bold tracking-tight text-slate-900">Dashboard</h2>
            <p className="mt-1 text-sm text-slate-500">Students, revenue, seats and renewals at a glance.</p>
          </div>
          <div className="flex gap-3">
            <Link
              to="/admin/students"
              className={`rounded-lg border border-indigo-200 bg-white px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 ${focusRing}`}
            >
              View all students
            </Link>
            <Link
              to="/admin/students/add"
              className={`rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusRing}`}
            >
              + Add student
            </Link>
          </div>
        </div>

        {error && (
          <div className="mb-6 rounded-xl border border-red-200 bg-red-50 px-5 py-3 text-sm text-red-700">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 md:grid-cols-5">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-28 animate-pulse rounded-2xl bg-slate-200 motion-reduce:animate-none" />
              ))}
            </div>
            <div className="h-64 animate-pulse rounded-2xl bg-slate-200 motion-reduce:animate-none" />
          </div>
        ) : (
          <>
            {/* Stat cards */}
            <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-5">
              <StatCard icon="🎓" label="Total students" value={stats?.totalStudents} tone="indigo" />
              <StatCard icon="✅" label="Active students" value={stats?.activeStudents} tone="emerald" />
              <StatCard icon="💰" label="Revenue today" value={`₹${stats?.revenueToday || 0}`} tone="amber" />
              <StatCard icon="📈" label="Total revenue" value={`₹${stats?.totalRevenue || 0}`} tone="sky" />
              <StatCard
                icon="💺"
                label="Occupied seats"
                value={`${occupied} / ${totalSeats}`}
                tone="violet"
                progress={occupiedPercent}
              />
            </div>

            {/* Renewals list: expired + expiring within 7 days */}
            <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-6 py-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl">⏰</span>
                  <div>
                    <h3 className="font-semibold text-slate-900">Renewals needed</h3>
                    <p className="text-xs text-slate-500">Expired memberships and those ending within 7 days</p>
                  </div>
                </div>

                <div className="flex gap-2" role="tablist" aria-label="Filter renewals">
                  <FilterTab active={filter === "all"} onClick={() => setFilter("all")} label="All" count={rows.length} />
                  <FilterTab
                    active={filter === "expired"}
                    onClick={() => setFilter("expired")}
                    label="Expired"
                    count={expiredCount}
                    tone="red"
                  />
                  <FilterTab
                    active={filter === "soon"}
                    onClick={() => setFilter("soon")}
                    label="Expiring soon"
                    count={soonCount}
                    tone="amber"
                  />
                </div>
              </div>

              {visibleRows.length === 0 ? (
                <div className="px-6 py-12 text-center">
                  <p className="text-3xl">🎉</p>
                  <p className="mt-2 font-medium text-slate-700">
                    {rows.length === 0 ? "All memberships are up to date." : "Nothing in this list."}
                  </p>
                  <p className="mt-1 text-sm text-slate-500">
                    {rows.length === 0
                      ? "No memberships are expired or ending within 7 days."
                      : "Try another filter above."}
                  </p>
                </div>
              ) : (
                <ul className="divide-y divide-slate-100">
                  {visibleRows.map((m) => {
                    const name = m.name || "Student";
                    const studentId = m.studentId;
                    return (
                      <li
                        key={m._id}
                        className="flex flex-wrap items-center gap-4 px-6 py-4 transition hover:bg-slate-50"
                      >
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-indigo-100 font-semibold uppercase text-indigo-700">
                          {name.charAt(0)}
                        </span>

                        <div className="min-w-0 flex-1">
                          {studentId ? (
                            <Link
                              to={`/admin/students/${studentId}`}
                              className="font-semibold capitalize text-slate-900 hover:text-indigo-700"
                            >
                              {name}
                            </Link>
                          ) : (
                            <span className="font-semibold capitalize text-slate-900">{name}</span>
                          )}
                          <p className="text-sm text-slate-500">
                            Seat #{m.seat ?? "-"} · {m.card}
                          </p>
                        </div>

                        <DaysBadge days={m.days} />
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          </>
        )}
      </div>
    </div>
  );
};

/* ---------- Small components ---------- */

const TONES = {
  indigo: "bg-indigo-100 text-indigo-700",
  emerald: "bg-emerald-100 text-emerald-700",
  amber: "bg-amber-100 text-amber-700",
  sky: "bg-sky-100 text-sky-700",
  violet: "bg-violet-100 text-violet-700",
};

const StatCard = ({ icon, label, value, tone = "indigo", progress }) => (
  <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
    <div className="flex items-center justify-between">
      <p className="text-sm text-slate-500">{label}</p>
      <span className={`flex h-9 w-9 items-center justify-center rounded-xl text-lg ${TONES[tone]}`}>{icon}</span>
    </div>
    <p className="mt-3 text-2xl font-bold tracking-tight text-slate-900">{value ?? "-"}</p>
    {progress !== undefined && (
      <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className="h-full rounded-full bg-violet-500" style={{ width: `${progress}%` }} />
      </div>
    )}
  </div>
);

const FilterTab = ({ active, onClick, label, count, tone }) => {
  const countColor =
    tone === "red" ? "bg-red-100 text-red-700" : tone === "amber" ? "bg-amber-100 text-amber-800" : "bg-slate-200 text-slate-700";
  return (
    <button
      role="tab"
      aria-selected={active}
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition ${focusRing} ${
        active ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-100"
      }`}
    >
      {label}
      <span
        className={`rounded-full px-2 py-0.5 text-xs font-semibold ${active ? "bg-white/20 text-white" : countColor}`}
      >
        {count}
      </span>
    </button>
  );
};

const DaysBadge = ({ days }) => {
  let text;
  let style;

  if (days < 0) {
    text = `Expired ${Math.abs(days)} day${Math.abs(days) === 1 ? "" : "s"} ago`;
    style = "bg-red-100 text-red-700";
  } else if (days === 0) {
    text = "Expired today";
    style = "bg-red-100 text-red-700";
  } else if (days <= 1) {
    text = "1 day left";
    style = "bg-orange-100 text-orange-700";
  } else if (days <= 3) {
    text = `${days} days left`;
    style = "bg-orange-100 text-orange-700";
  } else {
    text = `${days} days left`;
    style = "bg-amber-100 text-amber-800";
  }

  return <span className={`rounded-full px-3 py-1 text-sm font-semibold ${style}`}>{text}</span>;
};

export default AdminDashboard;