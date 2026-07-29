import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";

const Home = () => {
  const [content, setContent] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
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

  if (loading || isCheckingAuth) {
    return <div className="flex min-h-screen items-center justify-center">Loading...</div>;
  }

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="flex items-center justify-between bg-white px-6 py-4 shadow-sm">
        <h1 className="text-lg font-semibold text-primary">
          📚 {content?.libraryName || "Study Space"}
        </h1>

        {isAuthenticated ? (
          // Already logged in — show role-relevant navigation instead of login buttons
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
          // Logged out — show login entry points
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
        <h2 className="text-3xl font-bold md:text-4xl">{content?.libraryName}</h2>
        <p className="mx-auto mt-3 max-w-xl text-blue-100">{content?.tagline}</p>
      </section>

      <div className="mx-auto max-w-5xl px-6 py-12">
        {/* Leaderboard — daily & monthly study challenge */}
        {content?.showLeaderboard && leaderboard && (leaderboard.dailyTop?.length > 0 || leaderboard.monthlyTop?.length > 0) && (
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
        )}

        {/* Notices */}
        {content?.notices?.length > 0 && (
          <section className="mb-10 rounded-xl bg-yellow-50 p-5">
            <h3 className="mb-3 font-semibold text-yellow-800">📢 Notices</h3>
            <ul className="space-y-2">
              {content.notices.map((n) => (
                <li key={n._id} className="text-sm text-yellow-900">
                  • {n.message}
                </li>
              ))}
            </ul>
          </section>
        )}

        {/* About */}
        {content?.aboutText && (
          <section className="mb-10">
            <h3 className="mb-2 text-xl font-semibold">About Us</h3>
            <p className="text-gray-600">{content.aboutText}</p>
          </section>
        )}

        {/* Features */}
        {content?.features?.length > 0 && (
          <section className="mb-10">
            <h3 className="mb-4 text-xl font-semibold">What We Offer</h3>
            <div className="grid grid-cols-2 gap-4 md:grid-cols-3">
              {content.features.map((f, i) => (
                <div key={i} className="rounded-lg bg-white p-4 text-center text-sm shadow-sm">
                  {f}
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Gallery */}
        {content?.galleryImages?.length > 0 && (
          <section className="mb-10">
            <h3 className="mb-4 text-xl font-semibold">Gallery</h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
              {content.galleryImages.map((url, i) => (
                <img
                  key={i}
                  src={url}
                  alt={`Library ${i + 1}`}
                  className="h-40 w-full rounded-lg object-cover"
                />
              ))}
            </div>
          </section>
        )}

        {/* Contact */}
        <section className="rounded-xl bg-white p-5 text-sm text-gray-600 shadow-sm">
          <p>📍 {content?.contactAddress}</p>
          {content?.contactPhone && <p className="mt-1">📞 {content.contactPhone}</p>}
        </section>
      </div>
    </div>
  );
};

export default Home;
