import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const StudentDetail = () => {
  const { studentId } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [resetting, setResetting] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [newCredentials, setNewCredentials] = useState(null);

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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [studentId]);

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
    if (
      !window.confirm(
        "Delete this student permanently? This removes their account, membership, and payment history."
      )
    )
      return;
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
        <div className="p-6 text-gray-500">Loading...</div>
      </div>
    );
  }

  if (!data) return null;

  const { student, activeMembership, daysLeft, transactions } = data;
  const user = student.userId;
  const fullName = `${user?.firstName || ""} ${user?.lastName || ""}`.trim();

  // Builds a WhatsApp share link with the digital-card summary pre-filled.
  // Note: password is NOT included here since we don't store it in plain text after creation.
  const whatsappMessage = encodeURIComponent(
    `📚 Library Digital ID\n\nName: ${fullName}\nCard No: ${student.libraryCardNumber}\nSeat: ${
      activeMembership?.seatNumber ?? "-"
    }\nShift(s): ${activeMembership?.shifts?.map((s) => s.name).join(", ") || "-"}\nValid till: ${
      activeMembership ? new Date(activeMembership.expiryDate).toLocaleDateString() : "-"
    }`
  );
  const whatsappLink = `https://wa.me/91${user?.phone}?text=${whatsappMessage}`;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-3xl p-6">
        <div className="mb-4 flex items-center justify-between">
          <Link to="/admin/students" className="inline-block text-sm text-primary hover:underline">
            ← Back to all students
          </Link>
          <button
            onClick={handleDelete}
            disabled={deleting}
            className="rounded-md bg-red-50 px-3 py-1.5 text-sm text-red-600 hover:bg-red-100 disabled:opacity-60"
          >
            {deleting ? "Deleting..." : "Delete Student"}
          </button>
        </div>

        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          {/* Digital card */}
          <div className="rounded-xl bg-gradient-to-br from-primary to-blue-700 p-6 text-white shadow-md">
            <p className="text-xs uppercase tracking-wide opacity-80">Digital Library ID</p>
            <h2 className="mt-1 text-xl font-bold">{fullName}</h2>
            <p className="mt-2 text-sm opacity-90">Card No: {student.libraryCardNumber}</p>
            <p className="text-sm opacity-90">Phone: {user?.phone}</p>
            {activeMembership && (
              <>
                <p className="text-sm opacity-90">Seat No: {activeMembership.seatNumber}</p>
                <p className="text-sm opacity-90">
                  Shift(s): {activeMembership.shifts?.map((s) => s.name).join(", ")}
                </p>
                <p className="mt-2 text-xs opacity-75">
                  Valid till: {new Date(activeMembership.expiryDate).toLocaleDateString()} (
                  {daysLeft} day(s) left)
                </p>
              </>
            )}
            <a
              href={whatsappLink}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-block rounded-md bg-white px-4 py-2 text-sm font-medium text-green-700 hover:bg-green-50"
            >
              📲 Share via WhatsApp
            </a>
          </div>

          {/* Profile info */}
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold">Profile Details</h3>
            <dl className="space-y-2 text-sm">
              <Row label="Email" value={user?.email || "Not provided"} />
              <Row label="Parent Name" value={student.parentName || "-"} />
              <Row label="Parent Phone" value={student.parentPhone || "-"} />
              <Row label="Education" value={student.education || "-"} />
              <Row label="Address" value={student.address || "-"} />
              <Row label="Status" value={student.status} />
            </dl>
          </div>
        </div>

        {/* Password reset */}
        <div className="mt-6 rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-2 font-semibold">Login Credentials</h3>
          <p className="mb-3 text-sm text-gray-500">
            For security, the original password can't be shown again. Reset it to generate a new one
            (auto-emailed if the student has an email on file).
          </p>
          <button
            onClick={handleResetPassword}
            disabled={resetting}
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
          >
            {resetting ? "Resetting..." : "Reset Password"}
          </button>

          {newCredentials && (
            <div className="mt-4 rounded-md bg-green-50 p-4 text-sm text-green-800">
              ✅ New password generated — share this now, it won't be shown again:
              <br />
              Phone: <strong>{newCredentials.phone}</strong> | Password:{" "}
              <strong>{newCredentials.password}</strong>
            </div>
          )}
        </div>

        {/* Payment history */}
        <div className="mt-6 rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">Payment History</h3>
          {transactions.length === 0 ? (
            <p className="text-sm text-gray-500">No transactions yet.</p>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-gray-100 text-left text-xs uppercase text-gray-500">
                  <th className="py-2">Receipt</th>
                  <th className="py-2">Amount</th>
                  <th className="py-2">Method</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {transactions.map((t) => (
                  <tr key={t._id}>
                    <td className="py-2">{t.receiptNumber}</td>
                    <td className="py-2">₹{t.amount}</td>
                    <td className="py-2 capitalize">{t.paymentMethod}</td>
                    <td className="py-2">{new Date(t.createdAt).toLocaleDateString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
};

const Row = ({ label, value }) => (
  <div className="flex justify-between border-b border-gray-50 pb-1">
    <dt className="text-gray-500">{label}</dt>
    <dd className="font-medium text-gray-800">{value}</dd>
  </div>
);

export default StudentDetail;
