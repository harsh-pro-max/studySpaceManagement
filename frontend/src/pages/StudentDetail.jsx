import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import { fetchShareInfo, buildCredentialsMessage, buildExpiryReminderMessage, buildWhatsappLink } from "../utils/whatsappMessage";
import Invoice from "../components/Invoice";
import Navbar from "../components/Navbar";

const StudentDetail = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newCredentials, setNewCredentials] = useState(null);
  const [shareInfo, setShareInfo] = useState({ libraryName: "Study Space", wifi: { ssid: "", password: "" } });

  // WhatsApp Preview Modal State
  const [showWhatsappPreview, setShowWhatsappPreview] = useState(false);
  const [previewMessage, setPreviewMessage] = useState("");

  // Invoice Modal
  const [selectedInvoice, setSelectedInvoice] = useState(null);

  // Edit Modal State
  const [showEdit, setShowEdit] = useState(false);
  const [editForm, setEditForm] = useState({});
  const [updating, setUpdating] = useState(false);

  // Renewal Modal State
  const [showRenew, setShowRenew] = useState(false);
  const [renewMonths, setRenewMonths] = useState(1);
  const [renewSeat, setRenewSeat] = useState("");
  const [renewShifts, setRenewShifts] = useState([]);
  const [renewPaymentMethod, setRenewPaymentMethod] = useState("cash");
  const [renewing, setRenewing] = useState(false);
  const [isUpdateMode, setIsUpdateMode] = useState(false);

  const [allShifts, setAllShifts] = useState([]);
  const [availableSeats, setAvailableSeats] = useState([]);

  const fetchStudent = async () => {
    try {
      const res = await axiosInstance.get(`/admin/students/${studentId}`);
      setData(res.data.data);
    } catch (err) {
      toast.error("Failed to load student details");
      navigate("/admin/students");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchStudent();
    fetchShareInfo().then(setShareInfo);
  }, [studentId]);

  const handleResetPassword = async () => {
    if (!window.confirm("Generate a new password for this student?")) return;
    setResetting(true);
    try {
      const { data } = await axiosInstance.post(`/admin/students/${studentId}/reset-password`);
      setNewCredentials(data.data.loginCredentials);
      toast.success("Password reset successfully!");
      fetchStudent();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to reset password");
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Permanently delete this student and all their records? This cannot be undone.")) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/admin/students/${studentId}`);
      toast.success("Student deleted");
      navigate("/admin/students");
    } catch (err) {
      toast.error("Failed to delete student");
      setDeleting(false);
    }
  };

  const openRenewModal = async (updateOnly = false) => {
    if (!activeMembership) {
      toast.error("No membership record found");
      return;
    }
    setIsUpdateMode(updateOnly);
    setRenewMonths(1);
    setRenewSeat(activeMembership.seatNumber || "");
    setRenewShifts(activeMembership.shifts?.map((s) => s._id) || []);
    setRenewPaymentMethod("cash");

    try {
      const shiftRes = await axiosInstance.get("/admin/shifts");
      setAllShifts(shiftRes.data.data || []);

      const seatRes = await axiosInstance.get("/admin/seats");
      setAvailableSeats(seatRes.data.data || []);

      setShowRenew(true);
    } catch (err) {
      toast.error("Failed to load options");
    }
  };

  const handleRenewSubmit = async (e) => {
    e.preventDefault();
    if (renewShifts.length === 0) {
      toast.error("Select at least one shift");
      return;
    }
    setRenewing(true);
    try {
      if (isUpdateMode) {
        await axiosInstance.patch(`/admin/memberships/${activeMembership._id}/update-seat`, {
          seatNumber: Number(renewSeat),
          shiftIds: renewShifts,
        });
        toast.success("Seat and shifts updated successfully");
      } else {
        await axiosInstance.post(`/admin/memberships/${activeMembership._id}/renew`, {
          months: Number(renewMonths),
          seatNumber: Number(renewSeat),
          shiftIds: renewShifts,
          paymentMethod: renewPaymentMethod,
        });
        toast.success("Membership renewed successfully");
      }
      setShowRenew(false);
      fetchStudent();
    } catch (err) {
      toast.error(err.response?.data?.message || "Action failed");
    } finally {
      setRenewing(false);
    }
  };

  const openEditModal = () => {
    setEditForm({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      phone: user?.phone || "",
      email: user?.email || "",
      aadharNumber: student.aadharNumber || "",
      parentName: student.parentName || "",
      parentPhone: student.parentPhone || "",
      education: student.education || "",
      address: student.address || "",
    });
    setShowEdit(true);
  };

  const handleUpdateProfile = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await axiosInstance.put(`/admin/students/${studentId}`, editForm);
      toast.success("Student profile updated");
      setShowEdit(false);
      fetchStudent();
    } catch (err) {
      toast.error(err.response?.data?.message || "Update failed");
    } finally {
      setUpdating(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="py-20 text-center text-gray-500">Loading student details...</div>
      </div>
    );
  }

  if (!data) return null;

  const { student, activeMembership, daysLeft, transactions } = data;
  const user = student.userId;
  const fullName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  const expired = typeof daysLeft === "number" && daysLeft < 0;
  const messageBase = {
    libraryName: shareInfo.libraryName,
    wifi: {
      ssid: newCredentials?.wifiSsid || shareInfo.wifi.ssid,
      password: newCredentials?.wifiPassword || shareInfo.wifi.password,
    },
    name: fullName,
    phone: user?.phone,
    cardNumber: student.libraryCardNumber,
    seatNumber: activeMembership?.seatNumber,
    shiftNames: activeMembership?.shifts?.map((s) => s.name) || [],
    validTill: activeMembership?.expiryDate,
    expired,
  };

  const cardMessage = buildCredentialsMessage({ ...messageBase, type: "card" });
  const credentialsMessage = newCredentials
    ? buildCredentialsMessage({
        ...messageBase,
        type: "reset",
        phone: newCredentials.phone,
        password: newCredentials.password,
      })
    : "";

  const handleOpenPreview = (msg) => {
    setPreviewMessage(msg);
    setShowWhatsappPreview(true);
  };

  const handleCopyModalMessage = async () => {
    try {
      await navigator.clipboard.writeText(previewMessage);
      toast.success("Message copied to clipboard!");
    } catch (err) {
      toast.error("Could not copy message");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-16">
      <Navbar />
      <div className="mx-auto max-w-4xl p-6">
        <div className="mb-6 flex items-center justify-between">
          <Link to="/admin/students" className="inline-block text-sm font-medium text-primary hover:underline">
            ← Back to all students
          </Link>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-md bg-red-50 px-3 py-1.5 text-sm font-medium text-red-600 hover:bg-red-100 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete Student"}
          </button>
        </div>

        {/* Digital Card & Profile Details */}
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Digital Library Card */}
          <div className="rounded-xl bg-gradient-to-br from-primary to-blue-700 p-6 text-white shadow-md flex flex-col justify-between">
            <div>
              <p className="text-xs uppercase tracking-wider opacity-80 font-semibold">DIGITAL LIBRARY ID</p>
              <h2 className="mt-2 text-2xl font-bold">{fullName}</h2>
              <div className="mt-3 space-y-1 text-sm opacity-90">
                <p><span className="font-semibold">Card No:</span> {student.libraryCardNumber}</p>
                <p><span className="font-semibold">Phone:</span> {user?.phone || "-"}</p>
                {activeMembership && (
                  <>
                    <p><span className="font-semibold">Seat No:</span> {activeMembership.seatNumber}</p>
                    <p>
                      <span className="font-semibold">Shift(s):</span>{" "}
                      {activeMembership.shifts?.map((s) => s.name).join(", ") || "-"}
                    </p>
                    <p className="mt-3 text-xs opacity-80">
                      Valid till: {new Date(activeMembership.expiryDate).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}{" "}
                      ({daysLeft} day(s) left)
                    </p>
                  </>
                )}
              </div>
            </div>
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                onClick={() => handleOpenPreview(cardMessage)}
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-green-700 shadow-sm transition hover:bg-green-50"
              >
                📲 Share via WhatsApp
              </button>
              {(student.status === "expired" || (typeof daysLeft === "number" && daysLeft <= 7)) && (
                <button
                  onClick={() =>
                    handleOpenPreview(
                      buildExpiryReminderMessage({
                        libraryName: shareInfo.libraryName,
                        name: fullName,
                        admissionDate: student.admissionDate,
                        validTill: activeMembership?.expiryDate,
                      })
                    )
                  }
                  className="inline-flex items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-red-700"
                >
                  ⚠️ Send Expiry Alert
                </button>
              )}
              {(student.status === "active" || student.status === "expired") && (
                <button
                  type="button"
                  onClick={() => openRenewModal(false)}
                  className="rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-orange-600"
                >
                  Renew Membership
                </button>
              )}
              {activeMembership && (
                <button
                  type="button"
                  onClick={() => openRenewModal(true)}
                  className="rounded-lg bg-blue-800 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-blue-900"
                >
                  Change Seat/Shifts
                </button>
              )}
            </div>
          </div>

          {/* Profile Details */}
          <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100 flex flex-col justify-between">
            <div>
              <div className="flex items-center justify-between mb-4 border-b pb-2">
                <h3 className="font-semibold text-gray-800">Profile Details</h3>
                <button
                  onClick={openEditModal}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-600 hover:bg-blue-100"
                >
                  ✏️ Edit Profile
                </button>
              </div>

              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Email</span>
                  <span className="font-medium text-gray-800">{user?.email || "Not provided"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Aadhar Card</span>
                  <span className="font-medium text-gray-800">{student.aadharNumber || "Not provided"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Parent Name</span>
                  <span className="font-medium text-gray-800">{student.parentName || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Parent Phone</span>
                  <span className="font-medium text-gray-800">{student.parentPhone || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Education</span>
                  <span className="font-medium text-gray-800">{student.education || "-"}</span>
                </div>
                <div className="flex justify-between border-b border-gray-50 pb-2">
                  <span className="text-gray-500">Address</span>
                  <span className="font-medium text-gray-800">{student.address || "-"}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-500">Status</span>
                  <span className={`font-semibold capitalize ${student.status === "active" ? "text-green-600" : student.status === "expired" ? "text-amber-600" : "text-red-600"}`}>
                    {student.status}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Login Credentials & Password Reset */}
        <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
          <h3 className="mb-2 font-semibold text-gray-800">Login Credentials</h3>
          <p className="mb-4 text-xs text-gray-500">
            For security, the original password can't be shown again. Reset it to generate a new one (auto-emailed if student email is on file).
          </p>

          <button
            onClick={handleResetPassword}
            disabled={resetting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {resetting ? "Resetting..." : "Reset Password"}
          </button>

          {newCredentials && (
            <div className="mt-4 rounded-lg bg-green-50 p-4 border border-green-200">
              <p className="font-semibold text-green-900 text-sm">✅ New password generated — review message & share:</p>
              <div className="mt-3 grid gap-2 rounded-md bg-white p-3 text-sm text-gray-700 sm:grid-cols-2">
                <p>Phone: <strong>{newCredentials.phone}</strong></p>
                <p>Password: <strong>{newCredentials.password}</strong></p>
                <p>Wi-Fi SSID: <strong>{newCredentials.wifiSsid || shareInfo.wifi.ssid}</strong></p>
                <p>Wi-Fi Pass: <strong>{newCredentials.wifiPassword || shareInfo.wifi.password}</strong></p>
              </div>
              <div className="mt-4 flex gap-3">
                <button
                  onClick={() => handleOpenPreview(credentialsMessage)}
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700"
                >
                  📲 Preview & Send WhatsApp
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fee Receipts & Payment History */}
        <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
          <h3 className="mb-4 font-semibold text-gray-800">Fee Receipts & Payment History</h3>
          {transactions.length === 0 ? (
            <p className="text-sm text-gray-500">No payment records found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="border-b border-gray-100 text-xs text-gray-500 uppercase">
                  <tr>
                    <th className="py-2 text-left">Receipt No</th>
                    <th className="py-2 text-left">Amount</th>
                    <th className="py-2 text-left">Method</th>
                    <th className="py-2 text-left">Date</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((txn) => (
                    <tr key={txn._id} className="hover:bg-gray-50">
                      <td className="py-3 font-mono font-medium text-gray-800">{txn.receiptNumber}</td>
                      <td className="py-3 font-semibold text-green-600">₹{txn.amount}</td>
                      <td className="py-3 capitalize text-gray-600">{txn.paymentMethod}</td>
                      <td className="py-3 text-gray-500">{new Date(txn.createdAt).toLocaleDateString()}</td>
                      <td className="py-3 text-right">
                        <button
                          onClick={() => setSelectedInvoice(txn)}
                          className="text-primary hover:underline font-medium text-xs bg-blue-50 px-3 py-1.5 rounded-lg"
                        >
                          🖨️ Invoice
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* WhatsApp Message Preview Modal */}
      {showWhatsappPreview && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-bold text-gray-900 text-lg">📲 WhatsApp Message Preview</h3>
              <button onClick={() => setShowWhatsappPreview(false)} className="text-gray-400 hover:text-gray-600 text-xl font-bold">×</button>
            </div>

            <p className="text-xs text-gray-500">
              Staff can review the generated message below. Copy it or click "Open in WhatsApp" to send instantly.
            </p>

            <textarea
              value={previewMessage}
              onChange={(e) => setPreviewMessage(e.target.value)}
              rows={8}
              className="w-full rounded-xl border border-gray-300 p-3 text-sm font-mono text-gray-800 bg-gray-50 focus:outline-none focus:border-primary"
            />

            <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
              <button
                onClick={() => setShowWhatsappPreview(false)}
                className="rounded-xl px-4 py-2 text-sm font-medium text-gray-600 hover:bg-gray-100"
              >
                Close
              </button>
              <button
                onClick={handleCopyModalMessage}
                className="rounded-xl border border-gray-300 bg-white px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
              >
                📋 Copy Message
              </button>
              <a
                href={buildWhatsappLink(user?.phone, previewMessage)}
                target="_blank"
                rel="noreferrer"
                className="rounded-xl bg-green-600 px-5 py-2 text-sm font-bold text-white hover:bg-green-700 shadow-md"
              >
                🚀 Open WhatsApp
              </a>
            </div>
          </div>
        </div>
      )}

      {/* Invoice Modal */}
      {selectedInvoice && (
        <Invoice
          student={{ userId: user, ...student }}
          membership={activeMembership}
          transaction={selectedInvoice}
          onClose={() => setSelectedInvoice(null)}
        />
      )}

      {/* Edit Profile Modal */}
      {showEdit && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 font-bold text-gray-900 text-lg">Edit Student Profile</h3>
            <form onSubmit={handleUpdateProfile} className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="First Name"
                  value={editForm.firstName}
                  onChange={(e) => setEditForm({...editForm, firstName: e.target.value})}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                  required
                />
                <input
                  type="text"
                  placeholder="Last Name"
                  value={editForm.lastName}
                  onChange={(e) => setEditForm({...editForm, lastName: e.target.value})}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <input
                type="tel"
                placeholder="Phone"
                value={editForm.phone}
                onChange={(e) => setEditForm({...editForm, phone: e.target.value})}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                required
              />
              <input
                type="email"
                placeholder="Email"
                value={editForm.email}
                onChange={(e) => setEditForm({...editForm, email: e.target.value})}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
              <input
                type="text"
                placeholder="Aadhar Number"
                value={editForm.aadharNumber}
                onChange={(e) => setEditForm({...editForm, aadharNumber: e.target.value})}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Parent Name"
                  value={editForm.parentName}
                  onChange={(e) => setEditForm({...editForm, parentName: e.target.value})}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
                <input
                  type="tel"
                  placeholder="Parent Phone"
                  value={editForm.parentPhone}
                  onChange={(e) => setEditForm({...editForm, parentPhone: e.target.value})}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                />
              </div>
              <input
                type="text"
                placeholder="Education"
                value={editForm.education}
                onChange={(e) => setEditForm({...editForm, education: e.target.value})}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
              <textarea
                placeholder="Address"
                value={editForm.address}
                onChange={(e) => setEditForm({...editForm, address: e.target.value})}
                rows={2}
                className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
              />
              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowEdit(false)}
                  className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={updating}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {updating ? "Saving..." : "Save Changes"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Renewal Modal */}
      {showRenew && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl">
            <h3 className="mb-4 font-bold text-gray-900 text-lg">
              {isUpdateMode ? "Change Seat / Shifts" : "Renew Membership"}
            </h3>
            <form onSubmit={handleRenewSubmit} className="space-y-4">
              {!isUpdateMode && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Extend for how many months?</label>
                  <select
                    value={renewMonths}
                    onChange={(e) => setRenewMonths(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                  >
                    {[1, 2, 3, 4, 5, 6, 9, 12].map((m) => (
                      <option key={m} value={m}>{m} month{m > 1 ? "s" : ""}</option>
                    ))}
                  </select>
                </div>
              )}

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Seat Number</label>
                <select
                  value={renewSeat}
                  onChange={(e) => setRenewSeat(e.target.value)}
                  className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                >
                  {availableSeats.map((s) => (
                    <option key={s._id} value={s.seatNumber} disabled={s.isBlocked}>
                      Seat #{s.seatNumber} {s.isBlocked ? "(Blocked)" : ""}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-sm font-medium text-gray-700">Shifts</label>
                <div className="grid grid-cols-2 gap-2">
                  {allShifts.map((shift) => (
                    <label
                      key={shift._id}
                      className={`flex cursor-pointer items-center gap-2 rounded-lg border p-2.5 text-xs ${
                        renewShifts.includes(shift._id) ? "border-primary bg-blue-50 text-primary font-bold" : "border-gray-200"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={renewShifts.includes(shift._id)}
                        onChange={() => {
                          setRenewShifts(prev =>
                            prev.includes(shift._id) ? prev.filter(id => id !== shift._id) : [...prev, shift._id]
                          );
                        }}
                        className="accent-primary"
                      />
                      {shift.name} (₹{shift.price})
                    </label>
                  ))}
                </div>
              </div>

              {!isUpdateMode && (
                <div>
                  <label className="mb-1 block text-sm font-medium text-gray-700">Payment Method</label>
                  <select
                    value={renewPaymentMethod}
                    onChange={(e) => setRenewPaymentMethod(e.target.value)}
                    className="w-full rounded-lg border border-gray-300 p-2.5 text-sm"
                  >
                    <option value="cash">Cash</option>
                    <option value="online">Online</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setShowRenew(false)}
                  className="rounded-lg px-4 py-2 text-sm text-gray-600 hover:bg-gray-100"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={renewing}
                  className="rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                >
                  {renewing ? "Saving..." : isUpdateMode ? "Update Seat/Shifts" : "Confirm Renewal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default StudentDetail;
