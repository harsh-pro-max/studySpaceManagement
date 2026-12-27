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
    if (seat.isBlocked) return "bg-slate-200 border-slate-300 text-slate-500";
    if (seat.occupiedShifts.length === 0) return "bg-white border-emerald-100 text-emerald-800 shadow-sm";

    // If expiring soon (within 3 days), show yellow
    if (seat.isExpiringSoon) return "bg-amber-100 border-amber-300 text-amber-900 shadow-sm";

    if (seat.isFullyOccupied) return "bg-rose-50 border-rose-200 text-rose-800 shadow-sm";
    return "bg-emerald-50 border-emerald-200 text-emerald-800 shadow-sm"; // partially occupied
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
    <div className="min-h-screen bg-[#FDFCF6] pb-20">
      <Navbar />
      <div className="mx-auto max-w-7xl px-6 py-10">

        {/* Header */}
        <div className="mb-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-3xl font-black text-emerald-950 tracking-tighter italic uppercase leading-none">
              Seat Management
            </h2>
            <p className="text-[10px] font-bold text-emerald-600 uppercase tracking-widest mt-2 flex items-center gap-2">
              Visual overview and capacity controls
            </p>
          </div>
          <Link
            to="/admin/dashboard"
            className="rounded-xl border border-emerald-100 bg-white px-5 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-800 shadow-sm hover:bg-emerald-50 transition-all active:scale-95"
          >
             Back to Console
          </Link>
        </div>

        {/* Seat capacity setting */}
        <div className="mb-10 rounded-3xl bg-white p-8 shadow-sm border border-emerald-100/50">
          <h3 className="text-sm font-black text-emerald-950 uppercase tracking-widest mb-2 italic">Total Seat Capacity</h3>
          <p className="mb-6 text-[10px] font-bold text-slate-400 uppercase tracking-widest">
            Current configuration: <strong className="text-emerald-800">{settings?.actualSeatCount ?? "-"}</strong> active seats
          </p>
          <form onSubmit={handleUpdateCapacity} className="flex gap-3">
            <input
              type="number"
              min="1"
              value={newCapacity}
              onChange={(e) => setNewCapacity(e.target.value)}
              className="w-40 rounded-2xl bg-emerald-50/30 border border-emerald-100/50 px-4 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
            <button
              type="submit"
              disabled={savingCapacity}
              className="rounded-2xl bg-emerald-800 px-6 py-3 text-[10px] font-black uppercase tracking-widest text-white hover:bg-emerald-900 transition-all active:scale-95 disabled:opacity-60"
            >
              {savingCapacity ? "Updating..." : "Save Configuration"}
            </button>
          </form>
        </div>

        {/* Filters */}
        <div className="mb-8 flex flex-wrap items-center gap-6">
          <select
            value={shiftFilter}
            onChange={(e) => setShiftFilter(e.target.value)}
            className="rounded-2xl bg-white border border-emerald-100/50 px-5 py-3 text-[10px] font-black uppercase tracking-widest text-emerald-950 focus:outline-none focus:ring-2 focus:ring-emerald-500/20 cursor-pointer shadow-sm"
          >
            <option value="">ALL SHIFTS</option>
            {shifts.map((s) => (
              <option key={s._id} value={s._id}>
                {s.name.toUpperCase()}
              </option>
            ))}
          </select>
          <label className="flex items-center gap-3 text-[10px] font-black text-slate-600 uppercase tracking-widest cursor-pointer">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="w-5 h-5 rounded border-emerald-200 text-emerald-800 focus:ring-emerald-500"
            />
            SHOW FULLY AVAILABLE ONLY
          </label>
        </div>

        {/* Legend */}
        <div className="mb-6 flex gap-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-md bg-white border border-emerald-100"></span>Free</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-md bg-amber-100 border border-amber-300"></span>Expiring Soon</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-md bg-rose-50 border border-rose-200"></span>Booked</span>
            <span className="flex items-center gap-2"><span className="h-3 w-3 rounded-md bg-slate-200 border border-slate-300"></span>Blocked</span>
        </div>

        {/* Seat info panel — opens when a seat is clicked */}
        {selectedSeat && (
          <div className="mb-8 rounded-3xl border border-emerald-100 bg-white p-8 shadow-sm">
            <div className="mb-6 flex items-center justify-between">
              <h3 className="font-black text-emerald-950 uppercase tracking-tight italic">
                Seat #{selectedSeat.seatNumber} Details
              </h3>
              <button
                onClick={() => setSelectedSeat(null)}
                className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-rose-500 transition-colors"
              >
                Close
              </button>
            </div>
            {selectedSeat.isBlocked ? (
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">Maintenance mode active.</p>
            ) : (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {shiftStatusForSeat(selectedSeat).map((s, i) => (
                  <div
                    key={i}
                    className={`flex items-center justify-between rounded-2xl border px-5 py-4 text-[10px] font-black uppercase tracking-widest ${
                      s.isFree ? "border-emerald-100 bg-emerald-50/20 text-emerald-800" : "border-rose-100 bg-rose-50 text-rose-800"
                    }`}
                  >
                    <span>{s.shiftName}</span>
                    <span>{s.isFree ? "AVAILABLE" : s.studentName || "OCCUPIED"}</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {/* Seat grid */}
        {loading ? (
          <div className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic animate-pulse">Syncing seat data...</div>
        ) : seats.length === 0 ? (
          <div className="py-20 text-center text-[10px] font-black text-slate-400 uppercase tracking-widest italic">No seats match criteria.</div>
        ) : (
          <div className="grid grid-cols-4 gap-4 sm:grid-cols-6 md:grid-cols-8 lg:grid-cols-10">
            {seats.map((seat) => (
              <button
                key={seat.seatNumber}
                onClick={() => setSelectedSeat(seat)}
                title={
                  seat.occupiedShifts.map((o) => `${o.shiftName}: ${o.studentName}`).join("\n") || "Available"
                }
                className={`flex flex-col items-center justify-center rounded-2xl border p-4 transition-all hover:-translate-y-1 hover:shadow-lg active:scale-95 ${
                  selectedSeat?.seatNumber === seat.seatNumber ? "ring-2 ring-emerald-500" : ""
                } ${seatColor(seat)}`}
              >
                <span className="text-base font-black italic">#{seat.seatNumber}</span>
                <span className="text-[8px] font-black uppercase tracking-widest mt-1 opacity-70">
                  {seat.occupiedShifts.length > 0 ? `${seat.occupiedShifts.length} BOOKED` : "FREE"}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default SeatsOverview;
