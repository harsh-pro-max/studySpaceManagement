import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Footer from "../components/Footer";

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
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
  const features = content?.features || [];
  const notices = content?.notices || [];
  const about = content?.aboutText || "";
  const libraryName = content?.libraryName || "Study Space";
  const tagline = content?.tagline || "A quiet, affordable place to study — with Wi-Fi and a seat that's yours.";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <h1 className="text-lg font-semibold text-primary">📚 {libraryName}</h1>

        {isAuthenticated ? (
          <div className="flex items-center gap-3">
            <span className="text-sm text-gray-600">
              Welcome, {user?.firstName} ({user?.role})
            </span>
            <Link
              to={dashboardPath}
              className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Go to Dashboard
            </Link>
          </div>
        ) : (
          <div className="flex gap-3">
            <Link
              to="/login"
              className="rounded-md border border-primary px-4 py-1.5 text-sm font-medium text-primary hover:bg-blue-50"
            >
              Staff Login
            </Link>
            <Link
              to="/login"
              className="rounded-md bg-primary px-4 py-1.5 text-sm font-medium text-white hover:bg-blue-700"
            >
              Student Login
            </Link>
          </div>
        )}
      </header>

      {/* Hero */}
      <section className="bg-gradient-to-br from-primary to-blue-700 px-6 py-16 text-center text-white">
        <h2 className="text-3xl font-bold md:text-4xl">{libraryName}</h2>
        <p className="mx-auto mt-3 max-w-xl text-blue-100">{tagline}</p>
      </section>

      {/* Leaderboard (only if enabled and has data) */}
      {content?.showLeaderboard && leaderboard && (leaderboard.dailyTop?.length > 0 || leaderboard.monthlyTop?.length > 0) && (
        <div className="mx-auto max-w-5xl px-6 pt-12">
          <section className="mb-10 grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-semibold">🔥 Today's Top Studiers</h3>
              {leaderboard.dailyTop?.length === 0 ? (
                <p className="text-sm text-gray-500">No study sessions logged yet today.</p>
              ) : (
                <ol className="space-y-2 text-sm">
                  {leaderboard.dailyTop.map((s, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`} {s.name}</span>
                      <span className="font-medium text-primary">{s.totalHours}h</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
            <div className="rounded-xl bg-white p-5 shadow-sm">
              <h3 className="mb-3 font-semibold">🏆 Student of the Month</h3>
              {leaderboard.monthlyTop?.length === 0 ? (
                <p className="text-sm text-gray-500">No study sessions logged yet this month.</p>
              ) : (
                <ol className="space-y-2 text-sm">
                  {leaderboard.monthlyTop.map((s, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span>{i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : `${i + 1}.`} {s.name}</span>
                      <span className="font-medium text-primary">{s.totalHours}h</span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          </section>
        </div>
      )}

      {/* Notices (only if there are notices) */}
      {notices.length > 0 && (
        <div className="mx-auto max-w-5xl px-6">
          <section className="mb-10 rounded-xl bg-yellow-50 p-5">
            <h3 className="mb-3 font-semibold text-yellow-800">📢 Notices</h3>
            <ul className="space-y-2">
              {notices.map((n) => (
                <li key={n._id} className="text-sm text-yellow-900">
                  • {n.message}
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* About (only if there is text) */}
      {about && (
        <div className="mx-auto max-w-5xl px-6">
          <section className="mb-10">
            <h3 className="mb-2 text-xl font-semibold">About Us</h3>
            <p className="text-gray-600">{about}</p>
          </section>
        </div>
      )}

      {/* Features (only if there are features) */}
      {features.length > 0 && (
        <div className="mx-auto max-w-5xl px-6">
          <section className="mb-10">
            <h3 className="mb-4 text-xl font-semibold">What We Offer</h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {features.map((f, i) => (
                <div key={i} className="rounded-lg bg-white p-4 text-center text-sm shadow-sm">
                  {f}
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Gallery — centered with 80% width */}
        {galleryImages.length > 0 && (
          <section className="mb-10">
            <h3 className="mb-4 text-center text-xl font-semibold">Gallery</h3>
            <div className="mx-auto w-4/5 overflow-hidden rounded-lg shadow-lg">
              <div className="relative h-[420px] w-full">
                {galleryImages.map((image, i) => (
                  <img
                    key={image._id || i}
                    src={image.url}
                    alt={`Library ${i + 1}`}
                    className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-1000 ease-in-out ${
                      i === slide ? "opacity-100" : "opacity-0"
                    }`}
                  />
                ))}
                <div className="absolute inset-0 bg-gradient-to-t from-black/40 to-transparent" />
                {galleryImages.length > 1 && (
                  <div className="absolute bottom-4 left-1/2 flex -translate-x-1/2 gap-2">
                    {galleryImages.map((_, i) => (
                      <button
                        key={i}
                        onClick={() => setSlide(i)}
                        className={`h-2 w-2 rounded-full transition ${
                          i === slide ? "bg-white" : "bg-white/50"
                        }`}
                        aria-label={`Go to slide ${i + 1}`}
                      />
                    ))}
                  </div>
                )}
              </div>
            </div>
          </section>
        )}

      {/* Contact (show only if at least one contact detail exists) */}
      {(content?.contactAddress || content?.contactPhone) && (
        <div className="mx-auto max-w-5xl px-6 pb-16">
          <section>
            <h3 className="mb-4 text-xl font-semibold">Contact Us</h3>
            <div className="rounded-xl bg-white p-5 text-sm text-gray-600 shadow-sm">
              {content?.contactAddress && <p>📍 {content.contactAddress}</p>}
              {content?.contactPhone && <p className="mt-1">📞 {content.contactPhone}</p>}
            </div>
          </section>
        </div>
      )}
       <Footer />
    </div>
  );
};

export default Home;