import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const StudentsList = () => {
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [sortBy, setSortBy] = useState("admissionDate");
  const [order, setOrder] = useState("desc");

  // Inline renew UI state — which row is currently showing the renew controls
  const [renewingFor, setRenewingFor] = useState(null); // student._id
  const [renewMonths, setRenewMonths] = useState(1);
  const [renewing, setRenewing] = useState(false);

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
      className="cursor-pointer select-none px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500 hover:text-primary"
    >
      {label} {sortBy === column ? (order === "asc" ? "▲" : "▼") : ""}
    </th>
  );

  const daysLeftColor = (days) => {
    if (days === null || days === undefined) return "text-gray-400";
    if (days <= 1) return "text-red-600 font-semibold";
    if (days <= 3) return "text-orange-500 font-semibold";
    if (days <= 7) return "text-yellow-600";
    return "text-green-600";
  };

  const startRenew = (student) => {
    setRenewingFor(student._id);
    setRenewMonths(1);
  };

  const confirmRenew = async (membershipId) => {
    setRenewing(true);
    try {
      await axiosInstance.post(`/admin/memberships/${membershipId}/renew`, {
        months: Number(renewMonths),
        paymentMethod: "cash",
      });
      toast.success(`Renewed for ${renewMonths} month(s)`);
      setRenewingFor(null);
      fetchStudents();
    } catch (err) {
      toast.error(err.response?.data?.message || "Renewal failed");
    } finally {
      setRenewing(false);
    }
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
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-6xl p-6">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-semibold">All Students ({students.length})</h2>
          <Link
            to="/admin/students/add"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700"
          >
            + Add Student
          </Link>
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap gap-3">
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by name, phone, or card no..."
            className="flex-1 min-w-[240px] rounded-md border border-gray-300 px-3 py-2 text-sm"
          />
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Status</option>
            <option value="active">Active</option>
            <option value="expired">Expired</option>
            <option value="blocked">Blocked</option>
          </select>
        </div>

        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100">
              <tr>
                <SortHeader column="name" label="Name" />
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Card No</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Phone</th>
                <SortHeader column="seatNumber" label="Seat" />
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Shift(s)</th>
                <SortHeader column="daysLeft" label="Days Left" />
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                    Loading...
                  </td>
                </tr>
              ) : students.length === 0 ? (
                <tr>
                  <td colSpan={8} className="px-4 py-6 text-center text-gray-500">
                    No students found.
                  </td>
                </tr>
              ) : (
                students.map((s) => (
                  <tr key={s._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-primary hover:underline">
                      <Link to={`/admin/students/${s._id}`}>
                        {s.userId?.firstName} {s.userId?.lastName}
                      </Link>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{s.libraryCardNumber}</td>
                    <td className="px-4 py-3 text-gray-600">{s.userId?.phone}</td>
                    <td className="px-4 py-3 text-gray-600">{s.membership?.seatNumber ?? "-"}</td>
                    <td className="px-4 py-3 text-gray-600">
                      {s.membership?.shifts?.join(", ") || "-"}
                    </td>
                    <td className={`px-4 py-3 ${daysLeftColor(s.membership?.daysLeft)}`}>
                      {s.membership?.daysLeft !== null && s.membership?.daysLeft !== undefined
                        ? `${s.membership.daysLeft} day(s)`
                        : "-"}
                    </td>
                    <td className="px-4 py-3">
                      <select
                        value={s.status}
                        onChange={(e) => handleStatusChange(s._id, e.target.value)}
                        className={`rounded-full border-none px-2 py-0.5 text-xs font-medium focus:ring-0 ${
                          s.status === "active"
                            ? "bg-green-100 text-green-700"
                            : s.status === "expired"
                            ? "bg-red-100 text-red-700"
                            : "bg-gray-100 text-gray-700"
                        }`}
                      >
                        <option value="active">active</option>
                        <option value="expired">expired</option>
                        <option value="blocked">blocked</option>
                      </select>
                    </td>
                    <td className="px-4 py-3">
                      {!s.membership ? (
                        "-"
                      ) : renewingFor === s._id ? (
                        <div className="flex items-center gap-2">
                          <select
                            value={renewMonths}
                            onChange={(e) => setRenewMonths(e.target.value)}
                            className="rounded-md border border-gray-300 px-2 py-1 text-xs"
                          >
                            {[1, 2, 3, 6, 12].map((m) => (
                              <option key={m} value={m}>
                                {m} mo
                              </option>
                            ))}
                          </select>
                          <button
                            disabled={renewing}
                            onClick={() => confirmRenew(s.membership._id)}
                            className="rounded-md bg-primary px-2 py-1 text-xs text-white hover:bg-blue-700 disabled:opacity-60"
                          >
                            {renewing ? "..." : "Confirm"}
                          </button>
                          <button
                            onClick={() => setRenewingFor(null)}
                            className="text-xs text-gray-500 hover:underline"
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => startRenew(s)}
                          className="text-primary hover:underline"
                        >
                          Renew
                        </button>
                      )}
                      <button
                        onClick={() => handleDelete(s)}
                        className="ml-3 text-red-500 hover:underline"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default StudentsList;