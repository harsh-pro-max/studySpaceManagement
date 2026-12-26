import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";
import Invoice from "../components/Invoice";

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2";

const StudentDashboard = () => {
  const [digitalId, setDigitalId] = useState(null);
  const [membership, setMembership] = useState(null);
  const [wifi, setWifi] = useState(null);
  const [paymentHistory, setPaymentHistory] = useState([]);
  const [selectedInvoice, setSelectedInvoice] = useState(null);
  const [studentProfileData, setStudentProfileData] = useState(null);
  const [loading, setLoading] = useState(true);
  const { user } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchData = async () => {
      if (user?.role === "student" && user?.studentProfile?.status === "pending") {
        setLoading(false);
        return;
      }

      try {
        const [idRes, statusRes, profileRes, historyRes] = await Promise.all([
          axiosInstance.get("/student/digital-id").catch(() => ({ data: { data: null } })),
          axiosInstance.get("/student/membership-status").catch(() => ({ data: { data: null } })),
          axiosInstance.get("/student/profile").catch(() => ({ data: { data: null } })),
          axiosInstance.get("/student/payment-history").catch(() => ({ data: { data: [] } })),
        ]);
        setDigitalId(idRes.data.data);
        setMembership(statusRes.data.data);
        setStudentProfileData(profileRes.data.data);
        setPaymentHistory(historyRes.data.data || []);

        try {
          const wifiRes = await axiosInstance.get("/student/wifi-info");
          setWifi(wifiRes.data.data);
        } catch {
          setWifi(null);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [user]);

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-50">
        <Navbar />
        <div className="mx-auto max-w-2xl p-6 space-y-4">
          <div className="h-16 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-24 animate-pulse rounded-xl bg-slate-200" />
          <div className="h-48 animate-pulse rounded-xl bg-slate-200" />
        </div>
      </div>
    );
  }

  const daysLeft = membership?.daysLeft;
  const isExpiringSoon = daysLeft !== undefined && daysLeft <= 3 && daysLeft > 0;
  const isExpired = daysLeft !== undefined && daysLeft <= 0;
  const isPending = user?.role === "student" && user?.studentProfile?.status === "pending";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <Navbar />
      <div className="mx-auto max-w-2xl px-6 py-8 space-y-6">
        {isPending ? (
          <div className="rounded-3xl bg-white p-8 shadow-xl border border-amber-100 text-center space-y-6">
            <div className="inline-flex h-20 w-20 items-center justify-center rounded-full bg-amber-100 text-4xl shadow-inner">
              ⏳
            </div>
            <div className="space-y-2">
              <span className="inline-block rounded-full bg-amber-100 px-4 py-1 text-xs font-bold uppercase tracking-wider text-amber-800">
                Status: Pending Approval
              </span>
              <h2 className="text-2xl font-black text-slate-900 tracking-tight">
                Welcome, {user?.firstName}!
              </h2>
              <p className="text-sm text-slate-600 max-w-md mx-auto">
                Your admission request has been submitted successfully. Please visit the library office to complete verification and seat assignment.
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-5 text-left border border-slate-200/60 space-y-3">
              <h4 className="text-xs font-black uppercase tracking-wider text-slate-400">Account Details</h4>
              <div className="grid grid-cols-2 gap-2 text-sm">
                <div>
                  <span className="text-slate-500 text-xs block">Phone Number</span>
                  <strong className="text-slate-800">{user?.phone}</strong>
                </div>
                <div>
                  <span className="text-slate-500 text-xs block">Role</span>
                  <strong className="text-slate-800 capitalize">{user?.role}</strong>
                </div>
              </div>
            </div>

            <p className="text-xs text-slate-400">
              Once the admin approves your request, you will receive full access to your digital ID card, study timer, and Wi-Fi credentials.
            </p>
          </div>
        ) : (
          <>
            {/* Banner Alert for Expiring/Expired Membership */}
            {membership && (isExpiringSoon || isExpired) && (
              <div
                className={`flex items-center gap-3 rounded-2xl p-4 text-sm font-medium shadow-sm ${
                  isExpired
                    ? "bg-rose-50 border border-rose-200 text-rose-800"
                    : "bg-amber-50 border border-amber-200 text-amber-800"
                }`}
              >
                <span className="text-xl">{isExpired ? "⚠️" : "⏰"}</span>
                <div>
                  <p className="font-semibold">
                    {isExpired ? "Membership Expired" : "Membership Expiring Soon"}
                  </p>
                  <p className="text-xs opacity-90 mt-0.5">
                    {isExpired
                      ? `Expired ${Math.abs(daysLeft)} day(s) ago. Please renew at the admin counter.`
                      : `Expires in ${daysLeft} day(s). Renew early to avoid interruption.`}
                  </p>
                </div>
              </div>
            )}

            {/* Quick Link to Study Tracker & Timer */}
            <Link
              to="/student/calendar"
              className={`group flex items-center justify-between rounded-2xl border border-indigo-100 bg-gradient-to-r from-indigo-50/50 to-white p-5 shadow-sm transition hover:shadow-md hover:border-indigo-200 ${focusRing}`}
            >
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 items-center justify-center rounded-xl bg-indigo-600 text-2xl text-white shadow-sm group-hover:scale-105 transition-transform">
                  ⏱️
                </span>
                <div>
                  <h3 className="font-bold text-slate-900 group-hover:text-indigo-600 transition-colors">
                    Study Timer & Activity Tracker
                  </h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Track study sessions, maintain consistency streak, and manage daily to-dos
                  </p>
                </div>
              </div>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-indigo-50 text-indigo-600 font-bold group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                →
              </span>
            </Link>

            {/* Digital ID Card */}
            {digitalId && (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-indigo-900 via-indigo-800 to-indigo-950 p-6 text-white shadow-xl">
                <div className="absolute top-0 right-0 -mr-12 -mt-12 h-40 w-40 rounded-full bg-indigo-500/10 blur-2xl pointer-events-none" />
                <div className="absolute bottom-0 left-0 -ml-12 -mb-12 h-40 w-40 rounded-full bg-amber-500/10 blur-2xl pointer-events-none" />

                <div className="flex justify-between items-start border-b border-indigo-700/50 pb-4 mb-4">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-300">
                      Digital Student Pass
                    </p>
                    <h2 className="text-2xl font-black tracking-tight mt-0.5 text-white">
                      {digitalId.name}
                    </h2>
                  </div>
                  <span className="rounded-full bg-indigo-500/30 border border-indigo-400/30 px-3 py-1 text-xs font-semibold text-indigo-100">
                    {digitalId.status}
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-4 text-xs mb-4">
                  <div className="bg-indigo-950/40 rounded-xl p-3 border border-indigo-700/30">
                    <p className="text-indigo-300 text-[10px] uppercase font-semibold">Library Card</p>
                    <p className="font-mono text-sm font-bold text-amber-300 mt-0.5">
                      {digitalId.libraryCardNumber}
                    </p>
                  </div>

                  <div className="bg-indigo-950/40 rounded-xl p-3 border border-indigo-700/30">
                    <p className="text-indigo-300 text-[10px] uppercase font-semibold">Assigned Seat</p>
                    <p className="font-mono text-sm font-bold text-emerald-300 mt-0.5">
                      Seat #{digitalId.seatNumber}
                    </p>
                  </div>
                </div>

                <div className="space-y-2 text-xs bg-indigo-950/40 rounded-xl p-3 border border-indigo-700/30">
                  <div>
                    <p className="text-indigo-300 text-[10px] uppercase font-semibold">Allocated Shift(s)</p>
                    <p className="font-medium text-slate-100 mt-0.5">
                      {digitalId.shifts.map((s) => s.name).join(", ")}
                    </p>
                  </div>

                  <div className="pt-2 border-t border-indigo-800/40 flex justify-between items-center text-[11px]">
                    <span className="text-indigo-300">Valid Until:</span>
                    <span className="font-semibold text-amber-200">
                      {new Date(digitalId.expiryDate).toLocaleDateString("en-IN", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </span>
                  </div>
                </div>
              </div>
            )}

            {/* Wi-Fi Info */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-100 text-sky-700 text-lg">
                  📶
                </span>
                <div>
                  <h3 className="font-bold text-slate-900">Wi-Fi Credentials</h3>
                  <p className="text-xs text-slate-500">Available exclusively for active members</p>
                </div>
              </div>

              {wifi ? (
                <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-xl p-3 text-xs border border-slate-100">
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">SSID / Network</span>
                    <span className="font-mono font-bold text-slate-800 text-sm">{wifi.ssid}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[10px] font-semibold uppercase">Password</span>
                    <span className="font-mono font-bold text-indigo-600 text-sm">{wifi.password}</span>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-3 text-center border border-slate-100">
                  🔒 Wi-Fi access details are visible only when your membership status is active.
                </p>
              )}
            </div>

            {/* Payment History & Invoices */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-3 mb-4">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 text-lg">
                  Receipt
                </span>
                <div>
                  <h3 className="font-bold text-slate-900">Fee Receipts & Payment History</h3>
                  <p className="text-xs text-slate-500">Download and print your past payment receipts</p>
                </div>
              </div>

              {paymentHistory.length === 0 ? (
                <p className="text-xs text-slate-500 bg-slate-50 rounded-xl p-4 text-center border border-slate-100">
                  No payment records found.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-xs">
                    <thead className="border-b border-slate-100 text-slate-400 uppercase tracking-wider">
                      <tr>
                        <th className="py-2.5 text-left font-bold">Receipt No</th>
                        <th className="py-2.5 text-left font-bold">Amount</th>
                        <th className="py-2.5 text-left font-bold">Method</th>
                        <th className="py-2.5 text-left font-bold">Date</th>
                        <th className="py-2.5 text-right font-bold">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {paymentHistory.map((txn) => (
                        <tr key={txn._id} className="hover:bg-slate-50">
                          <td className="py-3 font-mono font-semibold text-slate-800">{txn.receiptNumber}</td>
                          <td className="py-3 font-bold text-emerald-600">₹{txn.amount}</td>
                          <td className="py-3 capitalize text-slate-600">{txn.paymentMethod}</td>
                          <td className="py-3 text-slate-500">{new Date(txn.createdAt).toLocaleDateString("en-IN")}</td>
                          <td className="py-3 text-right">
                            <button
                              onClick={() => setSelectedInvoice(txn)}
                              className="rounded-lg bg-indigo-50 px-3 py-1.5 font-semibold text-indigo-600 hover:bg-indigo-100 transition"
                            >
                              🖨️ View & Print
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </>
        )}
      </div>

      {selectedInvoice && studentProfileData && (
        <Invoice
          student={studentProfileData}
          membership={membership}
          transaction={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}
    </div>
  );
};

export default StudentDashboard;
