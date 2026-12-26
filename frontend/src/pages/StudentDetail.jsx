import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import { fetchShareInfo, buildCredentialsMessage, buildWhatsappLink } from "../utils/whatsappMessage";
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
  const [isUpdateMode, setIsUpdateMode] = useState(false); // New: distinguish Renewal vs Seat Update

  // Available Shifts and Seats for Renewal
  const [allShifts, setAllShifts] = useState([]);
  const [availableSeats, setAvailableSeats] = useState([]);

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
    if (!renewSeat) {
      toast.error("Please select a seat number");
      return;
    }
    if (renewShifts.length === 0) {
      toast.error("Please select at least one shift");
      return;
    }

    setRenewing(true);
    try {
      if (isUpdateMode) {
        // Only update seat/shifts
        await axiosInstance.patch(`/admin/memberships/${activeMembership._id}/update-seat`, {
          seatNumber: Number(renewSeat),
          shiftIds: renewShifts,
        });
        toast.success("Seat/Shifts updated successfully!");
      } else {
        // Full Renewal
        await axiosInstance.post(`/admin/memberships/${activeMembership._id}/renew`, {
          months: Number(renewMonths),
          paymentMethod: renewPaymentMethod,
          seatNumber: Number(renewSeat),
          shiftIds: renewShifts,
        });
        toast.success(`Membership renewed successfully!`);
      }
      setShowRenew(false);
      fetchDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || "Operation failed");
    } finally {
      setRenewing(false);
    }
  };

  const fetchDetail = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get(`/admin/students/${studentId}`);
      setData(data.data);
    } catch (err) {
      toast.error("Failed to load student details");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDetail();
  }, [studentId]);

  useEffect(() => {
    fetchShareInfo().then(setShareInfo);
  }, []);

  const openEdit = () => {
    const { student } = data;
    const user = student.userId;
    setEditForm({
      firstName: user?.firstName || "",
      lastName: user?.lastName || "",
      phone: user?.phone || "",
      email: user?.email || "",
      parentName: student.parentName || "",
      parentPhone: student.parentPhone || "",
      education: student.education || "",
      address: student.address || "",
      aadharNumber: student.aadharNumber || "",
    });
    setShowEdit(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    if ((name === "phone" || name === "parentPhone") && value.length > 10) return;
    if (name === "aadharNumber" && value.length > 12) return;
    setEditForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleEditSubmit = async (e) => {
    e.preventDefault();
    setUpdating(true);
    try {
      await axiosInstance.put(`/admin/students/${studentId}`, editForm);
      toast.success("Profile updated successfully");
      setShowEdit(false);
      fetchDetail();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  const handleResetPassword = async () => {
    if (!window.confirm("Generate a new password for this student? The old one will stop working.")) return;
    setResetting(true);
    try {
      const { data } = await axiosInstance.post(`/admin/students/${studentId}/reset-password`);
      setNewCredentials(data.data.loginCredentials);
      if (data.data.emailResult?.sent) {
        toast.success("New password emailed to student");
      } else {
        toast.success("New password generated");
      }
    } catch (err) {
      toast.error("Failed to reset password");
    } finally {
      setResetting(false);
    }
  };

  const handleDelete = async () => {
    if (!window.confirm("Delete this student permanently? This removes their account, membership, and payment history.")) return;
    setDeleting(true);
    try {
      await axiosInstance.delete(`/admin/students/${studentId}`);
      toast.success("Student deleted");
      navigate("/admin/students");
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed");
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Navbar />
        <div className="p-6 text-gray-500 text-center">Loading student details...</div>
      </div>
    );
  }

  if (!data) return null;

  const { student, activeMembership, daysLeft, transactions } = data;
  const user = student.userId;
  const fullName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  // Membership info shared by WhatsApp messages below
  const expired = typeof daysLeft === "number" && daysLeft < 0;
  const messageBase = {
    libraryName: shareInfo.libraryName,
    wifi: shareInfo.wifi,
    name: fullName,
    phone: user?.phone,
    cardNumber: student.libraryCardNumber,
    seatNumber: activeMembership?.seatNumber,
    shiftNames: activeMembership?.shifts?.map((s) => s.name) || [],
    validTill: activeMembership?.expiryDate,
    expired,
  };

  // Digital card "Share via WhatsApp" link
  const cardMessage = buildCredentialsMessage({ ...messageBase, type: "card" });
  const whatsappLink = buildWhatsappLink(user?.phone, cardMessage);

  // After a password reset message
  const credentialsMessage = newCredentials
    ? buildCredentialsMessage({
        ...messageBase,
        type: "reset",
        phone: newCredentials.phone,
        password: newCredentials.password,
      })
    : "";

  const handleCopyMessage = async () => {
    try {
      await navigator.clipboard.writeText(credentialsMessage);
      toast.success("Message copied to clipboard");
    } catch (err) {
      toast.error("Could not copy the message");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-4xl p-6">
        {/* Navigation & Actions */}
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
              <a
                href={whatsappLink}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-green-700 shadow-sm transition hover:bg-green-50"
              >
                📲 Share via WhatsApp
              </a>
              {student.status === "active" && (
                <button
                  onClick={() => openRenewModal(false)}
                  className="inline-flex items-center gap-2 rounded-lg bg-orange-500 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-orange-600"
                >
                  🔄 Renew Membership
                </button>
              )}
              {student.status === "pending" && (
                <Link
                  to={`/admin/students/add?studentId=${studentId}`}
                  className="inline-flex items-center gap-2 rounded-lg bg-green-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-green-700"
                >
                  ✅ Admit Student
                </Link>
              )}
              <button
                onClick={() => openRenewModal(true)}
                className="inline-flex items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700"
              >
                🪑 Change Seat/Shifts
              </button>
            </div>
          </div>

          {/* Profile Details Card */}
          <div className="rounded-xl bg-white p-6 shadow-sm border border-gray-100">
            <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
              <h3 className="font-semibold text-gray-800">Profile Details</h3>
              <button
                onClick={openEdit}
                className="rounded-md bg-blue-50 px-3 py-1 text-xs font-semibold text-primary hover:bg-blue-100 transition"
              >
                ✏️ Edit Profile
              </button>
            </div>
            <dl className="space-y-2.5 text-sm">
              <Row label="Email" value={user?.email || "Not provided"} />
              <Row label="Aadhar Card" value={student.aadharNumber || "Not provided"} />
              <Row label="Parent Name" value={student.parentName || "-"} />
              <Row label="Parent Phone" value={student.parentPhone || "-"} />
              <Row label="Education" value={student.education || "-"} />
              <Row label="Address" value={student.address || "-"} />
              <Row label="Status" value={student.status} isStatus />
            </dl>
          </div>
        </div>

        {/* Password Reset & Login Credentials */}
        <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
          <h3 className="mb-1 font-semibold text-gray-800">Login Credentials</h3>
          <p className="mb-4 text-sm text-gray-500">
            For security, the original password can't be shown again. Reset it to generate a new one
            (auto-emailed if student email is on file).
          </p>
          <button
            onClick={handleResetPassword}
            disabled={resetting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60 transition"
          >
            {resetting ? "Generating..." : "Reset Password"}
          </button>

          {newCredentials && (
            <div className="mt-4 rounded-lg bg-green-50 p-4 border border-green-200 text-sm text-green-900">
              <p className="font-semibold text-green-900">✅ New password generated — share this now:</p>
              <div className="mt-2 grid grid-cols-1 sm:grid-cols-2 gap-2 bg-white p-3 rounded border border-green-100 text-gray-800 font-mono text-xs">
                <p>Phone: <strong>{newCredentials.phone}</strong></p>
                <p>Password: <strong>{newCredentials.password}</strong></p>
                {shareInfo.wifi.ssid && (
                  <>
                    <p>Wi-Fi SSID: <strong>{shareInfo.wifi.ssid}</strong></p>
                    <p>Wi-Fi Pass: <strong>{shareInfo.wifi.password || "-"}</strong></p>
                  </>
                )}
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                <a
                  href={buildWhatsappLink(newCredentials.phone, credentialsMessage)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="rounded-md bg-green-600 px-4 py-2 text-sm font-semibold text-white hover:bg-green-700 transition"
                >
                  📲 Send login + Wi-Fi on WhatsApp
                </a>
                <button
                  type="button"
                  onClick={handleCopyMessage}
                  className="rounded-md border border-green-300 bg-white px-4 py-2 text-sm font-medium text-green-800 hover:bg-green-100 transition"
                >
                  Copy message
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Fee Receipts & Payment History */}
        <div className="mt-6 rounded-xl bg-white p-6 shadow-sm border border-gray-100">
          <h3 className="mb-4 font-semibold text-gray-800">Fee Receipts & Payment History</h3>
          {!transactions || transactions.length === 0 ? (
            <p className="text-sm text-gray-500 py-4 text-center">No payment history found for this student.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50 text-xs font-semibold uppercase text-gray-600">
                    <th className="py-3 px-4">Receipt No</th>
                    <th className="py-3 px-4">Amount</th>
                                        <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">Date</th>
                    <th className="py-3 px-4 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {transactions.map((t) => (
                    <tr key={t._id} className="hover:bg-gray-50 transition">
                      <td className="py-3 px-4 font-mono font-medium text-gray-900">{t.receiptNumber}</td>
                      <td className="py-3 px-4 font-semibold text-green-600">₹{t.amount}</td>
                      <td className="py-3 px-4 capitalize text-gray-700">{t.paymentMethod}</td>
                      <td className="py-3 px-4 text-gray-500">
                        {new Date(t.createdAt).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" })}
                      </td>
                      <td className="py-3 px-4 text-center space-x-2">
                        <button
                          onClick={() => setSelectedInvoice({ student, activeMembership, transaction: t })}
                          className="text-primary hover:text-blue-800 font-semibold text-xs"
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

        {/* Edit Profile Modal */}
        {showEdit && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-bold text-gray-900">Edit Student Profile</h3>
                <button onClick={() => setShowEdit(false)} className="text-gray-400 hover:text-gray-600">✕</button>
              </div>

              <form onSubmit={handleEditSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">First Name *</label>
                  <input
                    name="firstName"
                    required
                    value={editForm.firstName}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Last Name</label>
                  <input
                    name="lastName"
                    value={editForm.lastName}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Phone *</label>
                  <input
                    name="phone"
                    required
                    maxLength="10"
                    value={editForm.phone}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Email</label>
                  <input
                    name="email"
                    type="email"
                    value={editForm.email}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Parent Name</label>
                  <input
                    name="parentName"
                    value={editForm.parentName}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Parent Phone</label>
                  <input
                    name="parentPhone"
                    maxLength="10"
                    value={editForm.parentPhone}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Education</label>
                  <input
                    name="education"
                    value={editForm.education}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-gray-700">Aadhar Number</label>
                  <input
                    name="aadharNumber"
                    maxLength="12"
                    value={editForm.aadharNumber}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="col-span-full">
                  <label className="mb-1 block text-xs font-medium text-gray-700">Address</label>
                  <textarea
                    name="address"
                    rows="2"
                    value={editForm.address}
                    onChange={handleEditChange}
                    className="w-full rounded border border-gray-300 px-3 py-1.5 text-sm focus:border-primary focus:outline-none"
                  />
                </div>

                <div className="col-span-full mt-3 flex justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setShowEdit(false)}
                    className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={updating}
                    className="rounded bg-primary px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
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
            <div className="w-full max-w-lg rounded-xl bg-white p-6 shadow-2xl">
              <div className="mb-4 flex items-center justify-between border-b pb-3">
                <h3 className="text-lg font-bold text-gray-900">
                  {isUpdateMode ? "Change Seat / Shifts" : "Renew Membership"}
                </h3>
                <button
                  onClick={() => setShowRenew(false)}
                  className="text-gray-400 hover:text-gray-600"
                >
                  ✕
                </button>
              </div>

              <form onSubmit={handleRenewSubmit} className="space-y-4">
                {!isUpdateMode && (
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Renewal Duration
                      </label>
                      <select
                        value={renewMonths}
                        onChange={(e) => setRenewMonths(e.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                      >
                        {[1, 2, 3, 6, 12].map((m) => (
                          <option key={m} value={m}>
                            {m} Month(s)
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="mb-1 block text-xs font-medium text-gray-700">
                        Payment Method
                      </label>
                      <select
                        value={renewPaymentMethod}
                        onChange={(e) => setRenewPaymentMethod(e.target.value)}
                        className="w-full rounded border border-gray-300 px-3 py-2 text-sm focus:border-primary focus:outline-none"
                      >
                        <option value="cash">Cash</option>
                        <option value="online">Online</option>
                      </select>
                    </div>
                  </div>
                )}

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-700">
                    Shift Selection (at least one)
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {allShifts.map((sh) => (
                      <label
                        key={sh._id}
                        className={`flex cursor-pointer items-center justify-between rounded-md border p-2 text-xs transition ${
                          renewShifts.includes(sh._id)
                            ? "border-primary bg-blue-50 text-primary font-semibold"
                            : "border-gray-200 text-gray-600 hover:border-gray-300"
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <input
                            type="checkbox"
                            className="hidden"
                            checked={renewShifts.includes(sh._id)}
                            onChange={() => {
                              if (renewShifts.includes(sh._id)) {
                                setRenewShifts(renewShifts.filter((id) => id !== sh._id));
                              } else {
                                setRenewShifts([...renewShifts, sh._id]);
                              }
                            }}
                          />
                          <span>{sh.name}</span>
                        </div>
                        <span className="opacity-70">₹{sh.price}</span>
                      </label>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-xs font-medium text-gray-700">
                    Seat Number (Current: {activeMembership?.seatNumber})
                  </label>
                  <div className="grid grid-cols-5 gap-2 max-h-48 overflow-y-auto p-1 border rounded-md">
                    {availableSeats.map((s) => {
                      const isSameSeat = s.seatNumber === activeMembership?.seatNumber;
                      const isOccupied = s.isFullyOccupied && !isSameSeat;
                      return (
                        <button
                          key={s.seatNumber}
                          type="button"
                          disabled={isOccupied || s.isBlocked}
                          onClick={() => setRenewSeat(s.seatNumber)}
                          className={`relative flex aspect-square items-center justify-center rounded text-xs font-bold transition ${
                            renewSeat === s.seatNumber
                              ? "bg-primary text-white shadow-md scale-105"
                              : isOccupied
                              ? "bg-red-100 text-red-400 cursor-not-allowed"
                              : s.isBlocked
                              ? "bg-gray-200 text-gray-400 cursor-not-allowed"
                              : "bg-green-50 text-green-700 border border-green-200 hover:bg-green-100"
                          } ${isSameSeat ? "ring-2 ring-orange-400 ring-offset-1" : ""}`}
                        >
                          {s.seatNumber}
                          {isSameSeat && (
                            <span className="absolute -top-1 -right-1 flex h-3 w-3 items-center justify-center rounded-full bg-orange-500 text-[8px] text-white">
                              ★
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                  <p className="mt-1 text-[10px] text-gray-500">
                    * Seats marked with ★ are currently held by this student.
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowRenew(false)}
                    className="rounded border border-gray-300 px-4 py-2 text-sm text-gray-600 hover:bg-gray-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={renewing}
                    className="rounded bg-primary px-6 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
                  >
                    {renewing ? "Processing..." : isUpdateMode ? "Update Seat / Shifts" : "Confirm Renewal"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
        {selectedInvoice && (
          <Invoice
            student={selectedInvoice.student}
            membership={selectedInvoice.activeMembership}
            transaction={selectedInvoice.transaction}
            onClose={() => setSelectedInvoice(null)}
          />
        )}
      </div>
    </div>
  );
};

const Row = ({ label, value, isStatus }) => (
  <div className="flex justify-between border-b border-gray-50 pb-1.5">
    <dt className="text-gray-500">{label}</dt>
    <dd className={`font-medium ${isStatus ? (value === "active" ? "text-green-600 font-bold capitalize" : "text-red-500 font-bold capitalize") : "text-gray-800"}`}>
      {value}
    </dd>
  </div>
);

export default StudentDetail;