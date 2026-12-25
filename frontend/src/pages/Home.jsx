import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Footer from "../components/Footer";

// Schema.org LocalBusiness structured data
const localBusinessSchema = {
  "@context": "https://schema.org",
  "@type": "LocalBusiness",
  "name": "City Library Bhabhua",
  "description": "Best library in Bhabhua, Bihar offering quiet study space, 24x7 Wi-Fi, comfortable seating, and digital student management",
  "address": {
    "@type": "PostalAddress",
    "streetAddress": "Bhabhua, Bihar",
    "addressLocality": "Bhabhua",
    "addressRegion": "Bihar",
    "addressCountry": "India"
  },
  "openingHours": "Su-Th 08:00-22:00, F-Sa 08:00-24:00",
  "priceRange": "$",
  "telephone": "+91-XXXX-XXXXXXX",
  "areaServed": ["Bhabhua", "Bihar"],
  "geo": {
    "@type": "GeoCoordinates",
    "latitude": "25.2",
    "longitude": "83.9"
  },
  "aggregateRating": {
    "@type": "AggregateRating",
    "ratingValue": "4.5",
    "reviewCount": "120"
  }
};

const REQUEST_TIMEOUT_MS = 60000;

const optimizeImage = (url, width = 1600) => {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
};

const SPINES = [
  { h: 54, c: "bg-indigo-400" }, { h: 84, c: "bg-sky-400" }, { h: 68, c: "bg-amber-300" },
  { h: 102, c: "bg-rose-400" }, { h: 76, c: "bg-emerald-400" }, { h: 92, c: "bg-violet-400" },
  { h: 60, c: "bg-amber-400" }, { h: 110, c: "bg-indigo-300" }, { h: 72, c: "bg-sky-300" },
  { h: 88, c: "bg-rose-300" }, { h: 64, c: "bg-emerald-300" }, { h: 98, c: "bg-violet-300" },
  { h: 80, c: "bg-amber-300" }, { h: 58, c: "bg-indigo-400" }, { h: 94, c: "bg-sky-400" },
  { h: 70, c: "bg-rose-400" }, { h: 106, c: "bg-emerald-400" }, { h: 78, c: "bg-violet-400" },
  { h: 62, c: "bg-amber-400" }, { h: 90, c: "bg-indigo-300" }, { h: 74, c: "bg-sky-300" },
  { h: 100, c: "bg-rose-300" }, { h: 66, c: "bg-emerald-300" }, { h: 86, c: "bg-violet-300" },
];

const BookShelf = () => (
  <div aria-hidden="true" className="absolute inset-x-0 bottom-0">
    <div className="mx-auto flex max-w-6xl items-end gap-1 overflow-hidden px-6">
      {SPINES.map((b, i) => (
        <div key={i} className={`w-4 shrink-0 rounded-t-sm sm:w-5 ${b.c} ${i > 11 ? "hidden md:block" : ""}`} style={{ height: b.h }} />
      ))}
    </div>
    <div className="h-3 bg-indigo-950/60" />
  </div>
);

const Spinner = ({ className = "h-10 w-10" }) => (
  <div role="status" aria-label="Loading" className={`${className} animate-spin rounded-full border-4 border-indigo-200 border-t-indigo-600`} />
);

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
    <path fillRule="evenodd" d="M16.7 5.3a1 1 0 010 1.4l-7.5 7.5a1 1 0 01-1.4 0L3.3 9.7a1 1 0 011.4-1.4l3.8 3.8 6.8-6.8a1 1 0 011.4 0z" clipRule="evenodd" />
  </svg>
);

const ChevronIcon = ({ dir = "right" }) => (
  <svg viewBox="0 0 20 20" fill="currentColor" className={`h-5 w-5 ${dir === "left" ? "rotate-180" : ""}`} aria-hidden="true">
    <path fillRule="evenodd" d="M7.3 4.3a1 1 0 011.4 0l5 5a1 1 0 010 1.4l-5 5a1 1 0 01-1.4-1.4L11.6 10 7.3 5.7a1 1 0 010-1.4z" clipRule="evenodd" />
  </svg>
);

const medal = (i) => (i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}`);

const LeaderCard = ({ icon, title, subtitle, list, emptyText }) => {
  const max = Math.max(...(list || []).map((s) => Number(s.totalHours) || 0), 0);
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="mb-5 flex items-center gap-3">
        <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-100 text-xl">{icon}</span>
        <div>
          <h4 className="font-semibold text-slate-900">{title}</h4>
          <p className="text-xs text-slate-500">{subtitle}</p>
        </div>
      </div>
      {!list || list.length === 0 ? <p className="text-sm text-slate-500">{emptyText}</p> : (
        <ol className="space-y-4">
          {list.map((s, i) => {
            const hours = Number(s.totalHours) || 0;
            const width = max > 0 ? Math.max((hours / max) * 100, 6) : 6;
            return (
              <li key={i}>
                <div className="mb-1.5 flex items-center justify-between text-sm">
                  <span className={`flex items-center gap-2 ${i === 0 ? "font-semibold text-slate-900" : "text-slate-700"}`}>
                    <span className="w-6 text-center">{medal(i)}</span> {s.name}
                  </span>
                  <span className="font-semibold text-indigo-700">{s.totalHours}h</span>
                </div>
                <div className="h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className={`h-full rounded-full ${i === 0 ? "bg-amber-400" : "bg-indigo-500"}`} style={{ width: `${width}%` }} />
                </div>
              </li>
            );
          })}
        </ol>
      )}
    </div>
  );
};

const Home = () => {
  const [content, setContent] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [leaderboardLoading, setLeaderboardLoading] = useState(true);
  const [error, setError] = useState(false);
  const [slide, setSlide] = useState(0);
  const { user, isAuthenticated, isCheckingAuth } = useSelector((state) => state.auth);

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
        if (attempt === retries) { setError(true); setLoading(false); } else { await new Promise((resolve) => setTimeout(resolve, delay)); }
      }
    }
  }, []);

  const loadLeaderboard = useCallback(async () => {
    setLeaderboardLoading(true);
    try {
      const res = await axiosInstance.get("/content/leaderboard", { timeout: REQUEST_TIMEOUT_MS });
      setLeaderboard(res.data.data);
    } catch (err) { console.error(err); } finally { setLeaderboardLoading(false); }
  }, []);

  useEffect(() => {
    loadContent();
    loadLeaderboard();
  }, [loadContent, loadLeaderboard]);

  const galleryImages = content?.galleryImages || [];
  useEffect(() => {
    if (galleryImages.length <= 1) return;
    const interval = setInterval(() => setSlide((prev) => (prev + 1) % galleryImages.length), 5000);
    return () => clearInterval(interval);
  }, [galleryImages.length]);

  if (loading) return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 text-slate-500"><Spinner /><p className="text-sm">Loading Study Space...</p></div>;
  if (error || !content) return <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50 px-6 text-center"><span className="text-4xl">😕</span><p className="text-slate-700">Couldn't load the page. Please check your connection and try again.</p><button onClick={() => { loadContent(); loadLeaderboard(); }} className="rounded-lg bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700">Retry</button></div>;

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
  const goPrev = () => setSlide((prev) => (prev - 1 + galleryImages.length) % galleryImages.length);
  const goNext = () => setSlide((prev) => (prev + 1) % galleryImages.length);
  const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-2";
  const cleanPhone = String(content.contactPhone || "").replace(/\D/g, "");

  return (
    <div className="min-h-screen bg-slate-50 text-slate-800">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-3">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-600 text-lg shadow-sm">📚</span>
            <h1 className="text-lg font-bold tracking-tight text-slate-900">{content.libraryName || "Study Space"}</h1>
          </div>
          {isCheckingAuth ? <div className="h-9 w-32 animate-pulse rounded-lg bg-slate-200" /> : isAuthenticated ? (
            <div className="flex items-center gap-3">
              <span className="hidden text-sm text-slate-600 sm:inline">Welcome, <span className="font-medium text-slate-900">{user?.firstName}</span></span>
              <Link to={dashboardPath} className={`rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusRing}`}>Go to Dashboard</Link>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              <Link to="/login" className={`rounded-lg px-4 py-2 text-sm font-semibold text-indigo-700 transition hover:bg-indigo-50 ${focusRing}`}>Staff login</Link>
              <Link to="/login" className={`rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 ${focusRing}`}>Student login</Link>
            </div>
          )}
        </div>
      </header>

      {galleryImages.length > 0 && (
        <section className="bg-slate-950 py-8">
          <div className="text-center mb-5 px-6"><h3 className="text-3xl font-extrabold tracking-tight text-white">Take a look inside</h3></div>
          <div className="relative w-full bg-slate-900 shadow-2xl group overflow-hidden">
            <div className="relative h-[420px] sm:h-[550px] md:h-[680px] w-full flex items-center justify-center overflow-hidden bg-black">
              {galleryImages.map((image, i) => (
                <div key={i} className={`absolute inset-0 h-full w-full transition-opacity duration-1000 ease-in-out ${i === slide ? "opacity-20 blur-xl" : "opacity-0 pointer-events-none"}`} style={{ backgroundImage: `url(${optimizeImage(image.url)})`, backgroundSize: 'cover', backgroundPosition: 'center' }} />
              ))}
              {galleryImages.map((image, i) => (
                <img key={i} src={optimizeImage(image.url)} alt={`Library ${i + 1}`} loading={i === 0 ? "eager" : "lazy"} decoding="async" className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${i === slide ? "opacity-100 z-10" : "opacity-0 z-0 pointer-events-none"}`} />
              ))}
              <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/30 z-20" />
              {galleryImages.length > 1 && (
                <>
                  <button onClick={goPrev} className={`absolute left-6 top-1/2 z-30 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white transition-all duration-300 hover:bg-white hover:text-slate-900 opacity-60 group-hover:opacity-100 shadow-xl border border-white/10 ${focusRing}`}><ChevronIcon dir="left" /></button>
                  <button onClick={goNext} className={`absolute right-6 top-1/2 z-30 flex h-14 w-14 -translate-y-1/2 items-center justify-center rounded-full bg-black/40 backdrop-blur-md text-white transition-all duration-300 hover:bg-white hover:text-slate-900 opacity-60 group-hover:opacity-100 shadow-xl border border-white/10 ${focusRing}`}><ChevronIcon /></button>
                  <div className="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 items-center gap-2.5">
                    {galleryImages.map((_, i) => <button key={i} onClick={() => setSlide(i)} className={`h-2.5 rounded-full transition-all duration-500 ${i === slide ? "w-10 bg-amber-400 shadow-lg" : "w-2.5 bg-white/40 hover:bg-white/70"}`} />)}
                  </div>
                  <span className="absolute bottom-5 right-8 z-30 rounded-full bg-black/50 backdrop-blur-md px-4 py-1.5 text-xs font-bold uppercase tracking-widest text-white border border-white/20 shadow-lg">{slide + 1} / {galleryImages.length}</span>
                </>
              )}
            </div>
          </div>
        </section>
      )}

      <section className="relative overflow-hidden bg-indigo-950 text-white">
        <div className="mx-auto max-w-6xl px-6 pb-44 pt-16 md:pt-24 text-center sm:text-left">
          <p className="mb-4 inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-sm text-indigo-100 mx-auto sm:mx-0"><span className="h-2 w-2 rounded-full bg-emerald-400" />Seats and shifts available</p>
          <h2 className="max-w-3xl text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl md:text-6xl mx-auto sm:mx-0">{content.libraryName || "Study Space"}</h2>
          <p className="mt-5 max-w-xl text-lg leading-relaxed text-indigo-100 mx-auto sm:mx-0">{content.tagline || "A quiet, affordable place to study — with Wi-Fi and a seat that's yours."}</p>
          <div className="mt-8 flex flex-wrap items-center justify-center sm:justify-start gap-3">
            {isAuthenticated ? <Link to={dashboardPath} className={`rounded-lg bg-amber-400 px-6 py-3 font-semibold text-indigo-950 transition hover:bg-amber-300 ${focusRing}`}>Go to Dashboard</Link> : <Link to="/login" className={`rounded-lg bg-amber-400 px-6 py-3 font-semibold text-indigo-950 transition hover:bg-amber-300 ${focusRing}`}>Student login</Link>}
            {content.contactPhone && <a href={`tel:${content.contactPhone}`} className={`rounded-lg border border-white/30 px-6 py-3 font-semibold text-white transition hover:bg-white/10 ${focusRing}`}>Call {content.contactPhone}</a>}
          </div>
        </div>
        <BookShelf />
      </section>

      <main className="mx-auto max-w-6xl px-6">
        {content.notices?.length > 0 && (
          <section className="mt-12"><div className="overflow-hidden rounded-2xl border border-amber-200 bg-amber-50 shadow-md"><ul className="divide-y divide-amber-200/70">{content.notices.map((n) => <li key={n._id} className="flex items-start gap-3 px-6 py-3.5 transition hover:bg-amber-100/30"><span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-amber-500" /><span className="leading-relaxed">{n.message}</span></li>)}</ul></div></section>
        )}
        {content.aboutText && <section className="mt-16 grid gap-6 md:grid-cols-3 md:gap-12 p-8 rounded-3xl bg-white shadow-xl shadow-slate-200/50"><div className="text-center md:text-left"><h3 className="text-2xl font-black tracking-tight text-slate-900">About us</h3><div className="mt-3 h-1.5 w-12 rounded-full bg-indigo-600 mx-auto md:mx-0" /></div><p className="text-lg leading-relaxed text-slate-600 md:col-span-2 text-center md:text-left font-medium">{content.aboutText}</p></section>}
        {content.features?.length > 0 && (
          <section className="mt-16"><div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">{content.features.map((f, i) => <div key={i} className="flex items-center gap-4 rounded-2xl border border-slate-100 bg-white px-5 py-5 shadow-sm transition hover:shadow-lg hover:border-indigo-100"><span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600"><CheckIcon /></span><span className="font-bold text-slate-700 tracking-tight">{f}</span></div>)}</div></section>
        )}
        {content.showLeaderboard && (leaderboardLoading || (leaderboard && (leaderboard.dailyTop?.length > 0 || leaderboard.monthlyTop?.length > 0))) && (
          <section className="mt-16">
            <h3 className="text-2xl font-bold text-center mb-6">Our top studiers</h3>
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2">{leaderboardLoading ? <><LeaderSkeleton /><LeaderSkeleton /></> : <><LeaderCard icon="🔥" title="Today's top studiers" subtitle="Most hours today" list={leaderboard.dailyTop} emptyText="No sessions today" /><LeaderCard icon="🏆" title="Student of the month" subtitle="Most hours this month" list={leaderboard.monthlyTop} emptyText="No sessions this month" /></>}</div>
          </section>
        )}
        {(content.contactAddress || content.contactPhone) && (
          <section id="contact" className="mb-24 mt-16">
            <div className="overflow-hidden rounded-[3rem] bg-[#043927] p-8 sm:p-12 md:p-16 text-white shadow-2xl relative">
              <div className="grid gap-10 md:grid-cols-2 items-center">
                <div className="space-y-8">
                  <h3 className="text-4xl sm:text-5xl font-black tracking-tight uppercase italic underline decoration-amber-400 decoration-4 underline-offset-8">
                    Visit our space
                  </h3>

                  <div className="space-y-6">
                    {content.contactAddress && (
                      <div className="flex items-start gap-4">
                        <span className="text-2xl leading-none mt-1" aria-hidden="true">📍</span>
                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-400">Location</p>
                          <p className="mt-1 text-xl sm:text-2xl font-semibold italic text-emerald-50">
                            {content.contactAddress}
                          </p>
                        </div>
                      </div>
                    )}

                    {content.contactPhone && (
                      <div className="flex items-start gap-4">
                        <span className="text-2xl leading-none mt-1" aria-hidden="true">📞</span>
                        <div>
                          <p className="text-xs font-black uppercase tracking-[0.2em] text-amber-400">Phone</p>
                          <p className="mt-1 text-2xl sm:text-3xl font-extrabold tracking-wide text-white">
                            {content.contactPhone}
                          </p>
                        </div>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-4 pt-2">
                    {content.contactPhone && (
                      <a
                        href={`tel:${cleanPhone || content.contactPhone}`}
                        className={`rounded-xl bg-white px-7 py-3.5 text-xs font-black uppercase tracking-widest text-[#043927] shadow-lg transition hover:bg-amber-400 ${focusRing}`}
                      >
                        Call Office
                      </a>
                    )}
                    {cleanPhone && (
                      <a
                        href={`https://wa.me/91${cleanPhone.slice(-10)}`}
                        target="_blank"
                        rel="noreferrer"
                        className={`rounded-xl bg-[#059669] px-7 py-3.5 text-xs font-black uppercase tracking-widest text-white shadow-lg transition hover:bg-[#047857] ${focusRing}`}
                      >
                        WhatsApp
                      </a>
                    )}
                  </div>
                </div>

                <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[2rem] bg-white/10 shadow-2xl group">
                  <img
                    src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&q=80&w=1000"
                    alt="Library interior preview"
                    className="h-full w-full object-cover grayscale contrast-110 brightness-95 transition-transform duration-700 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 flex items-center justify-center bg-black/10">
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(content.contactAddress || "Bhabhua, Bihar")}`}
                      target="_blank"
                      rel="noreferrer"
                      className={`rounded-full bg-white px-7 py-3 text-xs font-black uppercase tracking-[0.2em] text-slate-900 shadow-xl transition hover:scale-105 ${focusRing}`}
                    >
                      Open in Maps
                    </a>
                  </div>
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