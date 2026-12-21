import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useSelector } from "react-redux";
import axiosInstance from "../utils/axiosInstance";
import Footer from "../components/Footer";

const REQUEST_TIMEOUT_MS = 60000;

const optimizeImage = (url, width = 1600) => {
  if (!url || !url.includes("res.cloudinary.com") || !url.includes("/upload/")) return url;
  return url.replace("/upload/", `/upload/f_auto,q_auto,w_${width}/`);
};

const StatItem = ({ icon, title, desc }) => (
  <div className="flex flex-col items-start gap-0.5">
    <div className="flex items-center gap-2">
      <span className="text-amber-400 text-base">{icon}</span>
      <p className="text-white font-black text-base md:text-lg tracking-tight leading-none italic uppercase">{title}</p>
    </div>
    <p className="text-white/60 text-[10px] font-bold uppercase tracking-widest ml-6">{desc}</p>
  </div>
);

const FeatureCard = ({ icon, title, desc }) => (
  <div className="bg-white p-8 rounded-3xl border border-emerald-100 shadow-sm hover:shadow-xl transition-all group">
    <div className="w-14 h-14 bg-emerald-50 rounded-2xl flex items-center justify-center text-2xl mb-6 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
      {icon}
    </div>
    <h4 className="text-xl font-bold text-emerald-900 mb-3">{title}</h4>
    <p className="text-slate-600 text-sm leading-relaxed">{desc}</p>
  </div>
);

const FAQItem = ({ question, answer }) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className="border-b border-emerald-100 last:border-0">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full py-6 flex items-center justify-between text-left group"
      >
        <span className="text-lg font-bold text-emerald-900 group-hover:text-emerald-600 transition-colors">{question}</span>
        <span className={`text-2xl transition-transform duration-300 ${isOpen ? 'rotate-45 text-amber-500' : 'text-slate-400'}`}>+</span>
      </button>
      <div className={`overflow-hidden transition-all duration-500 ${isOpen ? 'max-h-40 pb-6' : 'max-h-0'}`}>
        <p className="text-slate-600 leading-relaxed text-sm md:text-base">{answer}</p>
      </div>
    </div>
  );
};

const HomeModern = () => {
  const [content, setContent] = useState(null);
  const [leaderboard, setLeaderboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [slide, setSlide] = useState(0);
  const [aboutSlide, setAboutSlide] = useState(0);
  const { user, isAuthenticated } = useSelector((state) => state.auth);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [resC, resL] = await Promise.all([
          axiosInstance.get("/content", { timeout: REQUEST_TIMEOUT_MS }),
          axiosInstance.get("/content/leaderboard", { timeout: REQUEST_TIMEOUT_MS })
        ]);
        setContent(resC.data.data);
        setLeaderboard(resL.data.data);
      } catch (err) { console.error(err); } finally { setLoading(false); }
    };
    fetchData();
  }, []);

  const galleryImages = content?.galleryImages || [];
  useEffect(() => {
    if (galleryImages.length <= 1) return;
    const interval = setInterval(() => setSlide((prev) => (prev + 1) % galleryImages.length), 6000);
    return () => clearInterval(interval);
  }, [galleryImages.length]);

  useEffect(() => {
    if (galleryImages.length <= 1) return;
    const interval = setInterval(() => setAboutSlide((prev) => (prev + 1) % galleryImages.length), 3500);
    return () => clearInterval(interval);
  }, [galleryImages.length]);

  if (loading || !content) return <div className="flex min-h-screen items-center justify-center bg-emerald-950 text-white font-bold tracking-tighter italic uppercase">CITY LIBRARY BHABHUA...</div>;

  const dashboardPath = user?.role === "admin" ? "/admin/dashboard" : "/student/dashboard";
  const heroImage = galleryImages.length > 0 ? optimizeImage(galleryImages[slide].url) : "";

  return (
    <div className="min-h-screen bg-[#FDFCF6] text-slate-900 selection:bg-emerald-200 scroll-smooth font-sans">

      {/* 1. REFINED NAVBAR */}
      <nav className="fixed top-0 w-full z-[100] bg-white/95 backdrop-blur-sm border-b border-emerald-100/50 shadow-sm">
        <div className="max-w-7xl mx-auto px-6 py-3 flex justify-between items-center">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-emerald-800 rounded-xl flex items-center justify-center shadow-lg transform -rotate-3">
                <span className="text-xl text-white">📖</span>
            </div>
            <div>
              <h1 className="text-base md:text-lg font-black uppercase tracking-tighter text-emerald-900 leading-none">{content.libraryName}</h1>
              <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest mt-1">Varanasi Path, Bhabhua</p>
            </div>
          </div>

          <div className="hidden xl:flex items-center gap-7">
            {['Home', 'About', 'Facilities', 'Plans', 'Gallery', 'FAQ', 'Contact'].map(item => (
              <a key={item} href={`#${item.toLowerCase()}`} className="text-[11px] font-black text-slate-500 hover:text-emerald-700 transition-colors uppercase tracking-widest">{item}</a>
            ))}
          </div>

          <div className="flex items-center gap-3">
             {isAuthenticated ? (
               <Link to={dashboardPath} className="bg-emerald-600 text-white px-6 py-2.5 rounded-lg font-black shadow-lg shadow-emerald-100 hover:bg-emerald-700 transition-all text-[11px] uppercase tracking-widest">Dashboard →</Link>
             ) : (
               <div className="flex gap-2">
                 <Link to="/login" className="hidden sm:block border-2 border-emerald-800/20 text-emerald-800 px-5 py-2 rounded-lg font-black text-[11px] hover:bg-emerald-50 transition-all uppercase tracking-widest">Staff Login</Link>
                 <Link to="/login" className="bg-amber-500 text-white px-5 py-2.5 rounded-lg font-black shadow-lg shadow-amber-200 hover:bg-amber-600 transition-all text-[11px] uppercase tracking-widest">Join Now</Link>
               </div>
             )}
          </div>
        </div>
      </nav>

      {/* 2. REFINED HERO SECTION - 100% SINGLE SCREEN FIT */}
      <header id="home" className="relative min-h-screen flex items-center justify-start overflow-hidden bg-black px-6 pt-20 pb-8">
        <div className="absolute inset-0 z-0">
           <img src={heroImage} className="w-full h-full object-cover opacity-60 scale-100 transition-opacity duration-1000" alt="Hero" />
           <div className="absolute inset-0 bg-gradient-to-r from-black/75 via-black/35 to-transparent" />
        </div>

        <div className="relative z-10 text-left max-w-4xl lg:ml-20 w-full flex flex-col justify-between min-h-[calc(100vh-7rem)] py-4">
          <div className="my-auto">
            <div className="flex items-center gap-2 mb-3">
               <span className="w-10 h-[2px] bg-amber-400"></span>
               <p className="text-amber-400 text-[10px] font-black uppercase tracking-[0.4em]">Your gateway to success</p>
            </div>

            <h2 className="text-4xl md:text-[3.75rem] font-black text-white leading-[0.98] tracking-tighter mb-5 uppercase drop-shadow-2xl">
               City Library <br/>
               <span className="text-emerald-400 italic drop-shadow-[0_0_15px_rgba(52,211,153,0.5)]">Bhabhua</span>
            </h2>

            <p className="text-sm md:text-base text-emerald-50 font-medium leading-relaxed max-w-xl opacity-90 mb-6">
              {content.tagline || "A quiet, professional study space designed for focused minds. Elevate your preparation with us."}
            </p>

            <div className="flex flex-wrap items-center gap-4">
               <Link to="/login" className="bg-amber-500 text-white px-8 py-3.5 rounded-lg font-black text-xs md:text-sm hover:bg-amber-600 transition-all shadow-xl hover:scale-105 active:scale-95 uppercase tracking-widest">Join Now →</Link>
               <a href={`tel:${content.contactPhone}`} className="border-2 border-white/40 text-white px-8 py-3.5 rounded-lg font-black text-xs md:text-sm hover:bg-white/10 backdrop-blur-md transition-all hover:scale-105 uppercase tracking-widest">Contact Office</a>
            </div>
          </div>

          {/* Stats Bar - Always visible on 100% view */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-6 md:gap-10 border-t border-white/15 pt-5 mt-6">
            <StatItem icon="🕒" title="6 AM - 10 PM" desc="Full Schedule" />
            <StatItem icon="💰" title="₹250 Shift" desc="Lowest Price" />
            <StatItem icon="🛡️" title="CCTV" desc="Monitored Space" />
            <StatItem icon="🎒" title="Locker" desc="Safe Storage" />
          </div>
        </div>
      </header>

      {/* 3. ABOUT SECTION */}
      <section id="about" className="max-w-7xl mx-auto px-6 py-40">
        <div className="grid lg:grid-cols-2 gap-20 items-center">
          <div className="space-y-8">
            <div className="inline-block px-4 py-1.5 bg-emerald-100 text-emerald-800 rounded-lg text-[10px] font-black uppercase tracking-[0.2em]">Our Mission</div>
            <h3 className="text-4xl md:text-5xl font-black text-emerald-900 leading-tight uppercase">Respecting <br/><span className="text-emerald-600 underline decoration-amber-400 decoration-4 underline-offset-8 italic uppercase">Your Ambition.</span></h3>
            <p className="text-slate-600 text-lg font-medium leading-relaxed">
              {content.aboutText || "City Library Bhabhua provides every aspirant a place where they can sit, breathe and study without a single distraction. We offer a disciplined environment and dependable infrastructure."}
            </p>
            <ul className="grid sm:grid-cols-2 gap-4">
              {['Silent halls', 'Private desks', 'CCTV & Lockers', 'Hygienic Washrooms'].map(item => (
                <li key={item} className="flex items-center gap-3 text-emerald-900 font-bold text-sm">
                  <span className="w-5 h-5 bg-emerald-600 rounded-full flex items-center justify-center text-[10px] text-white">✓</span>
                  {item}
                </li>
              ))}
            </ul>
            <div className="flex gap-4">
               <Link to="/login" className="inline-block bg-emerald-900 text-white px-8 py-4 rounded-xl font-bold hover:bg-emerald-800 transition-all shadow-xl uppercase text-xs tracking-widest">Enroll Today</Link>
            </div>
          </div>
          <div className="relative">
            <div className="aspect-[4/3] rounded-[2.5rem] overflow-hidden shadow-2xl border-[12px] border-white relative bg-emerald-950">
              {galleryImages.length > 0 ? (
                galleryImages.map((img, idx) => (
                  <img
                    key={idx}
                    src={optimizeImage(img.url)}
                    className={`absolute inset-0 w-full h-full object-cover transition-all duration-1000 ease-in-out ${
                      idx === aboutSlide
                        ? "opacity-100 scale-100 z-10"
                        : "opacity-0 scale-105 z-0 pointer-events-none"
                    }`}
                    alt={`Study space ${idx + 1}`}
                  />
                ))
              ) : (
                <img src={heroImage} className="w-full h-full object-cover" alt="Study space" />
              )}

              {galleryImages.length > 1 && (
                <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 flex items-center gap-2 bg-black/40 backdrop-blur-md px-3 py-1.5 rounded-full">
                  {galleryImages.map((_, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setAboutSlide(idx)}
                      aria-label={`Show image ${idx + 1}`}
                      className={`h-2 rounded-full transition-all duration-300 ${
                        idx === aboutSlide ? "w-6 bg-amber-400" : "w-2 bg-white/60 hover:bg-white"
                      }`}
                    />
                  ))}
                </div>
              )}
            </div>
            <div className="absolute -bottom-6 -right-6 z-20 bg-white p-8 rounded-3xl shadow-2xl border border-emerald-50 max-w-[220px]">
              <p className="text-3xl font-black text-emerald-900 italic">₹700</p>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1 italic">Full Day Access / Mo</p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. DYNAMIC GALLERY SECTION */}
      <section id="gallery" className="max-w-7xl mx-auto px-6 py-20">
        <div className="text-center mb-16 space-y-4">
           <p className="text-emerald-600 font-black uppercase text-xs tracking-widest">Gallery</p>
           <h3 className="text-4xl font-black text-emerald-900 uppercase tracking-tighter">View our space</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
           {galleryImages.map((img, idx) => (
             <div key={idx} className={`rounded-2xl overflow-hidden shadow-lg group relative ${idx === 0 ? "md:col-span-2 md:row-span-2" : ""}`}>
                <img src={optimizeImage(img.url)} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" alt="Library" />
                <div className="absolute inset-0 bg-emerald-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                   <span className="w-10 h-10 bg-white rounded-full flex items-center justify-center text-emerald-900 font-bold tracking-widest">🔍</span>
                </div>
             </div>
           ))}
        </div>
      </section>

      {/* 5. FACILITIES SECTION */}
      <section id="facilities" className="bg-[#FAF9F6] py-40">
        <div className="max-w-7xl mx-auto px-6">
          <div className="text-center mb-20 space-y-4">
            <p className="text-emerald-600 font-black uppercase text-xs tracking-widest">Learn • Grow • Achieve</p>
            <h3 className="text-5xl font-black text-emerald-900 uppercase">Premium Facilities</h3>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
            <FeatureCard icon="📶" title="High-speed Wi-Fi" desc="Stay connected for classes, research and study material." />
            <FeatureCard icon="❄️" title="Air-conditioned" desc="A comfortable study space throughout the day." />
            <FeatureCard icon="📰" title="Daily papers" desc="English and Hindi newspapers available daily." />
            <FeatureCard icon="💧" title="RO drinking water" desc="Hot and cold purified drinking water." />
            <FeatureCard icon="☕" title="Tea & Coffee" desc="Tea and coffee vending machine on site." />
            <FeatureCard icon="🖥️" title="Private cabins" desc="Separate cabin-wise desks with a light and socket." />
          </div>
        </div>
      </section>

      {/* 6. PRICING / PLANS SECTION */}
      <section id="plans" className="max-w-7xl mx-auto px-6 py-40">
         <div className="bg-emerald-900 rounded-[4rem] p-8 md:p-20 text-white relative overflow-hidden shadow-2xl">
            <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full -mr-48 -mt-48 blur-3xl" />

            <div className="text-center mb-16 space-y-4 relative z-10">
              <h3 className="text-amber-400 font-black uppercase text-xs tracking-widest">Shift Plans</h3>
              <h4 className="text-4xl md:text-5xl font-black tracking-tight uppercase italic underline decoration-amber-400 decoration-4 underline-offset-8">Affordable Pricing</h4>
            </div>

            <div className="max-w-4xl mx-auto space-y-4 relative z-10">
              {[
                { name: "Morning Shift", time: "06:00 AM - 10:00 AM", price: "250" },
                { name: "Day Shift", time: "10:00 AM - 02:00 PM", price: "250" },
                { name: "Afternoon Shift", time: "02:00 PM - 06:00 PM", price: "250" },
                { name: "Evening Shift", time: "06:00 PM - 10:00 PM", price: "250" },
                { name: "Full Day Access", time: "06:00 AM - 10:00 PM", price: "700", highlight: true },
              ].map((shift, idx) => (
                <div key={idx} className={`group flex flex-col md:flex-row items-center justify-between p-8 ${shift.highlight ? 'bg-white text-emerald-950 shadow-xl scale-[1.03]' : 'bg-white/5 hover:bg-white/10 text-white'} rounded-3xl transition-all duration-500`}>
                   <div className="flex flex-col items-center md:items-start text-center md:text-left">
                      <span className="font-black text-xl mb-1 uppercase tracking-tight italic">{shift.name}</span>
                      <span className={`font-bold text-xs uppercase tracking-widest ${shift.highlight ? 'text-emerald-600' : 'text-emerald-300'}`}>{shift.time}</span>
                   </div>
                   <div className="mt-6 md:mt-0 flex items-center gap-8">
                      <span className="text-4xl font-black italic">₹{shift.price}</span>
                      <Link to="/login" className={`${shift.highlight ? 'bg-amber-500 text-white' : 'bg-white text-emerald-950'} px-10 py-3 rounded-xl font-black transition-all shadow-xl hover:scale-110 active:scale-95 uppercase text-xs tracking-widest`}>Select</Link>
                   </div>
                </div>
              ))}
            </div>
         </div>
      </section>

      {/* 7. FAQ SECTION */}
      <section id="faq" className="max-w-4xl mx-auto px-6 py-40">
        <div className="text-center mb-16 space-y-4">
          <p className="text-emerald-600 font-black uppercase text-xs tracking-widest">Support</p>
          <h3 className="text-5xl font-black text-emerald-900 italic tracking-tighter uppercase underline decoration-emerald-200">Common Questions</h3>
        </div>

        <div className="bg-white rounded-[3rem] p-10 md:p-16 border border-emerald-100 shadow-sm">
          <FAQItem question="What are the library timings?" answer="The library is open from 6:00 AM to 10:00 PM, Monday to Saturday." />
          <FAQItem question="How much are the monthly fees?" answer="Our single shift plans are just ₹250 per month. The Full Day Access plan is ₹700 per month." />
          <FAQItem question="Do you provide locker facilities?" answer="Yes, we provide safe lockers for students to keep their books and belongings safely." />
          <FAQItem question="Is there air conditioning in the halls?" answer="Yes, all halls are fully air-conditioned for a focused study environment." />
          <FAQItem question="Where are you located exactly?" answer="We are located at Varanasi Path, Bhabhua, Kaimur (Bihar)." />
        </div>
      </section>

      {/* 8. CONTACT SECTION */}
      <section id="contact" className="max-w-7xl mx-auto px-6 mb-40">
        <div className="bg-emerald-950 rounded-[4rem] p-10 md:p-24 text-white grid md:grid-cols-2 gap-20 items-center shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 w-64 h-64 bg-amber-400/10 rounded-full -mr-32 -mt-32 blur-3xl" />

          <div className="space-y-8 relative z-10">
            <h3 className="text-5xl font-black tracking-tight uppercase italic underline decoration-amber-400">Visit our space</h3>
            <div className="space-y-6">
              <div className="flex gap-4 items-start group">
                <span className="text-2xl">📍</span>
                <div>
                  <p className="font-black text-amber-400 uppercase text-[10px] tracking-[0.2em] mb-1">Location</p>
                  <p className="text-lg font-medium text-emerald-100 italic">{content.contactAddress}</p>
                </div>
              </div>
              <div className="flex gap-4 items-start group">
                <span className="text-2xl">📞</span>
                <div>
                  <p className="font-black text-amber-400 uppercase text-[10px] tracking-[0.2em] mb-1">Phone</p>
                  <p className="text-lg font-medium text-emerald-100 italic">{content.contactPhone}</p>
                </div>
              </div>
            </div>
            <div className="flex flex-wrap gap-4 pt-4">
              <a href={`tel:${content.contactPhone}`} className="bg-white text-emerald-900 px-8 py-4 rounded-xl font-black hover:bg-amber-400 transition-all shadow-xl uppercase text-[11px] tracking-widest">Call Office</a>
              <a href={`https://wa.me/91${content.contactPhone}`} target="_blank" rel="noreferrer" className="bg-emerald-600 text-white px-8 py-4 rounded-xl font-black hover:bg-emerald-500 transition-all shadow-xl uppercase text-[11px] tracking-widest">WhatsApp</a>
            </div>
          </div>
          <div className="aspect-square rounded-[3rem] overflow-hidden border-8 border-white/5 shadow-2xl relative group">
            <img src="https://images.unsplash.com/photo-1524758631624-e2822e304c36?auto=format&fit=crop&q=80&w=800" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110 grayscale brightness-75" alt="Map" />
            <div className="absolute inset-0 flex items-center justify-center group-hover:bg-emerald-900/20 transition-colors">
               <a href="https://maps.google.com" target="_blank" rel="noreferrer" className="bg-white text-emerald-950 px-8 py-3 rounded-full font-black text-xs shadow-2xl uppercase tracking-[0.2em]">Open in Maps</a>
            </div>
          </div>
        </div>
      </section>

      <Footer />

      {/* CUSTOM UTILS */}
      <style>{`
        html { scroll-behavior: smooth; }
        ::selection { background: #10b981; color: white; }
        .custom-scrollbar::-webkit-scrollbar { width: 4px; }
        .custom-scrollbar::-webkit-scrollbar-track { background: rgba(255,255,255,0.05); }
        .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); border-radius: 10px; }
      `}</style>
    </div>
  );
};

export default HomeModern;