import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const emptyForm = { name: "", startTime: "", endTime: "", price: "" };

const ManageShifts = () => {
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(emptyForm);
  const [editingId, setEditingId] = useState(null);
  const [saving, setSaving] = useState(false);

  const fetchShifts = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/shifts");
      setShifts(data.data);
    } catch (err) {
      toast.error("Failed to load shifts");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchShifts();
  }, []);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const resetForm = () => {
    setForm(emptyForm);
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = { ...form, price: Number(form.price) };
      if (editingId) {
        await axiosInstance.put(`/admin/shifts/${editingId}`, payload);
        toast.success("Shift updated");
      } else {
        await axiosInstance.post("/admin/shifts", payload);
        toast.success("Shift created");
      }
      resetForm();
      fetchShifts();
    } catch (err) {
      toast.error(err.response?.data?.message || "Save failed");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (shift) => {
    setForm({
      name: shift.name,
      startTime: shift.startTime,
      endTime: shift.endTime,
      price: shift.price,
    });
    setEditingId(shift._id);
  };

  const handleToggleActive = async (shift) => {
    try {
      await axiosInstance.put(`/admin/shifts/${shift._id}`, { isActive: !shift.isActive });
      fetchShifts();
    } catch (err) {
      toast.error("Failed to update status");
    }
  };

  const handleDelete = async (shiftId) => {
    if (!window.confirm("Delete this shift? This cannot be undone.")) return;
    try {
      await axiosInstance.delete(`/admin/shifts/${shiftId}`);
      toast.success("Shift deleted");
      fetchShifts();
    } catch (err) {
      toast.error(err.response?.data?.message || "Delete failed — it may be in use");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-3xl p-6">
        <h2 className="mb-6 text-xl font-semibold">Manage Shifts</h2>

        {/* Add / Edit form */}
        <form
          onSubmit={handleSubmit}
          className="mb-8 grid grid-cols-2 gap-4 rounded-xl bg-white p-5 shadow-sm md:grid-cols-4"
        >
          <div className="col-span-2 md:col-span-1">
            <label className="mb-1 block text-sm font-medium text-gray-700">Name</label>
            <input
              name="name"
              value={form.name}
              onChange={handleChange}
              placeholder="e.g. Morning"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Start Time</label>
            <input
              name="startTime"
              value={form.startTime}
              onChange={handleChange}
              placeholder="06:00"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">End Time</label>
            <input
              name="endTime"
              value={form.endTime}
              onChange={handleChange}
              placeholder="10:00"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-gray-700">Price (₹ / 30 days)</label>
            <input
              name="price"
              type="number"
              value={form.price}
              onChange={handleChange}
              placeholder="250"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
          </div>
          <div className="col-span-2 flex items-end gap-2 md:col-span-4">
            <button
              type="submit"
              disabled={saving}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {saving ? "Saving..." : editingId ? "Update Shift" : "+ Add Shift"}
            </button>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="rounded-md bg-gray-100 px-4 py-2 text-sm text-gray-700 hover:bg-gray-200"
              >
                Cancel
              </button>
            )}
          </div>
        </form>

        {/* Shift list */}
        <div className="overflow-x-auto rounded-xl bg-white shadow-sm">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-100">
              <tr>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Name</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Timing</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Price</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Status</th>
                <th className="px-4 py-3 text-left text-xs font-semibold uppercase text-gray-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">Loading...</td>
                </tr>
              ) : shifts.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-4 py-6 text-center text-gray-500">No shifts yet — add one above.</td>
                </tr>
              ) : (
                shifts.map((shift) => (
                  <tr key={shift._id} className="hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">{shift.name}</td>
                    <td className="px-4 py-3 text-gray-600">{shift.startTime} - {shift.endTime}</td>
                    <td className="px-4 py-3 text-gray-600">₹{shift.price}</td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleToggleActive(shift)}
                        className={`rounded-full px-2 py-0.5 text-xs font-medium ${
                          shift.isActive
                            ? "bg-green-100 text-green-700"
                            : "bg-gray-200 text-gray-600"
                        }`}
                      >
                        {shift.isActive ? "active" : "inactive"}
                      </button>
                    </td>
                    <td className="px-4 py-3">
                      <button
                        onClick={() => handleEdit(shift)}
                        className="mr-3 text-primary hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        onClick={() => handleDelete(shift._id)}
                        className="text-red-500 hover:underline"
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

export default ManageShifts;