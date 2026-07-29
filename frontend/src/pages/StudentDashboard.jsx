import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const StudentDashboard = () => {
  const [digitalId, setDigitalId] = useState(null);
  const [membership, setMembership] = useState(null);
  const [wifi, setWifi] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [idRes, statusRes] = await Promise.all([
          axiosInstance.get("/student/digital-id"),
          axiosInstance.get("/student/membership-status"),
        ]);
        setDigitalId(idRes.data.data);
        setMembership(statusRes.data.data);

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
  }, []);

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-xl p-6">
        {membership && (
          <div
            className={`mb-6 rounded-md p-4 text-sm ${
              membership.daysLeft <= 3
                ? "bg-red-50 text-red-700"
                : "bg-blue-50 text-blue-700"
            }`}
          >
            Your membership {membership.daysLeft > 0 ? "expires in" : "expired"}{" "}
            <strong>{Math.abs(membership.daysLeft)} day(s)</strong>
            {membership.daysLeft > 0 ? "" : " — please renew at the counter"}.
          </div>
        )}

        <Link
          to="/student/calendar"
          className="mb-6 flex items-center justify-between rounded-xl bg-white p-5 shadow-sm hover:shadow-md"
        >
          <div>
            <h3 className="font-semibold text-gray-800">📖 Study Timer & Tracker</h3>
            <p className="text-sm text-gray-500">Start a session, track your streak, and manage daily tasks</p>
          </div>
          <span className="text-primary">→</span>
        </Link>

        {digitalId && (
          <div className="mb-6 rounded-xl bg-gradient-to-br from-primary to-blue-700 p-6 text-white shadow-md">
            <p className="text-xs uppercase tracking-wide opacity-80">Digital Library ID</p>
            <h2 className="mt-1 text-xl font-bold">{digitalId.name}</h2>
            <p className="mt-2 text-sm opacity-90">Card No: {digitalId.libraryCardNumber}</p>
            <p className="text-sm opacity-90">Seat No: {digitalId.seatNumber}</p>
            <p className="text-sm opacity-90">
              Shift(s): {digitalId.shifts.map((s) => s.name).join(", ")}
            </p>
            <p className="mt-2 text-xs opacity-75">
              Valid till: {new Date(digitalId.expiryDate).toLocaleDateString()}
            </p>
          </div>
        )}

        <div className="rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-2 font-semibold">📶 Wi-Fi Access</h3>
          {wifi ? (
            <p className="text-sm text-gray-700">
              SSID: <strong>{wifi.ssid}</strong> | Password: <strong>{wifi.password}</strong>
            </p>
          ) : (
            <p className="text-sm text-gray-500">
              Wi-Fi details are shown only for active memberships.
            </p>
          )}
        </div>
      </div>
    </div>
  );
};

export default StudentDashboard;
