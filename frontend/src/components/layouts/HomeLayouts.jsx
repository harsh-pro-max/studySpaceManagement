import React from "react";
import { Link } from "react-router-dom";

// Helper component for shelf used in multiple layouts
const BookShelf = ({ SPINES }) => (
  <div aria-hidden="true" className="absolute inset-x-0 bottom-0">
    <div className="mx-auto flex max-w-6xl items-end gap-1 overflow-hidden px-6">
      {SPINES.map((b, i) => (
        <div key={i} className={`w-4 shrink-0 rounded-t-sm sm:w-5 ${b.c} ${i > 11 ? "hidden md:block" : ""}`} style={{ height: b.h }} />
      ))}
    </div>
    <div className="h-3 bg-indigo-950/60" />
  </div>
);

// 1. DEFAULT LAYOUT (Your original design)
export const DefaultLayout = ({ children }) => (
  <div className="min-h-screen bg-slate-50 text-slate-800">
    {children}
  </div>
);

// 2. MODERN LAYOUT (Corporate/Symmetrical)
export const ModernLayout = ({ children }) => (
  <div className="min-h-screen bg-gray-50">
    <nav className="bg-white shadow-sm p-4">
      <div className="max-w-7xl mx-auto flex justify-between items-center">
        <h1 className="text-2xl font-extrabold text-blue-700">Modern Library</h1>
      </div>
    </nav>
    <main className="max-w-5xl mx-auto mt-10">{children}</main>
    {/* SEO footer content */}
    <footer className="mt-8 text-xs text-gray-500">
      <p>City Library Bhabhua - Best library in Bhabhua, Bihar | Study space | 24x7 Wi-Fi | Student management</p>
    </footer>
  </div>
);

// 3. MINIMAL LAYOUT (Editorial/Serif)
export const MinimalLayout = ({ children }) => (
  <div className="min-h-screen bg-[#fcfcfc] text-stone-800 p-10">
    <main className="max-w-3xl mx-auto">{children}</main>
  </div>
);

// 4. BOLD LAYOUT (High Contrast/Dark)
export const BoldLayout = ({ children }) => (
  <div className="min-h-screen bg-black text-white p-10">
    <main className="max-w-7xl mx-auto">{children}</main>
  </div>
);
