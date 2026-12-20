import React from "react";
import { Link } from "react-router-dom";

export const ModernLayout = ({ content, libraryName, tagline, dashboardPath, isAuthenticated, children }) => (
  <div className="bg-slate-50 min-h-screen">
    <header className="bg-white border-b border-slate-200">
      <div className="max-w-6xl mx-auto px-6 py-4 flex justify-between items-center">
        <h1 className="text-2xl font-bold text-indigo-600">{libraryName}</h1>
        <Link to={isAuthenticated ? dashboardPath : "/login"} className="btn btn-primary btn-sm">
          {isAuthenticated ? "Dashboard" : "Login"}
        </Link>
      </div>
    </header>
    <main className="max-w-6xl mx-auto px-6 py-12">
      <section className="text-center mb-16">
        <h2 className="text-5xl font-extrabold mb-4">{libraryName}</h2>
        <p className="text-xl text-slate-600">{tagline}</p>
      </section>
      {children}
    </main>
  </div>
);

export const MinimalLayout = ({ content, libraryName, tagline, dashboardPath, isAuthenticated, children }) => (
  <div className="bg-white min-h-screen text-slate-900 font-serif">
    <nav className="max-w-4xl mx-auto px-6 py-8 flex justify-between items-center">
      <span className="text-lg font-light tracking-widest uppercase">{libraryName}</span>
      <Link to={isAuthenticated ? dashboardPath : "/login"} className="text-sm underline underline-offset-4">
        {isAuthenticated ? "Dashboard" : "Login"}
      </Link>
    </nav>
    <main className="max-w-4xl mx-auto px-6 py-20">
      <h2 className="text-6xl font-bold mb-6">{libraryName}</h2>
      <p className="text-2xl text-slate-500 mb-12 italic">{tagline}</p>
      {children}
    </main>
  </div>
);

export const BoldLayout = ({ content, libraryName, tagline, dashboardPath, isAuthenticated, children }) => (
  <div className="bg-black text-white min-h-screen">
    <div className="max-w-7xl mx-auto px-6 py-10 flex justify-between items-center border-b border-white/20">
      <h1 className="text-3xl font-black uppercase tracking-tighter">{libraryName}</h1>
      <Link to={isAuthenticated ? dashboardPath : "/login"} className="btn btn-outline btn-warning">
        {isAuthenticated ? "Dashboard" : "Login"}
      </Link>
    </div>
    <main className="max-w-7xl mx-auto px-6 py-20">
      <h2 className="text-8xl font-black uppercase mb-8 leading-none">{libraryName}</h2>
      <p className="text-3xl font-bold text-yellow-400 mb-16">{tagline}</p>
      {children}
    </main>
  </div>
);
