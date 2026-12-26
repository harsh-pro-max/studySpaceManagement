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

  // ---------- Timer State & Persistence ----------
  const [timerState, setTimerState] = useState("stopped"); // "stopped" | "running" | "paused"
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [hitLimit, setHitLimit] = useState(false);
  const [timerLayout, setTimerLayout] = useState("classic"); // "classic" | "slim" | "fullscreen"
  const [stats, setStats] = useState({ totalMinutesAllTime: 0, todayMinutes: 0 });
  const [weekMinutes, setWeekMinutes] = useState(0);
  const [monthMinutes, setMonthMinutes] = useState(0);

  const startTimeRef = useRef(null);
  const accumulatedSecondsRef = useRef(0);
  const sessionDateRef = useRef(null);
  const intervalRef = useRef(null);

  // Load saved timer state from localStorage on mount
  useEffect(() => {
    const savedState = localStorage.getItem("studyspace_timer_state");
    const savedElapsed = localStorage.getItem("studyspace_timer_elapsed");
    const savedStart = localStorage.getItem("studyspace_timer_start");
    const savedDate = localStorage.getItem("studyspace_timer_date");

    if (savedState && savedState !== "stopped") {
      const dateNow = todayStr();
      if (savedDate && savedDate !== dateNow) {
        localStorage.removeItem("studyspace_timer_state");
        localStorage.removeItem("studyspace_timer_elapsed");
        localStorage.removeItem("studyspace_timer_start");
        localStorage.removeItem("studyspace_timer_date");
      } else {
        sessionDateRef.current = savedDate || dateNow;
        accumulatedSecondsRef.current = Number(savedElapsed) || 0;

        if (savedState === "running") {
          startTimeRef.current = Number(savedStart) || Date.now();
          const diff = Math.floor((Date.now() - startTimeRef.current) / 1000);
          const total = accumulatedSecondsRef.current + diff;
          if (total >= FOUR_HOURS_SECONDS) {
            setElapsedSeconds(FOUR_HOURS_SECONDS);
            setHitLimit(true);
            setTimerState("stopped");
            localStorage.clear();
          } else {
            setElapsedSeconds(total);
            setTimerState("running");
            startInterval();
          }
        } else if (savedState === "paused") {
          setElapsedSeconds(accumulatedSecondsRef.current);
          setTimerState("paused");
        }
      }
    }
  }, []);

  const saveTimerLocalStorage = (state, elapsed, start, date) => {
    localStorage.setItem("studyspace_timer_state", state);
    localStorage.setItem("studyspace_timer_elapsed", elapsed);
    localStorage.setItem("studyspace_timer_start", start || "");
    localStorage.setItem("studyspace_timer_date", date || "");
  };

  const clearTimerLocalStorage = () => {
    localStorage.removeItem("studyspace_timer_state");
    localStorage.removeItem("studyspace_timer_elapsed");
    localStorage.removeItem("studyspace_timer_start");
    localStorage.removeItem("studyspace_timer_date");
  };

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

  const flushSegment = async (secondsToLog) => {
    const minutes = Math.round(secondsToLog / 60);
    const dateToLog = sessionDateRef.current || todayStr();
    if (minutes > 0) {
      try {
        await axiosInstance.post("/student/study-session", { minutes, date: dateToLog });
      } catch (err) {
        toast.error("Failed to save study session");
      }
    }
  };

  const startInterval = () => {
    if (intervalRef.current) clearInterval(intervalRef.current);

    intervalRef.current = setInterval(async () => {
      const currentDiff = Math.floor((Date.now() - startTimeRef.current) / 1000);
      const totalSecs = accumulatedSecondsRef.current + currentDiff;

      const currentDate = todayStr();
      if (currentDate !== sessionDateRef.current) {
        await flushSegment(totalSecs);
        sessionDateRef.current = currentDate;
        startTimeRef.current = Date.now();
        accumulatedSecondsRef.current = 0;
        setElapsedSeconds(0);
        fetchAllStats();
        fetchRecentDays();
        fetchStreak();
        fetchCalendar();
        return;
      }

      setElapsedSeconds(totalSecs);
      saveTimerLocalStorage("running", accumulatedSecondsRef.current, startTimeRef.current, sessionDateRef.current);

      if (totalSecs >= FOUR_HOURS_SECONDS) {
        clearInterval(intervalRef.current);
        intervalRef.current = null;
        setTimerState("stopped");
        setHitLimit(true);
        toast("4-hour limit reached — timer stopped & saved", { icon: "⏰" });
        await flushSegment(FOUR_HOURS_SECONDS);
        clearTimerLocalStorage();
        accumulatedSecondsRef.current = 0;
        startTimeRef.current = null;
        sessionDateRef.current = null;
        setElapsedSeconds(0);
        fetchAllStats();
        fetchRecentDays();
        fetchStreak();
        fetchCalendar();
      }
    }, 1000);
  };

  const handleStart = () => {
    startTimeRef.current = Date.now();
    sessionDateRef.current = todayStr();
    accumulatedSecondsRef.current = 0;
    setElapsedSeconds(0);
    setHitLimit(false);
    setTimerState("running");
    saveTimerLocalStorage("running", 0, startTimeRef.current, sessionDateRef.current);
    startInterval();
  };

  const handlePause = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const currentDiff = startTimeRef.current ? Math.floor((Date.now() - startTimeRef.current) / 1000) : 0;
    accumulatedSecondsRef.current += currentDiff;
    startTimeRef.current = null;
    setTimerState("paused");
    saveTimerLocalStorage("paused", accumulatedSecondsRef.current, null, sessionDateRef.current);
    toast("Timer paused", { icon: "⏸️" });
  };

  const handleResume = () => {
    startTimeRef.current = Date.now();
    setTimerState("running");
    saveTimerLocalStorage("running", accumulatedSecondsRef.current, startTimeRef.current, sessionDateRef.current);
    startInterval();
    toast("Timer resumed", { icon: "▶️" });
  };

  const handleStop = async () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    const currentDiff = startTimeRef.current ? Math.floor((Date.now() - startTimeRef.current) / 1000) : 0;
    const totalSecs = accumulatedSecondsRef.current + currentDiff;
    const minutes = Math.round(totalSecs / 60);

    setTimerState("stopped");
    await flushSegment(totalSecs);
    clearTimerLocalStorage();

    accumulatedSecondsRef.current = 0;
    startTimeRef.current = null;
    sessionDateRef.current = null;
    if (minutes > 0) toast.success(`Successfully saved ${minutes} minute(s) of study time!`);
    setElapsedSeconds(0);
    setHitLimit(false);
    setTimerLayout("classic");

    fetchAllStats();
    fetchRecentDays();
    fetchStreak();
    fetchCalendar();
  };

  const handleReset = () => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
    setTimerState("stopped");
    setElapsedSeconds(0);
    setHitLimit(false);
    accumulatedSecondsRef.current = 0;
    startTimeRef.current = null;
    sessionDateRef.current = null;
    clearTimerLocalStorage();
    toast("Timer reset", { icon: "🔄" });
  };

  useEffect(() => {
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, []);

  // ---------- Consistency strip & calendar ----------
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
  }, []);

  useEffect(() => {
    fetchCalendar();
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

    if (dateStr === todayStr()) {
      try {
        await axiosInstance.post(`/student/mark-day/${dateStr}`);
        fetchCalendar();
        fetchRecentDays();
        fetchStreak();
      } catch (err) {}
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

  // Render timer action buttons helper
  const renderTimerButtons = (isCompact = false) => (
    <div className={`flex items-center justify-center gap-2 ${isCompact ? "scale-90" : ""}`}>
      {timerState === "stopped" && (
        <button
          onClick={handleStart}
          className="rounded-xl bg-indigo-600 px-6 py-2.5 text-xs font-bold text-white shadow-md shadow-indigo-200 transition hover:bg-indigo-700 active:scale-95"
        >
          ▶ Start
        </button>
      )}

      {timerState === "running" && (
        <>
          <button
            onClick={handlePause}
            className="rounded-xl bg-amber-500 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-amber-200 transition hover:bg-amber-600 active:scale-95"
          >
            ⏸ Pause
          </button>
          <button
            onClick={handleStop}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-200 transition hover:bg-rose-700 active:scale-95"
          >
            ■ Stop & Save
          </button>
        </>
      )}

      {timerState === "paused" && (
        <>
          <button
            onClick={handleResume}
            className="rounded-xl bg-emerald-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-emerald-200 transition hover:bg-emerald-700 active:scale-95"
          >
            ▶ Resume
          </button>
          <button
            onClick={handleStop}
            className="rounded-xl bg-rose-600 px-5 py-2.5 text-xs font-bold text-white shadow-md shadow-rose-200 transition hover:bg-rose-700 active:scale-95"
          >
            ■ Stop & Save
          </button>
        </>
      )}

      <button
        onClick={handleReset}
        disabled={elapsedSeconds === 0}
        className="rounded-xl bg-gray-100 px-4 py-2.5 text-xs font-semibold text-gray-600 hover:bg-gray-200 disabled:opacity-40 transition"
      >
        ↺ Reset
      </button>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      <div className="mx-auto max-w-3xl space-y-6 p-6">

        {/* Layout Switcher Bar */}
        <div className="flex items-center justify-between rounded-2xl bg-white p-3 shadow-sm border border-gray-100">
          <span className="text-xs font-bold uppercase tracking-wider text-gray-400 pl-2">Timer Layout:</span>
          <div className="flex gap-1.5">
            <button
              onClick={() => setTimerLayout("classic")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                timerLayout === "classic" ? "bg-indigo-600 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              📖 Classic Card (Mota)
            </button>
            <button
              onClick={() => setTimerLayout("slim")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                timerLayout === "slim" ? "bg-indigo-600 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              📏 Slim Bar (Patla)
            </button>
            <button
              onClick={() => setTimerLayout("fullscreen")}
              className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                timerLayout === "fullscreen" ? "bg-indigo-600 text-white shadow-sm" : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              🖥️ Fullscreen Mode
            </button>
          </div>
        </div>

        {/* 1. CLASSIC CARD LAYOUT (Mota) */}
        {timerLayout === "classic" && (
          <div className="rounded-2xl bg-white p-8 text-center shadow-sm border border-gray-100 relative overflow-hidden">
            <div className="absolute top-0 right-0 -mr-10 -mt-10 h-32 w-32 rounded-full bg-indigo-50 blur-xl pointer-events-none" />

            <div className="flex items-center justify-center gap-2 mb-2">
              <span className="text-xl">📖</span>
              <h3 className="text-sm font-bold uppercase tracking-wider text-gray-500">Advanced Study Timer (Classic View)</h3>
            </div>

            <div className="my-6 font-mono text-6xl font-black tracking-wider text-slate-800 drop-shadow-sm">
              {formatDuration(elapsedSeconds)}
            </div>

            {renderTimerButtons(false)}

            {timerState === "paused" && (
              <p className="mt-3 text-xs font-semibold text-amber-600 animate-pulse">
                Timer is paused. Click Resume to continue tracking from where you left off.
              </p>
            )}

            {hitLimit && (
              <p className="mt-3 text-xs font-semibold text-rose-600">
                4-hour continuous limit reached and saved automatically. Press Start to begin a new session.
              </p>
            )}

            <div className="mt-8 grid grid-cols-4 gap-3 border-t border-gray-100 pt-6 text-xs text-gray-500">
              <div className="bg-gray-50 p-3 rounded-xl">
                Today
                <div className="text-base font-bold text-gray-900 mt-0.5">{hrs(stats.todayMinutes)}h</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl">
                This Week
                <div className="text-base font-bold text-gray-900 mt-0.5">{hrs(weekMinutes)}h</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl">
                This Month
                <div className="text-base font-bold text-gray-900 mt-0.5">{hrs(monthMinutes)}h</div>
              </div>
              <div className="bg-gray-50 p-3 rounded-xl">
                All-time
                <div className="text-base font-bold text-gray-900 mt-0.5">{hrs(stats.totalMinutesAllTime)}h</div>
              </div>
            </div>
          </div>
        )}

        {/* 2. SLIM BAR LAYOUT (Patla) */}
        {timerLayout === "slim" && (
          <div className="rounded-2xl bg-white p-4 shadow-sm border border-gray-100 flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 text-lg">
                ⏱️
              </span>
              <div>
                <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">Slim Timer View</span>
                <div className="font-mono text-3xl font-black text-slate-800">
                  {formatDuration(elapsedSeconds)}
                </div>
              </div>
            </div>

            {renderTimerButtons(true)}
          </div>
        )}

        {/* 3. FULLSCREEN IMMERSIVE TIMER (Modal View) */}
        {timerLayout === "fullscreen" && (
          <div className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-slate-950 text-white p-6 animate-fade-in">
            <button
              onClick={() => setTimerLayout("classic")}
              className="absolute top-6 right-6 rounded-full bg-white/10 px-5 py-2 text-xs font-bold uppercase tracking-widest text-white hover:bg-white/20 transition"
            >
              ✕ Exit Fullscreen
            </button>

            <div className="text-center space-y-8 max-w-2xl w-full">
              <span className="inline-block rounded-full bg-indigo-500/20 border border-indigo-400/30 px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-indigo-300">
                Immersive Study Focus Mode
              </span>

              <div className="font-mono text-8xl sm:text-9xl font-black tracking-widest text-white drop-shadow-2xl">
                {formatDuration(elapsedSeconds)}
              </div>

              <div className="flex justify-center gap-4 pt-4">
                {renderTimerButtons(false)}
              </div>

              {timerState === "paused" && (
                <p className="text-sm font-semibold text-amber-400 animate-pulse">
                  Timer is paused. Click Resume to continue.
                </p>
              )}
            </div>
          </div>
        )}

        {/* Consistency strip */}
        <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="font-bold text-slate-800">🔥 Consistency — last 30 days</h3>
            <div className="flex items-center gap-3">
              <span className="text-sm text-gray-600">
                Current streak: <strong className="text-indigo-600">{streak} day(s)</strong>
              </span>
              <button
                onClick={handleResetStreak}
                disabled={resettingStreak}
                className="rounded-lg bg-gray-100 px-3 py-1.5 text-xs font-semibold text-gray-600 hover:bg-gray-200 disabled:opacity-60 transition"
              >
                {resettingStreak ? "..." : "Reset Challenge"}
              </button>
            </div>
          </div>
          <div className="flex flex-wrap gap-2">
            {recentDays.map((d) => (
              <div
                key={d.date}
                title={d.date}
                className={`h-6 w-6 rounded-md transition-transform hover:scale-110 ${d.studied ? "bg-emerald-500 shadow-sm shadow-emerald-200" : "bg-gray-100 border border-gray-200"}`}
              />
            ))}
          </div>
        </div>

        {/* Month calendar */}
        <div className="flex items-center justify-between px-2">
          <button onClick={() => changeMonth(-1)} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-sm border border-gray-200 hover:bg-gray-50 transition">
            ← Prev Month
          </button>
          <h2 className="text-lg font-bold text-slate-800">
            {monthNames[month - 1]} {year}
          </h2>
          <button onClick={() => changeMonth(1)} className="rounded-xl bg-white px-4 py-2 text-sm font-semibold shadow-sm border border-gray-200 hover:bg-gray-50 transition">
            Next Month →
          </button>
        </div>

        {loading ? (
          <div className="py-12 text-center text-gray-400">Loading calendar...</div>
        ) : (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <div className="mb-3 grid grid-cols-7 gap-2 text-center text-xs font-bold uppercase tracking-wider text-gray-400">
              {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>
            <div className="grid grid-cols-7 gap-2.5">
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
                    className={`flex h-16 flex-col items-center justify-center rounded-xl border text-sm transition-all hover:scale-[1.02] ${
                      log?.studied
                        ? "border-emerald-300 bg-emerald-50 text-emerald-900 shadow-sm"
                        : "border-gray-200/80 bg-gray-50/50 text-gray-600 hover:bg-gray-100"
                    } ${isToday ? "ring-2 ring-indigo-600 font-bold border-transparent" : ""}`}
                  >
                    <span className="font-bold">{day}</span>
                    {log?.studied && (
                      <span className="text-[11px] font-semibold text-emerald-600 mt-0.5">{hrs(log.minutesStudied)}h</span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Todo panel for selected day */}
        {selectedDate && (
          <div className="rounded-2xl bg-white p-6 shadow-sm border border-gray-100">
            <h3 className="mb-4 font-bold text-slate-800">📝 Tasks & To-do — {selectedDate}</h3>
            <div className="mb-4 flex gap-2">
              <input
                value={newTodo}
                onChange={(e) => setNewTodo(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTodo()}
                placeholder="Add a study task for this day..."
                className="flex-1 rounded-xl border border-gray-200 bg-gray-50 px-4 py-2.5 text-sm focus:bg-white focus:border-indigo-600 focus:outline-none transition"
              />
              <button
                onClick={handleAddTodo}
                className="rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-bold text-white shadow-md hover:bg-indigo-700 transition"
              >
                Add
              </button>
            </div>
            {todos.length === 0 ? (
              <p className="text-sm text-gray-400 text-center py-4">No tasks yet for this day.</p>
            ) : (
              <ul className="space-y-2.5">
                {todos.map((t) => (
                  <li key={t._id} className="flex items-center justify-between rounded-xl bg-gray-50 px-4 py-3 text-sm border border-gray-100">
                    <label className="flex items-center gap-3 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={t.done}
                        onChange={() => handleToggleTodo(t._id)}
                        className="h-4 w-4 rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
                      />
                      <span className={t.done ? "text-gray-400 line-through font-medium" : "text-gray-700 font-medium"}>{t.text}</span>
                    </label>
                    <button onClick={() => handleDeleteTodo(t._id)} className="text-gray-400 hover:text-rose-600 transition">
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
