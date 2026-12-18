import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const Settings = () => {
  // Password change
  const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });
  const [changingPw, setChangingPw] = useState(false);

  // WiFi settings
  const [wifi, setWifi] = useState({ wifiSsid: "", wifiPassword: "" });
  const [savingWifi, setSavingWifi] = useState(false);

  // Staff
  const [staffList, setStaffList] = useState([]);
  const [staffForm, setStaffForm] = useState({ firstName: "", lastName: "", phone: "", email: "", password: "" });
  const [creatingStaff, setCreatingStaff] = useState(false);

  const fetchSettings = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/settings");
      setWifi({ wifiSsid: data.data.wifiSsid || "", wifiPassword: data.data.wifiPassword || "" });
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStaff = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/staff");
      setStaffList(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchSettings();
    fetchStaff();
  }, []);

  const handlePwChange = (e) => setPwForm({ ...pwForm, [e.target.name]: e.target.value });

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setChangingPw(true);
    try {
      await axiosInstance.put("/auth/change-password", pwForm);
      toast.success("Password changed successfully");
      setPwForm({ currentPassword: "", newPassword: "" });
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to change password");
    } finally {
      setChangingPw(false);
    }
  };

  const handleWifiChange = (e) => setWifi({ ...wifi, [e.target.name]: e.target.value });

  const handleSaveWifi = async (e) => {
    e.preventDefault();
    setSavingWifi(true);
    try {
      await axiosInstance.put("/admin/settings/wifi", wifi);
      toast.success("WiFi settings updated");
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update WiFi settings");
    } finally {
      setSavingWifi(false);
    }
  };

  const handleStaffChange = (e) => setStaffForm({ ...staffForm, [e.target.name]: e.target.value });

  const handleCreateStaff = async (e) => {
    e.preventDefault();
    setCreatingStaff(true);
    try {
      await axiosInstance.post("/admin/staff/register", staffForm);
      toast.success("Staff account created");
      setStaffForm({ firstName: "", lastName: "", phone: "", email: "", password: "" });
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to create staff account");
    } finally {
      setCreatingStaff(false);
    }
  };

  const handleDeleteStaff = async (staffId) => {
    if (!window.confirm("Are you sure you want to remove this staff account?")) return;
    try {
      await axiosInstance.delete(`/admin/staff/${staffId}`);
      toast.success("Staff account deleted successfully");
      fetchStaff();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to delete staff account");
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-2xl space-y-6 p-6">
        <h2 className="text-xl font-semibold">Settings</h2>

        {/* Change Password */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">Change Password</h3>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              name="currentPassword"
              value={pwForm.currentPassword}
              onChange={handlePwChange}
              placeholder="Current password"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              type="password"
              name="newPassword"
              value={pwForm.newPassword}
              onChange={handlePwChange}
              placeholder="New password (min 6 characters)"
              required
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={changingPw}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {changingPw ? "Changing..." : "Change Password"}
            </button>
          </form>
        </div>

        {/* WiFi Settings */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">WiFi Settings</h3>
          <p className="mb-3 text-sm text-gray-500">Shown to students only while their membership is active.</p>
          <form onSubmit={handleSaveWifi} className="space-y-3">
            <input
              name="wifiSsid"
              value={wifi.wifiSsid}
              onChange={handleWifiChange}
              placeholder="WiFi SSID"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              name="wifiPassword"
              value={wifi.wifiPassword}
              onChange={handleWifiChange}
              placeholder="WiFi Password"
              className="w-full rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={savingWifi}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {savingWifi ? "Saving..." : "Save WiFi Settings"}
            </button>
          </form>
        </div>

        {/* Register New Staff */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">Register New Staff</h3>
          <form onSubmit={handleCreateStaff} className="grid grid-cols-2 gap-3">
            <input
              name="firstName"
              value={staffForm.firstName}
              onChange={handleStaffChange}
              placeholder="First name"
              required
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              name="lastName"
              value={staffForm.lastName}
              onChange={handleStaffChange}
              placeholder="Last name"
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              name="phone"
              value={staffForm.phone}
              onChange={handleStaffChange}
              placeholder="Phone"
              required
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              name="email"
              type="email"
              value={staffForm.email}
              onChange={handleStaffChange}
              placeholder="Email (optional)"
              className="rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <input
              name="password"
              type="password"
              value={staffForm.password}
              onChange={handleStaffChange}
              placeholder="Password"
              required
              className="col-span-2 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={creatingStaff}
              className="col-span-2 rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {creatingStaff ? "Creating..." : "+ Add Staff"}
            </button>
          </form>

          {staffList.length > 0 && (
            <div className="mt-4 border-t border-gray-100 pt-4">
              <h4 className="mb-2 text-sm font-medium text-gray-600">Existing staff/admin accounts</h4>
              <ul className="space-y-2 text-sm text-gray-700">
                {staffList.map((s) => (
                  <li key={s._id} className="flex items-center justify-between rounded-lg bg-gray-50 px-3 py-2">
                    <div>
                      <span className="font-medium text-gray-900">{s.firstName} {s.lastName}</span>
                      <span className="ml-2 text-gray-500">— {s.phone} {s.email ? `(${s.email})` : ""}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteStaff(s._id)}
                      className="rounded bg-red-50 px-2.5 py-1 text-xs font-medium text-red-600 hover:bg-red-100 transition"
                    >
                      Remove
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Settings;
