import React from "react";
import { Link } from "react-router-dom";

const focusRing = "focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-emerald-950";

const PolicyList = ({ title, items }) => (
  <div>
    <h4 className="mb-6 text-xs font-black uppercase tracking-[0.2em] text-amber-400">{title}</h4>
    <ul className="space-y-4 text-[13px] font-medium leading-relaxed text-emerald-100/60">
      {items.map((text) => (
        <li key={text} className="flex gap-3 items-start">
          <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-emerald-500" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  </div>
);

const SocialLink = ({ href, label, children }) => (
  <a
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={label}
    className={`flex h-10 w-10 items-center justify-center rounded-xl bg-white/5 text-emerald-100 transition hover:bg-amber-400 hover:text-indigo-950 ${focusRing}`}
  >
    {children}
  </a>
);

const Footer = ({ libraryName = "City Library Bhabhua", address, phone }) => {
  const LIBRARY_RULES = [
    "Keep absolute silence inside the reading hall.",
    "Mobile phones must be on silent mode.",
    "Carry your library ID at all times.",
    "Clean your desk before you leave."
  ];

  const MEMBERSHIP_POLICY = [
    "Valid for 30 days from date of admission.",
    "Reserved seat for your selected shift.",
    "Non-refundable membership fees.",
    "Renew before expiry to keep your seat."
  ];

  return (
    <footer className="bg-emerald-950 text-white selection:bg-amber-400 selection:text-emerald-950 pt-20">
      <div className="mx-auto max-w-7xl px-6 pb-20">
        <div className="grid gap-16 lg:grid-cols-4 md:grid-cols-2">
          {/* Brand + description */}
          <div className="col-span-1 md:col-span-2 lg:col-span-1 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-emerald-800 rounded-2xl flex items-center justify-center shadow-2xl transform -rotate-6">
                <span className="text-2xl text-white">📖</span>
              </div>
              <div>
                <h3 className="text-xl font-black uppercase tracking-tighter">{libraryName}</h3>
                <p className="text-[10px] font-black text-emerald-500 uppercase tracking-widest mt-0.5">Bhabhua, Bihar</p>
              </div>
            </div>
            <p className="text-sm font-medium leading-relaxed text-emerald-100/40 italic">
              "Your gateway to success. Providing a premium study atmosphere for dedicated aspirants in Bhabhua."
            </p>
            <div className="space-y-4 pt-4">
               {address && <div className="flex gap-3 text-sm font-bold text-emerald-200"><span className="text-amber-400">📍</span> {address}</div>}
               {phone && <div className="flex gap-3 text-sm font-bold text-emerald-200"><span className="text-amber-400">📞</span> {phone}</div>}
            </div>
          </div>

          <PolicyList title="House Rules" items={LIBRARY_RULES} />
          <PolicyList title="Membership" items={MEMBERSHIP_POLICY} />

          {/* Socials & Links */}
          <div className="space-y-8">
             <h4 className="text-xs font-black uppercase tracking-[0.2em] text-amber-400">Quick Connect</h4>
             <div className="flex gap-3">
                <SocialLink href="https://github.com/harsh-pro-max" label="GitHub">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.16-.02-2.11-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.08.78 2.18 0 1.57-.01 2.84-.01 3.23 0 .3.2.66.79.55A10.52 10.52 0 0 0 23.5 12c0-6.35-5.15-11.5-11.5-11.5z"/></svg>
                </SocialLink>
                <SocialLink href="https://www.linkedin.com/in/harshkushwah-mern" label="LinkedIn">
                  <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
                </SocialLink>
             </div>
             <ul className="space-y-4 pt-4 font-bold text-xs uppercase tracking-widest text-emerald-400">
               <li><Link to="/login" className="hover:text-white transition-colors">Member Dashboard</Link></li>
               <li><Link to="/login" className="hover:text-white transition-colors">Staff Portal</Link></li>
             </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-white/5 py-8 bg-black/20">
         <div className="mx-auto max-w-7xl px-6 flex flex-col md:flex-row justify-between items-center gap-4 text-[10px] font-black uppercase tracking-[0.3em] text-emerald-600/50">
            <p>© {new Date().getFullYear()} {libraryName} • All rights reserved</p>
            <p className="text-emerald-400/80">Developed by Harsh Kushwaha</p>
         </div>
         {/* Additional SEO footer links */}
         <div className="mt-4 text-sm text-emerald-300/60">
            <a href="/privacy" className="hover:text-white transition-colors">Privacy Policy</a>
            <span className="mx-2">|</span>
            <a href="/terms" className="hover:text-white transition-colors">Terms of Service</a>
         </div>
      </div>
    </footer>
  );
};

export default Footer;