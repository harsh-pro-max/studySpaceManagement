import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";
import { buildExpiryReminderMessage, buildWhatsappLink, fetchShareInfo } from "../utils/whatsappMessage";

const StudentsList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("admissionDate");
  const [order, setOrder] = useState("desc");
  const [shareInfo, setShareInfo] = useState({ libraryName: "Study Space" });

  useEffect(() => {
    const loadData = async () => {
      const info = await fetchShareInfo();
      setShareInfo(info);
    };
    loadData();
  }, []);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get("/admin/students", {
        params: { search, status: statusFilter, sortBy, order },
      });
      setStudents(data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudents();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter, sortBy, order]);

  // Debounce search typing
  useEffect(() => {
    const t = setTimeout(fetchStudents, 400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [search]);

  const handleSort = (column) => {
    if (sortBy === column) {
      setOrder(order === "asc" ? "desc" : "asc");
    } else {
      setSortBy(column);
      setOrder("asc");
    }
  };

  const SortHeader = ({ column, label }) => (
    <th
      onClick={() => handleSort(column)}
      className="cursor-pointer select-none px-6 py-4 text-left text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-emerald-800 transition-colors"
    >
      <div className="flex items-center gap-1.5">
        {label}
        <span className="text-[8px] opacity-50">
           {sortBy === column ? (order === "asc" ? "▲" : "▼") : "⇅"}
        </span>
      </div>
    </th>
  );

  const daysLeftColor = (days) => {
    if (days === null || days === undefined) return "text-slate-300";
    if (days <= 1) return "text-rose-600 font-black";
    if (days <= 3) return "text-amber-600 font-black";
    if (days <= 7) return "text-amber-500 font-bold";
    return "text-emerald-600 font-bold";
  };

  const handleStatusChange = async (studentId, newStatus) => {
    try {
      await axiosInstance.patch(`/admin/students/${studentId}/status`, { status: newStatus });
      toast.success(`Status updated to ${newStatus}`);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update status");
    }
  };

  const handleDelete = async (student) => {
    const name = `${student.userId?.firstName || ""} ${student.userId?.lastName || ""}`.trim();
    if (!window.confirm(`Delete ${name}? This removes their account, membership, and payment history permanently.`)) return;
    try {
      await axiosInstance.delete(`/admin/students/${student._id}`);
      toast.success(`${name} deleted`);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF6] pb-20">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-black text-emerald-950 tracking-tighter italic uppercase leading-none">
              Student Directory
            </h2>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-2 flex items-center gap-2">
               Database of all library members ({students.length})
            </p>
          </div>
          <Link
            to="/admin/students/add"
            className="rounded-xl bg-emerald-800 px-6 py-3.5 text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-100 hover:bg-emerald-900 hover:-translate-y-0.5 transition-all active:scale-95 flex items-center gap-2"
          >
            <span className="text-base">+</span> New Admission
          </Link>
        </div>

        {/* Filters Panel */}
        <div className="mb-8 p-6 rounded-3xl bg-white border border-emerald-100/50 shadow-sm flex flex-wrap gap-4 items-center">
          <div className="flex-1 min-w-[300px] relative">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">🔍</span>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="SEARCH BY NAME, PHONE, OR CARD..."
              className="w-full rounded-2xl bg-emerald-50/30 border border-emerald-100/50 pl-11 pr-4 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 placeholder:text-slate-300 transition-all"
            />
          </div>
          <div className="flex gap-4">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="rounded-2xl bg-emerald-50/30 border border-emerald-100/50 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer"
            >
              <option value="">ALL STATUS</option>
              <option value="active">ACTIVE ONLY</option>
              <option value="expired">EXPIRED ONLY</option>
              <option value="blocked">BLOCKED ONLY</option>
            </select>

            <button
              onClick={() => {setSearch(""); setStatusFilter("");}}
              className="px-4 py-3 text-[10px] font-black uppercase tracking-widest text-slate-400 hover:text-rose-500 transition-colors"
            >
              RESET
            </button>
          </div>
        </div>

        {/* Results Table */}
        <div className="overflow-hidden rounded-3xl bg-white shadow-sm border border-emerald-100/50">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-emerald-50/20 border-b border-emerald-50">
                <tr>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Student Name</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Card No</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Contact</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Seat</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Shift(s)</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Days Left</th>
                  <th className="px-6 py-4 text-left text-sm font-bold text-slate-800">Account</th>
                  <th className="px-6 py-4 text-right text-sm font-bold text-slate-800">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-50/50">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-20 text-center">
                      <div className="flex flex-col items-center gap-3">
                        <div className="w-6 h-6 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-[10px] font-black text-emerald-800 uppercase tracking-widest italic animate-pulse">Syncing directory...</p>
                      </div>
                    </td>
                  </tr>
                ) : students.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-20 text-center">
                       <span className="text-3xl block mb-4">📭</span>
                       <p className="text-[10px] font-black text-slate-300 uppercase tracking-widest italic">No member records found</p>
                    </td>
                  </tr>
                ) : (
                  students.map((s) => (
                    <tr key={s._id} className="hover:bg-slate-50 transition-colors group">
                      <td className="px-6 py-5">
                        <Link to={`/admin/students/${s._id}`} className="block">
                          <p className="font-bold text-slate-800 text-sm">
                            {s.userId?.firstName} {s.userId?.lastName}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">Joined: {new Date(s.admissionDate).toLocaleDateString()}</p>
                        </Link>
                      </td>
                      <td className="px-6 py-5 text-sm font-medium text-slate-700 font-mono">{s.libraryCardNumber}</td>
                      <td className="px-6 py-5 text-sm font-medium text-slate-700">{s.userId?.phone}</td>
                      <td className="px-6 py-5">
                         <span className="px-3 py-1 rounded-md bg-slate-100 text-slate-800 text-sm font-bold">#{s.membership?.seatNumber ?? "-"}</span>
                      </td>
                      <td className="px-6 py-5">
                        <div className="flex flex-wrap gap-1">
                          {s.membership?.shifts?.map(shift => (
                            <span key={shift} className="px-2 py-1 rounded-md bg-slate-100 text-slate-700 text-xs font-medium">{shift}</span>
                          )) || "-"}
                        </div>
                      </td>
                      <td className={`px-6 py-5 text-sm font-semibold text-slate-800 ${daysLeftColor(s.membership?.daysLeft)}`}>
                        <div className="flex items-center gap-3">
                          <span>
                            {s.membership?.daysLeft !== null && s.membership?.daysLeft !== undefined
                              ? `${s.membership.daysLeft}D`
                              : "-"}
                          </span>
                          {(s.status === "expired" || (s.membership?.daysLeft !== null && s.membership?.daysLeft <= 7)) && (
                            <a
                              href={buildWhatsappLink(
                                s.userId?.phone,
                                buildExpiryReminderMessage({
                                  libraryName: shareInfo.libraryName,
                                  name: `${s.userId?.firstName || ""} ${s.userId?.lastName || ""}`.trim(),
                                  admissionDate: s.admissionDate,
                                  validTill: s.membership?.expiryDate,
                                })
                              )}
                              target="_blank"
                              rel="noreferrer"
                              className="px-3 py-1 text-xs font-bold text-white bg-emerald-600 rounded-md hover:bg-emerald-700 transition-all shadow-sm"
                              title="Send Expiry Reminder via WhatsApp"
                            >
                              Send Alert
                            </a>
                          )}
                        </div>
                      </td>
                      <td className="px-6 py-5">
                        <select
                          value={s.status}
                          onChange={(e) => handleStatusChange(s._id, e.target.value)}
                          className={`appearance-none rounded-xl px-3 py-1.5 text-[9px] font-black uppercase tracking-widest border-none focus:ring-0 cursor-pointer transition-all ${
                            s.status === "active"
                              ? "bg-emerald-100 text-emerald-700 hover:bg-emerald-200"
                              : s.status === "expired"
                              ? "bg-rose-100 text-rose-700 hover:bg-rose-200"
                              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                          }`}
                        >
                          <option value="active">Active</option>
                          <option value="expired">Expired</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </td>
                      <td className="px-6 py-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          <Link
                            to={`/admin/students/${s._id}`}
                            className="p-2 rounded-lg bg-white border border-emerald-100 text-emerald-800 hover:bg-emerald-800 hover:text-white transition-all shadow-sm active:scale-95"
                            title="Renew / View Details"
                          >
                            <span className="text-[10px] font-black uppercase tracking-widest px-2">Manage</span>
                          </Link>
                          <button
                            onClick={() => handleDelete(s)}
                            className="p-2 rounded-lg bg-white border border-rose-100 text-rose-600 hover:bg-rose-600 hover:text-white transition-all shadow-sm active:scale-95"
                            title="Delete Student"
                          >
                            <span className="text-[10px] font-black uppercase tracking-widest px-2">Del</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};

export default StudentsList;