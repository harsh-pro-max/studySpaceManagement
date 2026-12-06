import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Footer from "../components/Footer";

/* ---------- Small helpers (design only, no data changes) ---------- */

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

const SectionTitle = ({ title, subtitle }) => (
  <div className="mb-6">
    <h3 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h3>
    {subtitle && <p className="mt-1 text-sm text-slate-500">{subtitle}</p>}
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
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);
  const { user, isAuthenticated, isCheckingAuth } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchContent = async () => {
      try {
        const [contentRes, leaderboardRes] = await Promise.all([
          axiosInstance.get("/content"),
          axiosInstance.get("/content/leaderboard"),
        ]);
        setContent(contentRes.data.data);
        setLeaderboard(leaderboardRes.data.data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchContent();
  }, []);

  const galleryImages = content?.galleryImages || [];

  // Auto-advance gallery slideshow
  useEffect(() => {
    if (galleryImages.length <= 1) return;
    const interval = setInterval(() => {
      setSlide((prev) => (prev + 1) % galleryImages.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [galleryImages.length]);

  if (loading || isCheckingAuth) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-slate-500">
        Loading...
      </div>
    );
  }

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
  const features = content?.features || [];
  const notices = content?.notices || [];
  const about = content?.aboutText || "";
  const libraryName = content?.libraryName || "Study Space";
  const tagline = content?.tagline || "A quiet, affordable place to study — with Wi-Fi and a seat that's yours.";

  const showLeaderboard =
    content?.showLeaderboard &&
    leaderboard &&
    (leaderboard.dailyTop?.length > 0 || leaderboard.monthlyTop?.length > 0);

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

          {isAuthenticated ? (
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

      {/* Hero */}
      <section className="relative overflow-hidden bg-indigo-950 text-white">
        <div className="mx-auto max-w-6xl px-6 pb-44 pt-16 md:pt-24">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-indigo-100">
            <span className="h-2 w-2 rounded-full bg-emerald-400" />
            Seats and shifts available
          </p>
          <h2 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl">
            {libraryName}
          </h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-indigo-100">{tagline}</p>

          <div className="mt-8 flex flex-wrap items-center gap-3">
            {isAuthenticated ? (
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

      <main className="mx-auto max-w-6xl px-6">
        {/* Notices */}
        {notices.length > 0 && (
          <section className="mt-12" aria-labelledby="notices-heading">
            <div className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50">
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
                  <li key={n._id} className="flex items-start gap-3 px-6 py-3.5 text-amber-950">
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
          <section className="mt-16 grid gap-6 md:grid-cols-3 md:gap-12">
            <div>
              <h3 className="text-2xl font-bold tracking-tight text-slate-900">About us</h3>
              <div className="mt-3 h-1 w-12 rounded-full bg-amber-400" />
            </div>
            <p className="text-lg leading-relaxed text-slate-600 md:col-span-2">{about}</p>
          </section>
        )}

        {/* Features */}
        {features.length > 0 && (
          <section className="mt-16">
            <SectionTitle title="What we offer" />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {features.map((f, i) => (
                <div
                  key={i}
                  className="flex items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 py-4 shadow-sm"
                >
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                    <CheckIcon />
                  </span>
                  <span className="font-medium text-slate-800">{f}</span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Leaderboard (only if enabled and has data) */}
        {showLeaderboard && (
          <section className="mt-16">
            <SectionTitle title="Our top studiers" subtitle="Hours logged by students in the library" />
            <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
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
            </div>
          </section>
        )}

        {/* Gallery */}
        {galleryImages.length > 0 && (
          <section className="mt-16">
            <SectionTitle title="Take a look inside" />
            <div className="relative overflow-hidden rounded-2xl bg-slate-900 shadow-lg">
              <div className="relative h-64 w-full sm:h-80 md:h-[460px]">
                {galleryImages.map((image, i) => (
                  <img
                    key={image._id || i}
                    src={image.url}
                    alt={`Library ${i + 1}`}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out motion-reduce:transition-none ${
                      i === slide ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}
                <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent" />

                {galleryImages.length > 1 && (
                  <>
                    <button
                      onClick={goPrev}
                      className={`absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-800 transition hover:bg-white ${focusRing}`}
                      aria-label="Previous photo"
                    >
                      <ChevronIcon dir="left" />
                    </button>
                    <button
                      onClick={goNext}
                      className={`absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/80 text-slate-800 transition hover:bg-white ${focusRing}`}
                      aria-label="Next photo"
                    >
                      <ChevronIcon />
                    </button>

                    <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 items-center gap-2">
                      {galleryImages.map((_, i) => (
                        <button
                          key={i}
                          onClick={() => setSlide(i)}
                          className={`h-2 rounded-full transition-all ${
                            i === slide ? "w-6 bg-white" : "w-2 bg-white/50 hover:bg-white/80"
                          }`}
                          aria-label={`Go to slide ${i + 1}`}
                        />
                      ))}
                    </div>

                    <span className="absolute bottom-3 right-4 rounded-full bg-black/40 px-3 py-1 text-xs font-medium text-white">
                      {slide + 1} / {galleryImages.length}
                    </span>
                  </>
                )}
              </div>
            </div>
          </section>
        )}

        {/* Contact (show only if at least one contact detail exists) */}
        {hasContact && (
          <section className="mb-16 mt-16">
            <div className="overflow-hidden rounded-2xl bg-indigo-950 text-white shadow-lg">
              <div className="grid gap-8 p-8 md:grid-cols-2 md:p-10">
                <div>
                  <h3 className="text-2xl font-bold tracking-tight">Visit us</h3>
                  <p className="mt-2 max-w-sm text-indigo-200">
                    Walk in, see the space, and pick a seat and shift that suits your routine.
                  </p>
                </div>

                <div className="space-y-5">
                  {content?.contactAddress && (
                    <div className="flex items-start gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg">
                        📍
                      </span>
                      <div>
                        <p className="leading-relaxed text-indigo-50">{content.contactAddress}</p>
                        <a
                          href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                            content.contactAddress
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1 inline-block text-sm font-semibold text-amber-300 hover:text-amber-200"
                        >
                          Open in Google Maps
                        </a>
                      </div>
                    </div>
                  )}
                  {content?.contactPhone && (
                    <div className="flex items-start gap-4">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white/10 text-lg">
                        📞
                      </span>
                      <div>
                        <p className="text-indigo-50">{content.contactPhone}</p>
                        <a
                          href={`tel:${content.contactPhone}`}
                          className="mt-1 inline-block text-sm font-semibold text-amber-300 hover:text-amber-200"
                        >
                          Call now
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