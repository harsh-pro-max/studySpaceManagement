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
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />
      <div className="mx-auto max-w-6xl px-6 py-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-black tracking-tight text-slate-900">Pending Admission Requests</h2>
            <p className="text-sm text-slate-500 mt-1">Review student signups and assign seats/shifts to approve them.</p>
          </div>
          <span className="rounded-full bg-amber-100 px-4 py-1.5 text-xs font-bold text-amber-800">
            {requests.length} Pending
          </span>
        </div>

        {loading ? (
          <div className="py-20 text-center text-slate-400">Loading pending requests...</div>
        ) : requests.length === 0 ? (
          <div className="rounded-3xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <span className="text-4xl">🎉</span>
            <h3 className="mt-3 font-bold text-slate-800">All caught up!</h3>
            <p className="text-sm text-slate-500 mt-1">There are no pending student admission requests right now.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {requests.map((req) => (
              <div key={req._id} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm flex flex-col justify-between space-y-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-bold text-slate-900 text-lg">
                        {req.userId?.firstName} {req.userId?.lastName}
                      </h3>
                      <p className="text-xs font-mono text-slate-500">{req.userId?.phone}</p>
                    </div>
                    <span className="rounded-full bg-amber-50 px-2.5 py-1 text-[10px] font-bold text-amber-700 border border-amber-200">
                      Pending
                    </span>
                  </div>

                  <div className="space-y-1.5 text-xs text-slate-600 bg-slate-50 rounded-xl p-3 border border-slate-100">
                    <p><strong className="text-slate-700">Education:</strong> {req.education || "Not specified"}</p>
                    <p><strong className="text-slate-700">Aadhar:</strong> {req.aadharNumber || "Not provided"}</p>
                    <p><strong className="text-slate-700">Parent:</strong> {req.parentName || "-"} ({req.parentPhone || "-"})</p>
                    <p><strong className="text-slate-700">Address:</strong> {req.address || "Not specified"}</p>
                    <div>
                      <strong className="text-slate-700 block mt-1">Requested Shifts:</strong>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {req.requestedShifts?.map((s) => (
                          <span key={s._id} className="rounded-md bg-indigo-50 px-2 py-0.5 text-[10px] font-semibold text-indigo-700">
                            {s.name} ({s.startTime} - {s.endTime})
                          </span>
                        ))}
                        {(!req.requestedShifts || req.requestedShifts.length === 0) && (
                          <span className="text-slate-400 italic text-[10px]">No specific shift requested</span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                  <Link
                    to={`/admin/students/add?requestId=${req._id}`}
                    className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-center text-xs font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                  >
                    ✅ Admit & Assign Seat
                  </Link>
                  <button
                    onClick={() => handleDeleteRequest(req._id)}
                    className="rounded-xl border border-rose-200 bg-rose-50 px-3 py-2.5 text-xs font-bold text-rose-700 hover:bg-rose-100 transition"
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
