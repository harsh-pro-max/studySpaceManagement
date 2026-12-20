import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const SeatsOverview = () => {
  const [seats, setSeats] = useState([]);
  const [shifts, setShifts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [shiftFilter, setShiftFilter] = useState("");
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const [settings, setSettings] = useState(null);
  const [newCapacity, setNewCapacity] = useState("");
  const [savingCapacity, setSavingCapacity] = useState(false);

  // Which seat's info panel is currently open
  const [selectedSeat, setSelectedSeat] = useState(null);

  const fetchSeats = async () => {
    setLoading(true);
    try {
      const params = {};
      if (shiftFilter) params.shiftId = shiftFilter;
      if (onlyAvailable) params.onlyAvailable = "true";
      const { data } = await axiosInstance.get("/admin/seats", { params });
      setSeats(data.data);
    } catch (err) {
      toast.error("Failed to load seats");
    } finally {
      setLoading(false);
    }
  };

  const fetchShifts = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/shifts");
      setShifts(data.data.filter((s) => s.isActive));
    } catch (err) {
      console.error(err);
    }
  };

  const fetchSettings = async () => {
    try {
      const { data } = await axiosInstance.get("/admin/settings");
      setSettings(data.data);
      setNewCapacity(data.data.totalSeats);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    fetchShifts();
    fetchSettings();
  }, []);

  useEffect(() => {
    fetchSeats();
    setSelectedSeat(null); // close any open panel when the filter changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shiftFilter, onlyAvailable]);

  const handleUpdateCapacity = async (e) => {
    e.preventDefault();
    setSavingCapacity(true);
    try {
      const { data } = await axiosInstance.put("/admin/settings/seats", {
        totalSeats: Number(newCapacity),
      });
      setSettings(data.data);
      toast.success("Seat capacity updated");
      fetchSeats();
    } catch (err) {
      toast.error(err.response?.data?.message || "Failed to update capacity");
    } finally {
      setSavingCapacity(false);
    }
  };

  const seatColor = (seat) => {
    if (seat.isBlocked) return "bg-gray-300 text-gray-600";
    if (seat.occupiedShifts.length === 0) return "bg-green-100 text-green-800 border-green-300";

    // If expiring soon (within 3 days), show yellow
    if (seat.isExpiringSoon) return "bg-yellow-200 text-yellow-900 border-yellow-400";

    if (seat.isFullyOccupied) return "bg-red-100 text-red-800 border-red-300";
    return "bg-yellow-100 text-yellow-800 border-yellow-300"; // partially occupied
  };

  // Builds a per-shift status list for the selected seat: who (if anyone) holds each shift
  const shiftStatusForSeat = (seat) => {
    if (!seat) return [];
    return shifts.map((shift) => {
      const occupied = seat.occupiedShifts.find((o) => o.shiftId === shift._id);
      return {
        shiftName: shift.name,
        isFree: !occupied,
        studentName: occupied?.studentName || null,
      };
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-6xl p-6">
        <h2 className="mb-6 text-xl font-semibold">Seats Overview</h2>

        {/* Seat capacity setting */}
        <div className="mb-6 rounded-xl bg-white p-5 shadow-sm">
          <h3 className="mb-3 font-semibold">Seat Capacity</h3>
          <p className="mb-3 text-sm text-gray-500">
            Current: <strong>{settings?.actualSeatCount ?? "-"}</strong> seats
          </p>
          <form onSubmit={handleUpdateCapacity} className="flex gap-3">
            <input
              type="number"
              min="1"
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="w-40 rounded-md border border-gray-300 px-3 py-2 text-sm"
            />
            <button
              type="submit"
              disabled={savingCapacity}
              className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-blue-700 disabled:opacity-60"
            >
              {savingCapacity ? "Updating..." : "Update Capacity"}
            </button>
          </form>
          <p className="mt-2 text-xs text-gray-400">
            Increasing adds new empty seats. Decreasing only works if the removed seat numbers aren't currently occupied.
          </p>
        </div>

        {/* Filters */}
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="rounded-md border border-gray-300 px-3 py-2 text-sm"
          >
            <option value="">All Shifts</option>
            {shifts.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-2 text-sm text-gray-700">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="accent-primary"
            />
            Show only fully available seats
          </label>

          {/* Legend */}
          <div className="ml-auto flex gap-4 text-xs text-gray-500">
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-green-100 border border-green-300"></span>Free</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-yellow-200 border border-yellow-400"></span>Expiring Soon</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-red-100 border border-red-300"></span>Fully booked</span>
            <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-gray-300"></span>Blocked</span>
          </div>
        </div>

        {/* Seat info panel — opens when a seat is clicked */}
        {selectedSeat && (
          <div className="mb-4 rounded-xl border border-primary/30 bg-white p-5 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="font-semibold">Seat #{selectedSeat.seatNumber} — Shift Details</h3>
              <button
                onClick={() => setSelectedSeat(null)}
                className="text-sm text-gray-400 hover:text-gray-600"
              >
                ✕ Close
              </button>
            </div>
            {selectedSeat.isBlocked ? (
              <p className="text-sm text-gray-500">This seat is currently blocked for maintenance.</p>
            ) : (
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {shiftStatusForSeat(selectedSeat).map((s, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between rounded-md border px-3 py-2 text-sm ${
                      s.isFree ? "border-green-200 bg-green-50" : "border-red-200 bg-red-50"
                    }`}
                  >
                    <span className="font-medium text-gray-700">{s.shiftName}</span>
                    {s.isFree ? (
                      <span className="text-green-700">Free</span>
                    ) : (
                      <span className="text-red-700">{s.studentName || "Occupied"}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Seat grid */}
        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : seats.length === 0 ? (
          <p className="text-gray-500">No seats match this filter.</p>
        ) : (
          <div className="grid grid-cols-5 gap-3 sm:grid-cols-8 md:grid-cols-10">
            {seats.map((seat) => (
              <button
                key={seat.seatNumber}
                onClick={() => setSelectedSeat(seat)}
                title={
                  seat.occupiedShifts.map((o) => `${o.shiftName}: ${o.studentName}`).join("\n") || "Available"
                }
                className={`flex flex-col items-center justify-center rounded-md border p-2 text-xs font-medium transition hover:ring-2 hover:ring-primary ${
                  selectedSeat?.seatNumber === seat.seatNumber ? "ring-2 ring-primary" : ""
                } ${seatColor(seat)}`}
              >
                <span className="text-sm font-bold">#{seat.seatNumber}</span>
                <span>{seat.occupiedShifts.length} booked</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SeatsOverview;
