import { useEffect, useRef, useState } from "react";
import toast from "react-hot-toast";
import axiosInstance from "../utils/axiosInstance";
import Navbar from "../components/Navbar";

const FOUR_HOURS_SECONDS = 4 * 60 * 60;

const monthNames = [
  "January", "February", "March", "April", "May", "June",
  "July", "August", "September", "October", "November", "December",
];

const formatDuration = (totalSeconds) => {
  const capped = Math.min(totalSeconds, FOUR_HOURS_SECONDS);
  const h = String(Math.floor(capped / 3600)).padStart(2, "0");
  const m = String(Math.floor((capped % 3600) / 60)).padStart(2, "0");
  const s = String(capped % 60).padStart(2, "0");
  return `${h}:${m}:${s}`;
};

const todayStr = () => new Date().toISOString().slice(0, 10);

const StudyCalendar = () => {
  const today = new Date();

  // ---------- Timer ----------
  const [isRunning, setIsRunning] = useState(false);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hitLimit, setHitLimit] = useState(false); // true once 4-hour cap is reached (frozen, not restarting)
  const [stats, setStats] = useState({ totalMinutesAllTime: 0, todayMinutes: 0 });
  const [weekMinutes, setWeekMinutes] = useState(0);
  const [monthMinutes, setMonthMinutes] = useState(0);

  const startTimeRef = useRef(null); // when the current running segment started
  const sessionDateRef = useRef(null); // which calendar day the running segment belongs to
  const intervalRef = useRef(null);

  const fetchAllStats = async () => {
    try {
      const [statsRes, weekRes, monthRes] = await Promise.all([
        axiosInstance.get("/student/study-stats"),
        axiosInstance.get("/student/weekly-stats"),
        axiosInstance.get("/student/monthly-summary", {
          params: { year: today.getFullYear(), month: today.getMonth() + 1 },
        }),
      ]);
      setStats(statsRes.data.data);
      setWeekMinutes(weekRes.data.data.totalMinutes);
      setMonthMinutes(monthRes.data.data.totalMinutes);
    } catch (err) {
      console.error(err);
    }
  };

  // Logs whatever has accumulated in the current running segment to its date, then clears the segment.
  const flushSegment = async () => {
    if (!sessionDateRef.current || !startTimeRef.current) return 0;
    const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);
    const minutes = Math.round(secs / 60);
    if (minutes > 0) {
      try {
        await axiosInstance.post("/student/study-session", { minutes, date: sessionDateRef.current });
      } catch (err) {
        toast.error("Failed to save study session");
      }
    }
    return secs;
  };

  const handleStart = () => {
    startTimeRef.current = Date.now();
    sessionDateRef.current = todayStr();
    setElapsedSeconds(0);
    setHitLimit(false);
    setIsRunning(true);

    intervalRef.current = setInterval(async () => {
      const secs = Math.floor((Date.now() - startTimeRef.current) / 1000);

      // Midnight rollover: if the date changed while running, log the old day's
      // portion and seamlessly continue counting fresh for the new day.
      const currentDate = todayStr();
      if (currentDate !== sessionDateRef.current) {
        await flushSegment();
        sessionDateRef.current = currentDate;
        startTimeRef.current = Date.now();
        setElapsedSeconds(0);
        fetchAllStats();
        fetchRecentDays();
        fetchStreak();
        fetchCalendar();
        return;
      }

      setElapsedSeconds(secs);

      // Hard stop at 4 hours — freezes the display, does NOT restart on its own.
      if (secs >= FOUR_HOURS_SECONDS) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setIsRunning(false);
        setHitLimit(true);
        toast("4-hour limit reached — timer stopped", { icon: "⏰" });
        await flushSegment();
        startTimeRef.current = null;
        sessionDateRef.current = null;
        fetchAllStats();
        fetchRecentDays();
        fetchStreak();
        fetchCalendar();
      }
    }, 1000);
  };

  const handleStop = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    const minutes = Math.round(elapsedSeconds / 60);
    await flushSegment();
    startTimeRef.current = null;
    sessionDateRef.current = null;
    if (minutes > 0) toast.success(`Logged ${minutes} minute(s) of study time`);
    setElapsedSeconds(0);
    setHitLimit(false);
    fetchAllStats();
    fetchRecentDays();
    fetchStreak();
    fetchCalendar();
  };

  // Reset just clears the on-screen counter WITHOUT saving anything — for when you
  // want to discard the current running segment and start counting from zero again.
  const handleReset = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setIsRunning(false);
    setElapsedSeconds(0);
    setHitLimit(false);
    startTimeRef.current = null;
    sessionDateRef.current = null;
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // ---------- Consistency strip (last 30 days) + streak ----------
  const [recentDays, setRecentDays] = useState([]);
  const [streak, setStreak] = useState(0);
  const [resettingStreak, setResettingStreak] = useState(false);

  const fetchRecentDays = async () => {
    try {
      const { data } = await axiosInstance.get("/student/recent-days", { params: { days: 30 } });
      setRecentDays(data.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchStreak = async () => {
    try {
      const { data } = await axiosInstance.get("/student/streak");
      setStreak(data.data.currentStreak);
    } catch (err) {
      console.error(err);
    }
  };

  const handleResetStreak = async () => {
    if (!window.confirm("Reset your consistency streak? It will start counting fresh from today.")) return;
    setResettingStreak(true);
    try {
      await axiosInstance.post("/student/streak/reset");
      toast.success("Streak reset — good luck on your new challenge!");
      fetchStreak();
    } catch (err) {
      toast.error("Failed to reset streak");
    } finally {
      setResettingStreak(false);
    }
  };

  // ---------- Month calendar + todos ----------
  const [year, setYear] = useState(today.getFullYear());
  const [month, setMonth] = useState(today.getMonth() + 1);
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState(null);
  const [todos, setTodos] = useState([]);
  const [newTodo, setNewTodo] = useState("");

  const fetchCalendar = async () => {
    setLoading(true);
    try {
      const { data } = await axiosInstance.get("/student/calendar", { params: { year, month } });
      setLogs(data.data);
    } catch (err) {
      toast.error("Failed to load calendar");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAllStats();
    fetchRecentDays();
    fetchStreak();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    fetchCalendar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [year, month]);

  const changeMonth = (delta) => {
    let newMonth = month + delta;
    let newYear = year;
    if (newMonth > 12) {
      newMonth = 1;
      newYear++;
    } else if (newMonth < 1) {
      newMonth = 12;
      newYear--;
    }
    setMonth(newMonth);
    setYear(newYear);
    setSelectedDate(null);
  };

  const logForDay = (day) => {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    return logs.find((l) => l.date === dateStr);
  };

  const daysInMonth = new Date(year, month, 0).getDate();
  const firstWeekday = new Date(year, month - 1, 1).getDay();

  const openDay = async (day) => {
    const dateStr = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
    setSelectedDate(dateStr);

    // Only TODAY can be marked as studied by clicking — past days can't be
    // retroactively turned green, and future days obviously haven't happened yet.
    if (dateStr === todayStr()) {
      try {
        await axiosInstance.post(`/student/mark-day/${dateStr}`);
        fetchCalendar();
        fetchRecentDays();
        fetchStreak();
      } catch (err) {
        // non-fatal — todo panel still opens even if marking fails
      }
    }

    try {
      const { data } = await axiosInstance.get(`/student/todos/${dateStr}`);
      setTodos(data.data);
    } catch (err) {
      setTodos([]);
    }
  };

  const handleAddTodo = async () => {
    if (!newTodo.trim() || !selectedDate) return;
    try {
      const { data } = await axiosInstance.post(`/student/todos/${selectedDate}`, { text: newTodo });
      setTodos(data.data);
      setNewTodo("");
    } catch (err) {
      toast.error("Failed to add todo");
    }
  };

  const handleToggleTodo = async (todoId) => {
    try {
      const { data } = await axiosInstance.put(`/student/todos/${selectedDate}/${todoId}`);
      setTodos(data.data);
    } catch (err) {
      toast.error("Failed to update todo");
    }
  };

  const handleDeleteTodo = async (todoId) => {
    try {
      const { data } = await axiosInstance.delete(`/student/todos/${selectedDate}/${todoId}`);
      setTodos(data.data);
    } catch (err) {
      toast.error("Failed to delete todo");
    }
  };

  const hrs = (mins) => Math.round((mins / 60) * 10) / 10;

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-3xl space-y-6 p-6">
        {/* Timer */}
        <div className="rounded-xl bg-white p-6 text-center shadow-sm">
          <h3 className="mb-3 text-sm font-medium text-gray-500">📖 Study Timer</h3>
          <div className="mb-4 font-mono text-5xl font-bold tracking-wider text-gray-800">
            {formatDuration(elapsedSeconds)}
          </div>

          <div className="flex items-center justify-center gap-3">
            {!isRunning ? (
              <button
                onClick={handleStart}
                className="rounded-full bg-primary px-8 py-2.5 font-medium text-white hover:bg-blue-700"
              >
                ▶ Start
              </button>
            ) : (
              <button
                onClick={handleStop}
                className="rounded-full bg-red-500 px-8 py-2.5 font-medium text-white hover:bg-red-600"
              >
                ■ Stop
              </button>
            )}
            <button
              onClick={handleReset}
              disabled={elapsedSeconds === 0 && !isRunning}
              className="rounded-full bg-gray-100 px-5 py-2.5 text-sm font-medium text-gray-600 hover:bg-gray-200 disabled:opacity-50"
            >
              ↺ Reset
            </button>
          </div>

          {hitLimit && (
            <p className="mt-3 text-xs font-medium text-orange-600">
              4-hour limit reached and saved. Press Start to begin a new session.
            </p>
          )}

          <div className="mt-4 grid grid-cols-4 gap-2 text-xs text-gray-500">
            <div>
              Today
              <div className="text-sm font-semibold text-gray-700">{hrs(stats.todayMinutes)}h</div>
            </div>
            <div>
              This Week
              <div className="text-sm font-semibold text-gray-700">{hrs(weekMinutes)}h</div>
            </div>
            <div>
              This Month
              <div className="text-sm font-semibold text-gray-700">{hrs(monthMinutes)}h</div>
            </div>
            <div>
              All-time
              <div className="text-sm font-semibold text-gray-700">{hrs(stats.totalMinutesAllTime)}h</div>
            </div>
          </div>
          <p className="mt-3 text-[11px] text-gray-400">
            Auto-stops after 4 continuous hours · resets automatically at midnight
          </p>
        </div>

        {/* Consistency strip */}
        <div className="rounded-xl bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <h3 className="font-semibold">🔥 Consistency — last 30 days</h3>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">
                Current streak: <strong className="text-primary">{streak} day(s)</strong>
              </span>
              <button
                onClick={handleResetStreak}
                disabled={resettingStreak}
                className="rounded-md bg-gray-100 px-3 py-1 text-xs text-gray-600 hover:bg-gray-200 disabled:opacity-60"
              >
                {resettingStreak ? "..." : "Reset Challenge"}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {recentDays.map((d) => (
              <div
                key={d.date}
                title={d.date}
                className={`h-5 w-5 rounded-sm ${d.studied ? "bg-green-400" : "bg-gray-200"}`}
              />
            ))}
          </div>
          <p className="mt-2 text-xs text-gray-400">
            Fills green automatically when you log study time or open today's cell. Streak keeps growing until you reset it.
          </p>
        </div>

        {/* Month calendar */}
        <div className="flex items-center justify-between">
          <button onClick={() => changeMonth(-1)} className="rounded-md bg-white px-3 py-1.5 text-sm shadow-sm hover:bg-gray-50">
            ← Prev
          </button>
          <h2 className="text-lg font-semibold">
            {monthNames[month - 1]} {year}
          </h2>
          <button onClick={() => changeMonth(1)} className="rounded-md bg-white px-3 py-1.5 text-sm shadow-sm hover:bg-gray-50">
            Next →
          </button>
        </div>

        {loading ? (
          <p className="text-gray-500">Loading...</p>
        ) : (
          <div className="rounded-xl bg-white p-4 shadow-sm">
            <div className="mb-2 grid grid-cols-7 gap-2 text-center text-xs font-semibold text-gray-500">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2">
              {Array.from({ length: firstWeekday }).map((_, i) => (
                <div key={`empty-${i}`} />
              ))}
              {Array.from({ length: daysInMonth }, (_, i) => i + 1).map((day) => {
                const log = logForDay(day);
                const isToday =
                  day === today.getDate() && month === today.getMonth() + 1 && year === today.getFullYear();
                return (
                  <button
                    key={day}
                    onClick={() => openDay(day)}
                    className={`flex h-14 flex-col items-center justify-center rounded-md border text-sm transition ${
                      log?.studied
                        ? "border-green-300 bg-green-100 text-green-800"
                        : "border-gray-200 bg-gray-50 text-gray-600"
                    } ${isToday ? "ring-2 ring-primary" : ""}`}
                  >
                    <span className="font-medium">{day}</span>
                    {log?.studied && (
                      <span className="text-[10px]">{hrs(log.minutesStudied)}h</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Todo panel for selected day */}
        {selectedDate && (
          <div className="rounded-xl bg-white p-5 shadow-sm">
            <h3 className="mb-3 font-semibold">To-do — {selectedDate}</h3>
            <div className="mb-3 flex gap-2">
              <input
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTodo()}
                placeholder="Add a task for this day..."
                className="flex-1 rounded-md border border-gray-300 px-3 py-2 text-sm"
              />
              <button
                onClick={handleAddTodo}
                className="rounded-md bg-primary px-4 py-2 text-sm text-white hover:bg-blue-700"
              >
                Add
              </button>
            </div>
            {todos.length === 0 ? (
              <p className="text-sm text-gray-500">No tasks yet for this day.</p>
            ) : (
              <ul className="space-y-2">
                {todos.map((t) => (
                  <li key={t._id} className="flex items-center justify-between rounded-md bg-gray-50 px-3 py-2 text-sm">
                    <label className="flex items-center gap-2">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => handleToggleTodo(t._id)}
                        className="accent-primary"
                      />
                      <span className={t.done ? "text-gray-400 line-through" : "text-gray-700"}>{t.text}</span>
                    </label>
                    <button onClick={() => handleDeleteTodo(t._id)} className="text-red-500 hover:text-red-700">
                      ✕
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default StudyCalendar;
