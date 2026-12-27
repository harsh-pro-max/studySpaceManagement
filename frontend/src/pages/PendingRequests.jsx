import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const PendingRequests = () => {
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);

  const fetchPendingRequests = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/pending-requests");
      setRequests(data.data || []);
    } catch (err) {
      toast.error("Failed to load pending requests");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPendingRequests();
  }, []);

  const handleDeleteRequest = async (studentId) => {
    if (!window.confirm("Are you sure you want to reject and delete this request?")) return;
    try {
      await axiosInstance.delete(`/admin/students/${studentId}`);
      toast.success("Request rejected and removed");
      fetchPendingRequests();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete request");
    }
  };

  return (
    <div className="min-h-screen bg-[#FDFCF6] text-slate-900 pb-20">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-black text-emerald-950 tracking-tighter italic uppercase leading-none">
              Admission Requests
            </h2>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-2 flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-amber-500 animate-ping"></span>
              {requests.length} students waiting for membership approval
            </p>
          </div>
          <Link
            to="/admin/dashboard"
            className="rounded-xl border border-emerald-100 bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-800 shadow-sm hover:bg-emerald-50 transition-all active:scale-95"
          >
             Back to Console
          </Link>
        </div>

        {loading ? (
          <div className="py-40 text-center">
            <div className="flex flex-col items-center gap-3">
              <div className="w-8 h-8 border-2 border-emerald-800 border-t-transparent rounded-full animate-spin"></div>
              <p className="text-[10px] font-black text-emerald-900 uppercase tracking-widest italic animate-pulse">Retrieving pending queue...</p>
            </div>
          </div>
        ) : requests.length === 0 ? (
          <div className="rounded-[40px] bg-white border border-emerald-100/50 p-20 text-center shadow-sm">
            <span className="text-6xl block mb-6 animate-bounce">✨</span>
            <h3 className="text-2xl font-black text-emerald-950 italic uppercase tracking-tight">Inbox Cleared</h3>
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mt-2">All student registration requests have been processed</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
            {requests.map((req) => (
              <div key={req._id} className="group rounded-[32px] bg-white border border-emerald-100/50 p-8 shadow-sm hover:shadow-xl hover:border-emerald-200 transition-all duration-500 flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between mb-6">
                    <div>
                      <h3 className="font-black text-emerald-950 text-xl tracking-tight italic uppercase">
                        {req.userId?.firstName} {req.userId?.lastName}
                      </h3>
                      <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-0.5">{req.userId?.phone}</p>
                    </div>
                    <span className="rounded-xl bg-amber-50 px-3 py-1.5 text-[9px] font-black uppercase tracking-widest text-amber-700 border border-amber-100">
                      Pending
                    </span>
                  </div>

                  <div className="space-y-4 mb-8">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Education</p>
                        <p className="text-[11px] font-bold text-slate-700 uppercase italic truncate">{req.education || "Not specified"}</p>
                      </div>
                      <div>
                        <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Aadhar</p>
                        <p className="text-[11px] font-bold text-slate-700 font-mono">{req.aadharNumber || "---"}</p>
                      </div>
                    </div>

                    <div>
                      <p className="text-[8px] font-black text-slate-400 uppercase tracking-[0.2em] mb-1">Parent Contact</p>
                      <p className="text-[11px] font-bold text-slate-700 italic">{req.parentName || "-"} <span className="text-slate-400 not-italic ml-1">({req.parentPhone || "-"})</span></p>
                    </div>

                    <div className="p-4 rounded-2xl bg-emerald-50/30 border border-emerald-50">
                      <p className="text-[8px] font-black text-emerald-600 uppercase tracking-[0.2em] mb-2">Requested Shifts</p>
                      <div className="flex flex-wrap gap-2">
                        {req.requestedShifts?.map((s) => (
                          <span key={s._id} className="rounded-lg bg-white px-3 py-1 text-[9px] font-black uppercase tracking-widest text-emerald-800 shadow-sm border border-emerald-100">
                            {s.name}
                          </span>
                        ))}
                        {(!req.requestedShifts || req.requestedShifts.length === 0) && (
                          <span className="text-slate-400 italic text-[9px] font-bold">Standard Enrollment</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 pt-6 border-t border-emerald-50">
                  <Link
                    to={`/admin/students/add?requestId=${req._id}`}
                    className="flex-[2] rounded-2xl bg-emerald-800 py-3.5 text-center text-[10px] font-black uppercase tracking-widest text-white shadow-lg shadow-emerald-100 hover:bg-emerald-900 transition-all active:scale-95 flex items-center justify-center gap-2"
                  >
                    ✓ Admit
                  </Link>
                  <button
                    onClick={() => handleDeleteRequest(req._id)}
                    className="flex-1 rounded-2xl border border-rose-100 bg-rose-50 py-3.5 text-center text-[10px] font-black uppercase tracking-widest text-rose-600 hover:bg-rose-100 transition-all active:scale-95"
                  >
                    Reject
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PendingRequests;
