/*
  Footer
  ------
  Optional props (all have safe defaults, so <Footer /> still works everywhere):
    libraryName : string
    address     : string
    phone       : string

  Policy text lives in the arrays below. Edit them to match your library's real rules.
*/

const LIBRARY_RULES = [
  "Keep silence — no loud talking or calls inside the reading hall.",
  "Mobile phones must be on silent mode.",
  "Carry your library card; show it if staff ask.",
  "Food is not allowed at the seats. Water bottles are fine.",
  "Keep your seat and desk clean when you leave.",
];

const MEMBERSHIP_POLICY = [
  "Membership is for 30 days from the admission or renewal date.",
  "Your seat and shift are reserved only for your paid period.",
  "Renew before expiry to keep the same seat and shift.",
  "Fees once paid are non-refundable.",
  "Wi-Fi is available only while your membership is active.",
];

const PRIVACY_SAFETY = [
  "Your details are used only for admission, fees and renewals.",
  "We do not share your personal data with anyone.",
  "Keep your belongings with you — the library is not responsible for lost items.",
  "Report any damage or problem to the front desk.",
];

const focusRing =
  "focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:ring-offset-2 focus-visible:ring-offset-indigo-950";

const PolicyList = ({ title, items }) => (
  <div>
    <h4 className="mb-4 text-base font-semibold text-white">{title}</h4>
    <ul className="space-y-3 text-sm leading-relaxed text-indigo-200">
      {items.map((text) => (
        <li key={text} className="flex gap-3">
          <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" />
          <span>{text}</span>
        </li>
      ))}
    </ul>
  </div>
);

const SocialLink = ({ href, label, external = true, children }) => (
  <a
    href={href}
    {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})}
    aria-label={label}
    className={`flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-indigo-100 transition hover:bg-amber-400 hover:text-indigo-950 ${focusRing}`}
  >
    {children}
  </a>
);

const Footer = ({ libraryName = "Study Space", address, phone }) => {
  return (
    <footer className="bg-indigo-950 text-indigo-100">
      {/* Colourful book-spine edge to echo the home page hero */}
      <div aria-hidden="true" className="flex h-1.5">
        {["bg-indigo-400", "bg-sky-400", "bg-amber-300", "bg-rose-400", "bg-emerald-400", "bg-violet-400"].map(
          (c) => (
            <div key={c} className={`flex-1 ${c}`} />
          )
        )}
      </div>

      <div className="mx-auto max-w-6xl px-6 py-14">
        <div className="grid gap-10 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand + contact */}
          <div>
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-600 text-xl">📚</span>
              <h3 className="text-lg font-bold tracking-tight text-white">{libraryName}</h3>
            </div>
            <p className="mt-4 text-sm leading-relaxed text-indigo-200">
              A quiet, comfortable place to study, with a seat that is yours for the shift you choose.
            </p>

            {(address || phone) && (
              <div className="mt-5 space-y-3 text-sm">
                {address && (
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`flex items-start gap-3 text-indigo-100 hover:text-amber-300 ${focusRing}`}
                  >
                    <span aria-hidden="true">📍</span>
                    <span className="leading-relaxed">{address}</span>
                  </a>
                )}
                {phone && (
                  <a
                    href={`tel:${phone}`}
                    className={`flex items-center gap-3 text-indigo-100 hover:text-amber-300 ${focusRing}`}
                  >
                    <span aria-hidden="true">📞</span>
                    <span>{phone}</span>
                  </a>
                )}
              </div>
            )}
          </div>

          <PolicyList title="Library rules" items={LIBRARY_RULES} />
          <PolicyList title="Membership and fees" items={MEMBERSHIP_POLICY} />
          <PolicyList title="Privacy and safety" items={PRIVACY_SAFETY} />
        </div>
      </div>

      {/* Bottom bar */}
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-5 text-sm text-indigo-300 sm:flex-row">
          <p>
            © {new Date().getFullYear()} {libraryName}. All rights reserved.
          </p>

          <div className="flex items-center gap-4">
            <span>Built by Harsh Kushwaha</span>

            <div className="flex items-center gap-2">
              <SocialLink href="https://github.com/harsh-pro-max" label="GitHub">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.57.1.78-.25.78-.55 0-.27-.01-1.16-.02-2.11-3.2.7-3.88-1.36-3.88-1.36-.52-1.33-1.28-1.68-1.28-1.68-1.04-.71.08-.7.08-.7 1.15.08 1.76 1.18 1.76 1.18 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.56-.29-5.25-1.28-5.25-5.7 0-1.26.45-2.29 1.18-3.1-.12-.29-.51-1.46.11-3.04 0 0 .97-.31 3.18 1.18a11.1 11.1 0 0 1 5.8 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.58.24 2.75.12 3.04.74.81 1.18 1.84 1.18 3.1 0 4.43-2.7 5.4-5.27 5.69.42.36.78 1.08.78 2.18 0 1.57-.01 2.84-.01 3.23 0 .3.2.66.79.55A10.52 10.52 0 0 0 23.5 12c0-6.35-5.15-11.5-11.5-11.5z" />
                </svg>
              </SocialLink>

              <SocialLink href="https://www.linkedin.com/in/harshkushwah-mern" label="LinkedIn">
                <svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M20.45 20.45h-3.55v-5.57c0-1.33-.02-3.04-1.85-3.04-1.86 0-2.15 1.45-2.15 2.94v5.67H9.35V9h3.41v1.56h.05c.47-.9 1.63-1.85 3.36-1.85 3.59 0 4.25 2.37 4.25 5.44v6.3zM5.34 7.43a2.06 2.06 0 1 1 0-4.12 2.06 2.06 0 0 1 0 4.12zM7.12 20.45H3.56V9h3.56v11.45zM22.22 0H1.77C.8 0 0 .78 0 1.75v20.5C0 23.22.8 24 1.77 24h20.45c.98 0 1.78-.78 1.78-1.75V1.75C24 .78 23.2 0 22.22 0z" />
                </svg>
              </SocialLink>

              <SocialLink href="mailto:harsh90064@gmail.com" label="Email" external={false}>
                <svg
                  xmlns="http://www.w3.org/2000/svg"
                  width="18"
                  height="18"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <rect x="2" y="4" width="20" height="16" rx="2" />
                  <path d="M22 6l-10 7L2 6" />
                </svg>
              </SocialLink>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};

export default Footer;