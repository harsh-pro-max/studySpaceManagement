import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Footer from "../components/Footer";

const REQUEST_TIMEOUT_MS = 60000; // give up after 60s so the page never hangs forever

/* ---------- Small helpers (design only, no data changes) ---------- */

// Cloudinary can resize + compress on the fly. Adding f_auto,q_auto,w_xxx to the URL
// makes big photos load much faster. Non-Cloudinary URLs are returned unchanged.
const optimizeImage = (url, width = 1600) => {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
};

// Decorative "books on a shelf" strip used at the bottom of the hero
const SPINES = [
  { h: 54, c: "bg-indigo-400" },
  { h: 84, c: "bg-sky-400" },
  { h: 68, c: "bg-amber-300" },
  { h: 102, c: "bg-rose-400" },
  { h: 76, c: "bg-emerald-400" },
  { h: 92, c: "bg-violet-400" },
  { h: 60, c: "bg-amber-400" },
  { h: 110, c: "bg-indigo-300" },
  { h: 72, c: "bg-sky-300" },
  { h: 88, c: "bg-rose-300" },
  { h: 64, c: "bg-emerald-300" },
  { h: 98, c: "bg-violet-300" },
  { h: 80, c: "bg-amber-300" },
  { h: 58, c: "bg-indigo-400" },
  { h: 94, c: "bg-sky-400" },
  { h: 70, c: "bg-rose-400" },
  { h: 106, c: "bg-emerald-400" },
  { h: 78, c: "bg-violet-400" },
  { h: 62, c: "bg-amber-400" },
  { h: 90, c: "bg-indigo-300" },
  { h: 74, c: "bg-sky-300" },
  { h: 100, c: "bg-rose-300" },
  { h: 66, c: "bg-emerald-300" },
  { h: 86, c: "bg-violet-300" },
];

const BookShelf = () => (
  <div aria-hidden="true" className="absolute inset-x-0 bottom-0">
    <div className="mx-auto flex max-w-6xl items-end gap-1 overflow-hidden px-6">
      {SPINES.map((b, i) => (
        <div
          key={i}
          className={`w-4 shrink-0 rounded-t-sm sm:w-5 ${b.c} ${i > 11 ? "hidden md:block" : ""}`}
          style={{ height: b.h }}
        />
      ))}
    </div>
    <div className="h-3 bg-indigo-950/60" />
  </div>
);

const Spinner = ({ className = "h-10 w-10" }) => (
  <div
    role="status"
    aria-label="Loading"
    className={`${className} animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600`}
  />
);

// Placeholder card shown while the leaderboard is still loading
const LeaderSkeleton = () => (
  <div className="animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
    <div className="mb-5 flex items-center gap-3">
      <div className="h-10 w-10 rounded-xl bg-slate-200" />
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-slate-200" />
        <div className="h-2.5 w-20 rounded bg-slate-100" />
      </div>
    </div>
    <div className="space-y-4">
      {[0, 1, 2].map((i) => (
        <div key={i} className="space-y-2">
          <div className="h-3 w-full rounded bg-slate-100" />
          <div className="h-2 w-full rounded-full bg-slate-100" />
        </div>
      ))}
    </div>
  </div>
);

const CheckIcon = () => (
  <svg viewBox="0 0 20 20" fill="currentColor" className="h-4 w-4" aria-hidden="true">
    <path
      fillRule="evenodd"
      d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z"
      clipRule="evenodd"
    />
  </svg>
);

const ChevronIcon = ({ dir = "right" }) => (
  <svg
    viewBox="0 0 20 20"
    fill="currentColor"
    className={`h-5 w-5 ${dir === "left" ? "rotate-180" : ""}`}
    aria-hidden="true"
  >
    <path
      fillRule="evenodd"
      d="M7.3 4.3a1 1 0 011.4 0l5 5a1 1 0 010 1.4l-5 5a1 1 0 01-1.4-1.4L11.6 10 7.3 5.7a1 1 0 010-1.4z"
      clipRule="evenodd"
    />
  </svg>
);

const medal = (i) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`);

// One leaderboard card (used for both daily and monthly)
const LeaderCard = ({ icon, title, subtitle, list, emptyText }) => {
  const max = Math.max(...(list || []).map((s) => Number(s.totalHours) || 0), 0);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl">
          {icon}
        </span>
        <div>
          <h4 className="font-semibold text-slate-900">{title}</h4>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>

      {!list || list.length === 0 ? (
        <p className="text-sm text-slate-500">{emptyText}</p>
      ) : (
        <ol className="space-y-4">
          {list.map((s, i) => {
            const hours = Number(s.totalHours) || 0;
            const width = max > 0 ? Math.max((hours / max) * 100, 6) : 6;
            return (
              <li key={i}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className={`flex items-center gap-2 ${i === 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                    <span className="w-6 text-center">{medal(i)}</span>
                    {s.name}
                  </span>
                  <span className="font-semibold text-indigo-700">{s.totalHours}h</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div
                    className={`h-full rounded-full ${i === 0 ? "bg-amber-400" : "bg-indigo-500"}`}
                    style={{ width: `${width}%` }}
                  />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};

/* ---------- Page ---------- */

const Home = () => {
  const [content, setContent] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true); // only blocks on the MAIN content
  const [leaderboardLoading, setLeaderboardLoading] = useState(true); // loads in background
  const [error, setError] = useState(false);
  const [slide, setSlide] = useState(0);
  const { user, isAuthenticated, isCheckingAuth } = useSelector((state) => state.auth);

  // Main page content with automatic retry (handles Render free-tier cold start / sleep wakeup)
  const loadContent = useCallback(async (retries = 3, delay = 3000) => {
    setLoading(true);
    setError(false);
    for (let attempt = 1; attempt <= retries; attempt++) {
      try {
        const res = await axiosInstance.get("/content", { timeout: REQUEST_TIMEOUT_MS });
        setContent(res.data.data);
        setLoading(false);
        return;
      } catch (err) {
        console.error(`Attempt ${attempt} failed:`, err);
        if (attempt === retries) {
          setError(true);
          setLoading(false);
        } else {
          await new Promise((resolve) => setTimeout(resolve, delay));
        }
      }
    }
  }, []);

  // Leaderboard — fetched in parallel but does NOT block the page; skeleton shows meanwhile
  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await axiosInstance.get("/content/leaderboard", { timeout: REQUEST_TIMEOUT_MS });
      setLeaderboard(res.data.data);
    } catch (err) {
      console.error(err);
    } finally {
      setLeaderboardLoading(false);
    }
  }, []);

  useEffect(() => {
    loadContent();
    loadLeaderboard();
  }, [loadContent, loadLeaderboard]);

  const galleryImages = content?.galleryImages || [];

  // Auto-advance gallery slideshow with smooth interval
  useEffect(() => {
    if (galleryImages.length <= 1) return;
    const interval = setInterval(() => {
      setSlide((prev) => (prev + 1) % galleryImages.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [galleryImages.length]);

  // Full-screen spinner only until the main content arrives
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 text-slate-500">
        <Spinner />
        <p className="text-sm">Loading Study Space...</p>
      </div>
    );
  }

  // Timed out / server unreachable — give the user a way out instead of hanging forever
  if (error || !content) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center">
        <span className="text-4xl">😕</span>
        <p className="text-slate-700">Couldn't load the page. Please check your connection and try again.</p>
        <button
          onClick={() => {
            loadContent();
            loadLeaderboard();
          }}
          className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
        >
          Retry
        </button>
      </div>
    );
  }

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
  const features = content?.features || [];
  const notices = content?.notices || [];
  const about = content?.aboutText || "";
  const libraryName = content?.libraryName || "Study Space";
  const tagline = content?.tagline || "A quiet, affordable place to study — with Wi-Fi and a seat that's yours.";

  const hasLeaderboardData =
    leaderboard && (leaderboard.dailyTop?.length > 0 || leaderboard.monthlyTop?.length > 0);
  // Show the section while loading (skeleton) OR once it has real data
  const showLeaderboard = content?.showLeaderboard && (leaderboardLoading || hasLeaderboardData);

  const hasContact = content?.contactAddress || content?.contactPhone;

  const goPrev = () => setSlide((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
  const goNext = () => setSlide((prev) => (prev + 1) % galleryImages.length);

  const focusRing =
    "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2";

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      {/* Header */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-lg shadow-sm">
              📚
            </span>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">{libraryName}</h1>
          </div>

          {isCheckingAuth ? (
            <div className="h-9 w-32 animate-pulse rounded-lg bg-slate-200" />
          ) : isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-600 sm:inline">
                Welcome, <span className="font-medium text-slate-900">{user?.firstName}</span>
              </span>
              <Link
                to={dashboardPath}
                className={`rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusRing}`}
              >
                Go to Dashboard
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link
                to="/login"
                className={`rounded-lg px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 ${focusRing}`}
              >
                Staff login
              </Link>
              <Link
                to="/login"
                className={`rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusRing}`}
              >
                Student login
              </Link>
            </div>
          )}
        </div>
      </header>

      {/* 1. GALLERY SECTION — PURE SMOOTH FADE TRANSITION (NO ZOOM OUT/IN) */}
      {galleryImages.length > 0 && (
        <section className="bg-slate-950 py-8">
          <div className="text-center mb-5 px-6">
            <h3 className="text-3xl font-extrabold tracking-tight text-white">Take a look inside</h3>
          </div>
          <div className="relative w-full bg-slate-900 shadow-2xl group overflow-hidden">
            {/* Fixed Uniform Size Widescreen Container */}
            <div className="relative h-[420px] sm:h-[550px] md:h-[680px] w-full flex items-center justify-center overflow-hidden bg-black">
              {/* Blurred Background Glow from same image */}
              {galleryImages.map((image, i) => (
                <div
                  key={image._id || i}
                  className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ease-in-out ${
                    i === slide ? "opacity-20 blur-xl" : "opacity-0 pointer-events-none"
                  }`}
                  style={{ backgroundImage: `url(${optimizeImage(image.url)})`, backgroundSize: 'cover', backgroundPosition: 'center' }}
                />
              ))}

              {/* Main Image with Pure Fade Transition */}
              {galleryImages.map((image, i) => (
                <img
                  key={image._id || i}
                  src={optimizeImage(image.url)}
                  alt={`Library ${i + 1}`}
                  loading={i === 0 ? "eager" : "lazy"}
                  decoding="async"
                  className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${
                    i === slide ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"
                  }`}
                />
              ))}

              {/* Gradient Overlay for Controls Readability */}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 z-20" />

              {/* Navigation Controls */}
              {galleryImages.length > 1 && (
                <>
                  <button
                    onClick={goPrev}
                    className={`absolute left-6 top-1/2 z-30 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white transition-all duration-300 hover:bg-white hover:text-slate-900 opacity-60 group-hover:opacity-100 shadow-xl border border-white/10 ${focusRing}`}
                    aria-label="Previous photo"
                  >
                    <ChevronIcon dir="left" />
                  </button>
                  <button
                    onClick={goNext}
                    className={`absolute right-6 top-1/2 z-30 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white transition-all duration-300 hover:bg-white hover:text-slate-900 opacity-60 group-hover:opacity-100 shadow-xl border border-white/10 ${focusRing}`}
                    aria-label="Next photo"
                  >
                    <ChevronIcon />
                  </button>

                  {/* Dot Indicators */}
                  <div className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5">
                    {galleryImages.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setSlide(i)}
                        className={`h-2.5 rounded-full transition-all duration-500 ${
                          i === slide ? "w-10 bg-amber-400 shadow-lg" : "w-2.5 bg-white/40 hover:bg-white/70"
                        }`}
                        aria-label={`Go to slide ${i + 1}`}
                      />
                    ))}
                  </div>

                  {/* Slide Counter Badge */}
                  <span className="absolute bottom-5 right-8 z-30 rounded-full bg-black/50 backdrop-blur-md px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white border border-white/20 shadow-lg">
                    {slide + 1} / {galleryImages.length}
                  </span>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      {/* 2. HERO SECTION */}
      <section className="relative overflow-hidden bg-indigo-950 text-white">
        <div className="mx-auto max-w-6xl px-6 pb-44 pt-16 md:pt-24 text-center sm:text-left">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-indigo-100 mx-auto sm:mx-0">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Seats and shifts available
          </p>
          <h2 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl mx-auto sm:mx-0">
            {libraryName}
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-indigo-100 mx-auto sm:mx-0">{tagline}</p>

          <div className="mt-8 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {isCheckingAuth ? (
              <div className="h-12 w-40 animate-pulse rounded-lg bg-white/20" />
            ) : isAuthenticated ? (
              <Link
                to={dashboardPath}
                className={`rounded-lg bg-amber-400 px-6 py-3 font-semibold text-indigo-950 transition hover:bg-amber-300 ${focusRing}`}
              >
                Go to Dashboard
              </Link>
            ) : (
              <Link
                to="/login"
                className={`rounded-lg bg-amber-400 px-6 py-3 font-semibold text-indigo-950 transition hover:bg-amber-300 ${focusRing}`}
              >
                Student login
              </Link>
            )}
            {content?.contactPhone && (
              <a
                href={`tel:${content.contactPhone}`}
                className={`rounded-lg border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10 ${focusRing}`}
              >
                Call {content.contactPhone}
              </a>
            )}
          </div>
        </div>
        <BookShelf />
      </section>

      {/* 3. REST OF THE MAIN SECTIONS */}
      <main className="mx-auto max-w-6xl px-6">
        {/* Notices */}
        {notices.length > 0 && (
          <section className="mt-12" aria-labelledby="notices-heading">
            <div className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 shadow-md">
              <div className="flex items-center gap-3 border-b border-amber-200 bg-amber-100/70 px-6 py-3">
                <span className="text-lg">📢</span>
                <h3 id="notices-heading" className="font-semibold text-amber-900">
                  Notice board
                </h3>
                <span className="ml-auto rounded-full bg-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-900">
                  {notices.length}
                </span>
              </div>
              <ul className="divide-y divide-amber-200/70">
                {notices.map((n) => (
                  <li key={n._id} className="flex items-start gap-3 px-6 py-3.5 text-amber-950 transition hover:bg-amber-100/30">
                    <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-500" />
                    <span className="leading-relaxed">{n.message}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>
        )}

        {/* About */}
        {about && (
          <section className="mt-16 grid gap-6 md:grid-cols-3 md:gap-12 p-8 rounded-3xl bg-white shadow-xl shadow-slate-200/50">
            <div className="text-center md:text-left">
              <h3 className="text-2xl font-black tracking-tight text-slate-900">About us</h3>
              <div className="mt-3 h-1.5 w-12 rounded-full bg-indigo-600 mx-auto md:mx-0" />
            </div>
            <p className="text-lg leading-relaxed text-slate-600 md:col-span-2 text-center md:text-left font-medium">{about}</p>
          </section>
        )}

        {/* Features */}
        {features.length > 0 && (
          <section className="mt-16">
            <div className="mb-6 text-center">
              <h3 className="text-2xl font-bold tracking-tight text-slate-900">What we offer</h3>
              <p className="mt-1 text-sm text-slate-500">Premium facilities for a focused study experience</p>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white px-5 py-5 shadow-sm transition hover:shadow-lg hover:border-indigo-100 group"
                >
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-colors">
                    <CheckIcon />
                  </span>
                  <span className="font-bold text-slate-700 tracking-tight">{f}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Leaderboard — skeleton while loading, real cards once data arrives */}
        {showLeaderboard && (
          <section className="mt-16">
            <div className="mb-6 text-center">
              <h3 className="text-2xl font-bold tracking-tight text-slate-900">Our top studiers</h3>
              <p className="mt-1 text-sm text-slate-500">Hours logged by students in the library</p>
            </div>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
              {leaderboardLoading ? (
                <>
                  <LeaderSkeleton />
                  <LeaderSkeleton />
                </>
              ) : (
                <>
                  <LeaderCard
                    icon="🔥"
                    title="Today's top studiers"
                    subtitle="Most hours today"
                    list={leaderboard.dailyTop}
                    emptyText="No study sessions logged yet today."
                  />
                  <LeaderCard
                    icon="🏆"
                    title="Student of the month"
                    subtitle="Most hours this month"
                    list={leaderboard.monthlyTop}
                    emptyText="No study sessions logged yet this month."
                  />
                </>
              )}
            </div>
          </section>
        )}

        {/* Contact (show only if at least one contact detail exists) */}
        {hasContact && (
          <section className="mb-24 mt-4">
            <div className="overflow-hidden rounded-[2.5rem] bg-indigo-950 text-white shadow-2xl relative">
              <div className="absolute top-0 right-0 -mr-20 -mt-20 h-64 w-64 rounded-full bg-indigo-500/10 blur-3xl pointer-events-none" />
              <div className="absolute bottom-0 left-0 -ml-20 -mb-20 h-64 w-64 rounded-full bg-amber-500/10 blur-3xl pointer-events-none" />

              <div className="grid gap-10 p-10 md:grid-cols-2 md:p-14 relative z-10">
                <div className="text-center md:text-left">
                  <h3 className="text-3xl font-black tracking-tight">Visit our space</h3>
                  <p className="mt-4 max-w-sm text-lg text-indigo-200/90 leading-relaxed font-medium mx-auto md:mx-0">
                    Walk in, see the facilities, and pick a seat and shift that suits your study routine perfectly.
                  </p>
                </div>

                <div className="space-y-6">
                  {content?.contactAddress && (
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-5 rounded-2xl bg-white/5 border border-white/10 transition hover:bg-white/10 group">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-indigo-600/30 text-2xl shadow-inner group-hover:scale-110 transition-transform">
                        📍
                      </span>
                      <div className="text-center sm:text-left">
                        <p className="text-lg font-bold text-white mb-1">Our Location</p>
                        <p className="leading-relaxed text-indigo-100/80 font-medium">{content.contactAddress}</p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            content.contactAddress
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-400 hover:text-amber-300 transition-colors"
                        >
                          Open in Google Maps →
                        </a>
                      </div>
                    </div>
                  )}
                  {content?.contactPhone && (
                    <div className="flex flex-col sm:flex-row items-center sm:items-start gap-4 p-5 rounded-2xl bg-white/5 border border-white/10 transition hover:bg-white/10 group">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-emerald-600/30 text-2xl shadow-inner group-hover:scale-110 transition-transform">
                        📞
                      </span>
                      <div className="text-center sm:text-left">
                        <p className="text-lg font-bold text-white mb-1">Call Us</p>
                        <p className="text-xl font-black text-indigo-50 tracking-tight">{content.contactPhone}</p>
                        <a
                          href={`tel:${content.contactPhone}`}
                          className="mt-3 inline-flex items-center gap-1.5 text-xs font-black uppercase tracking-widest text-amber-400 hover:text-amber-300 transition-colors"
                        >
                          Start a conversation →
                        </a>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
};

export default Home;
