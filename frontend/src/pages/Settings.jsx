import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";
import { useTheme } from "../context/ThemeContext";

const Settings = () => {
  const { theme, changeTheme, layout, changeLayout } = useTheme();

  const themes = [
    "light", "dark", "cupcake", "bumblebee", "emerald", "corporate", "synthwave",
    "retro", "cyberpunk", "valentine", "halloween", "garden", "forest", "aqua",
    "lofi", "pastel", "fantasy", "wireframe", "black", "luxury", "dracula",
    "cmyk", "autumn", "business", "acid", "lemonade", "night", "coffee", "winter", "dim", "nord", "sunset"
  ];

  const layouts = ["modern", "minimal", "bold"];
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
    <div className="min-h-screen bg-base-200 transition-colors duration-300">
      <Navbar />
      <div className="mx-auto max-w-2xl space-y-6 p-6">
        <h2 className="text-xl font-semibold text-base-content">Settings</h2>

        {/* Appearance Settings */}
        <div className="rounded-xl bg-base-100 p-5 shadow-sm border border-base-300">
          <h3 className="mb-3 font-semibold text-base-content">Appearance</h3>

          <div className="mb-6">
            <p className="mb-3 text-sm opacity-70 text-base-content">Theme</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {themes.map((t) => (
                <button
                  key={t}
                  onClick={() => changeTheme(t)}
                  className={`px-3 py-2 text-xs font-bold rounded-lg border transition-all ${
                    theme === t
                      ? "border-primary bg-primary text-primary-content shadow-md scale-105"
                      : "border-base-300 bg-base-200 hover:bg-base-300 text-base-content"
                  }`}
                >
                  {t.charAt(0).toUpperCase() + t.slice(1)}
                </button>
              ))}
            </div>
          </div>

          <div>
            <p className="mb-3 text-sm opacity-70 text-base-content">Layout</p>
            <div className="grid grid-cols-3 gap-2">
              {layouts.map((l) => (
                <button
                  key={l}
                  onClick={() => changeLayout(l)}
                  className={`px-3 py-2 text-sm font-bold rounded-lg border transition-all ${
                    layout === l
                      ? "border-secondary bg-secondary text-secondary-content shadow-md scale-105"
                      : "border-base-300 bg-base-200 hover:bg-base-300 text-base-content"
                  }`}
                >
                  {l.charAt(0).toUpperCase() + l.slice(1)}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Change Password */}
        <div className="rounded-xl bg-base-100 p-5 shadow-sm border border-base-300">
          <h3 className="mb-3 font-semibold text-base-content">Change Password</h3>
          <form onSubmit={handleChangePassword} className="space-y-3">
            <input
              type="password"
              name="currentPassword"
              value={pwForm.currentPassword}
              onChange={handlePwChange}
              placeholder="Current password"
              required
              className="input input-bordered w-full rounded-md text-sm bg-base-100 text-base-content"
            />
            <input
              type="password"
              name="newPassword"
              value={pwForm.newPassword}
              onChange={handlePwChange}
              placeholder="New password (min 6 characters)"
              required
              className="input input-bordered w-full rounded-md text-sm bg-base-100 text-base-content"
            />
            <button
              type="submit"
              disabled={changingPw}
              className="btn btn-primary w-full sm:w-auto"
            >
              {changingPw ? "Changing..." : "Change Password"}
            </button>
          </form>
        </div>

        {/* WiFi Settings */}
        <div className="rounded-xl bg-base-100 p-5 shadow-sm border border-base-300">
          <h3 className="mb-3 font-semibold text-base-content">WiFi Settings</h3>
          <p className="mb-3 text-sm text-base-content opacity-70">Shown to students only while their membership is active.</p>
          <form onSubmit={handleSaveWifi} className="space-y-3">
            <input
              name="wifiSsid"
              value={wifi.wifiSsid}
              onChange={handleWifiChange}
              placeholder="WiFi SSID"
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <input
              name="wifiPassword"
              value={wifi.wifiPassword}
              onChange={handleWifiChange}
              placeholder="WiFi Password"
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <button
              type="submit"
              disabled={savingWifi}
              className="btn btn-primary"
            >
              {savingWifi ? "Saving..." : "Save WiFi Settings"}
            </button>
          </form>
        </div>

        {/* Register New Staff */}
        <div className="rounded-xl bg-base-100 p-5 shadow-sm border border-base-300">
          <h3 className="mb-3 font-semibold text-base-content">Register New Staff</h3>
          <form onSubmit={handleCreateStaff} className="grid grid-cols-2 gap-3">
            <input
              name="firstName"
              value={staffForm.firstName}
              onChange={handleStaffChange}
              placeholder="First name"
              required
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <input
              name="lastName"
              value={staffForm.lastName}
              onChange={handleStaffChange}
              placeholder="Last name"
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <input
              name="phone"
              value={staffForm.phone}
              onChange={handleStaffChange}
              placeholder="Phone"
              required
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <input
              name="email"
              type="email"
              value={staffForm.email}
              onChange={handleStaffChange}
              placeholder="Email (optional)"
              className="input input-bordered w-full text-sm bg-base-100 text-base-content"
            />
            <input
              name="password"
              type="password"
              value={staffForm.password}
              onChange={handleStaffChange}
              placeholder="Password"
              required
              className="input input-bordered col-span-2 text-sm bg-base-100 text-base-content"
            />
            <button
              type="submit"
              disabled={creatingStaff}
              className="btn btn-primary col-span-2"
            >
              {creatingStaff ? "Creating..." : "+ Add Staff"}
            </button>
          </form>

          {staffList.length > 0 && (
            <div className="mt-4 border-t border-base-300 pt-4">
              <h4 className="mb-2 text-sm font-medium text-base-content opacity-70">Existing staff/admin accounts</h4>
              <ul className="space-y-2 text-sm text-base-content">
                {staffList.map((s) => (
                  <li key={s._id} className="flex items-center justify-between rounded-lg bg-base-200 px-3 py-2 border border-base-300">
                    <div>
                      <span className="font-bold">{s.firstName} {s.lastName}</span>
                      <span className="ml-2 opacity-70">— {s.phone} {s.email ? `(${s.email})` : ""}</span>
                    </div>
                    <button
                      onClick={() => handleDeleteStaff(s._id)}
                      className="btn btn-ghost btn-xs text-error hover:bg-error/10"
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
