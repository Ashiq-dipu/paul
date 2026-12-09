import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { ArrowRight, Check, Mail, MapPin, Clock, ShieldCheck, Calendar } from 'lucide-react';
import HeroVideoBackground from '../components/HeroVideoBackground';

export default function BookingPage() {
  const [searchParams] = useSearchParams();
  const preselectedTopic = searchParams.get('topic') || '';

  const [formData, setFormData] = useState({
    name: '',
    email: '',
    organization: '',
    phone: '',
    eventType: 'Keynote',
    eventDate: '',
    location: '',
    audienceSize: '',
    budgetRange: '',
    message: preselectedTopic ? `Interested in: ${preselectedTopic}` : '',
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (preselectedTopic) {
      setFormData((prev) => ({
        ...prev,
        message: prev.message || `Interested in: ${preselectedTopic}`,
      }));
    }
  }, [preselectedTopic]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#0B0A09] text-white selection:bg-[#2D0891] selection:text-white">
      {/* ========================================================
          1. CINEMATIC BOOKING HERO (MIDDLE-BOTTOM STRUCTURE)
      ======================================================== */}
      <section className="relative w-full min-h-[58svh] flex flex-col justify-end pt-28 pb-10 overflow-hidden bg-[#0B0A09] text-white">
        <HeroVideoBackground
          videoId="CneedVA6X4k"
          title="Book Dr. Paul Miller"
        />

        <div className="relative z-10 max-w-[1240px] mx-auto px-6 sm:px-12 w-full text-center flex flex-col items-center space-y-5">
          <h1 className="font-archivo text-4xl sm:text-6xl lg:text-7xl xl:text-8xl font-black uppercase tracking-tight text-white leading-none drop-shadow-[0_10px_30px_rgba(0,0,0,0.9)]">
            Book Dr. Paul Miller
          </h1>
          <p className="font-mono text-xs sm:text-sm uppercase tracking-[0.2em] text-white/80 font-semibold max-w-3xl">
            KEYNOTES · WORKSHOPS · DISTRICT RESIDENCIES · EXECUTIVE ADVISORY
          </p>
        </div>
      </section>

      {/* ========================================================
          2. BOOKING FORM & EXECUTIVE DETAILS
      ======================================================== */}
      <section id="book" className="py-16 sm:py-24 border-t border-white/10">
        <div className="max-w-[1240px] mx-auto px-6 sm:px-12">
          <div className="grid lg:grid-cols-12 gap-10 items-start">
            
            {/* Left Sidebar: Booking Info (4 Cols) */}
            <div className="lg:col-span-4 space-y-6">
              <div className="space-y-3">
                <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#A78BFA] font-bold block">
                  MAINSTAGE CALENDAR INQUIRY
                </span>
                <h2 className="font-archivo text-3xl sm:text-4xl font-black uppercase tracking-tight text-white">
                  Reserve Your Date
                </h2>
                <p className="text-base text-white/75 leading-relaxed font-light">
                  Submit your event details and Dr. Miller’s executive booking team will respond with availability, customized formats, and honorarium options.
                </p>
              </div>

              <div className="p-6 sm:p-7 rounded-2xl bg-[#141210] border border-white/10 space-y-5">
                <div className="flex items-start gap-3.5">
                  <Clock className="w-5 h-5 text-[#A78BFA] shrink-0 mt-1" />
                  <div>
                    <p className="font-mono uppercase text-xs tracking-wider text-white/55">Response Time</p>
                    <p className="text-base sm:text-lg text-white font-semibold mt-0.5">Within 24 Business Hours</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <Mail className="w-5 h-5 text-[#A78BFA] shrink-0 mt-1" />
                  <div>
                    <p className="font-mono uppercase text-xs tracking-wider text-white/55">Direct Office</p>
                    <a href="mailto:hello@drpmiller.com" className="text-base sm:text-lg text-white hover:text-[#A78BFA] font-semibold mt-0.5 block">
                      hello@drpmiller.com
                    </a>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <MapPin className="w-5 h-5 text-[#A78BFA] shrink-0 mt-1" />
                  <div>
                    <p className="font-mono uppercase text-xs tracking-wider text-white/55">Travel Hub</p>
                    <p className="text-base sm:text-lg text-white font-semibold mt-0.5">Baltimore / Washington D.C. (Worldwide)</p>
                  </div>
                </div>
                <div className="flex items-start gap-3.5">
                  <ShieldCheck className="w-5 h-5 text-[#A78BFA] shrink-0 mt-1" />
                  <div>
                    <p className="font-mono uppercase text-xs tracking-wider text-white/55">Alignment Included</p>
                    <p className="text-base sm:text-lg text-white font-semibold mt-0.5">Pre-event Leadership Discovery Call</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Main Form Card (8 Cols) */}
            <div className="lg:col-span-8 bg-[#12100E] border border-white/10 rounded-3xl p-6 sm:p-10 shadow-2xl">
              {submitted ? (
                <div className="text-center py-12 space-y-5">
                  <div className="w-14 h-14 rounded-full bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 flex items-center justify-center mx-auto">
                    <Check className="w-7 h-7" />
                  </div>
                  <div className="space-y-2">
                    <span className="font-mono text-xs uppercase tracking-widest text-emerald-400 font-bold">
                      Inquiry Received
                    </span>
                    <h3 className="font-archivo font-black text-2xl sm:text-3xl uppercase text-white">
                      Request Dispatched
                    </h3>
                    <p className="text-sm text-white/70 max-w-md mx-auto leading-relaxed">
                      Dr. Paul Miller’s executive speaker management team has received your dates for{' '}
                      <span className="text-white font-semibold">{formData.organization || 'your event'}</span>{' '}
                      and will respond to <span className="text-white font-semibold">{formData.email}</span> within 24 business hours.
                    </p>
                  </div>
                  <div className="pt-4 flex flex-wrap items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setSubmitted(false)}
                      className="px-7 py-3 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-archivo font-bold text-xs uppercase tracking-wider cursor-pointer transition-colors"
                    >
                      Submit Another Inquiry
                    </button>
                    <Link
                      to="/"
                      className="px-7 py-3 rounded-full border border-white/20 hover:bg-white/10 text-white font-mono text-xs uppercase tracking-wider transition-colors"
                    >
                      Return Home
                    </Link>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleSubmit} className="space-y-5 font-mono text-xs">
                  {/* Row 1: Your Name & Email */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Your Name *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Your full name"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Email *
                      </label>
                      <input
                        type="email"
                        required
                        value={formData.email}
                        onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                        placeholder="you@organization.com"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Row 2: Organization & Phone */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Organization *
                      </label>
                      <input
                        type="text"
                        required
                        value={formData.organization}
                        onChange={(e) => setFormData({ ...formData, organization: e.target.value })}
                        placeholder="Company, School, or Org"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Phone
                      </label>
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                        placeholder="(555) 000-0000"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Row 3: Event Type & Event Date */}
                  <div className="grid sm:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Event Type *
                      </label>
                      <select
                        required
                        value={formData.eventType}
                        onChange={(e) => setFormData({ ...formData, eventType: e.target.value })}
                        className="w-full px-4 py-3 rounded-xl bg-[#0B0A09] border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      >
                        <option value="Keynote">Keynote</option>
                        <option value="Workshop">Workshop</option>
                        <option value="Panel / Fireside">Panel / Fireside</option>
                        <option value="School / District Residency">School / District Residency</option>
                        <option value="Corporate / Conference">Corporate / Conference</option>
                        <option value="Faith / Community Event">Faith / Community Event</option>
                        <option value="Other">Other</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Event Date
                      </label>
                      <input
                        type="text"
                        value={formData.eventDate}
                        onChange={(e) => setFormData({ ...formData, eventDate: e.target.value })}
                        placeholder="e.g. March 14, 2026"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Row 4: Location, Audience Size & Budget Range */}
                  <div className="grid sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Location
                      </label>
                      <input
                        type="text"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        placeholder="City, State / Virtual"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Audience Size
                      </label>
                      <input
                        type="text"
                        value={formData.audienceSize}
                        onChange={(e) => setFormData({ ...formData, audienceSize: e.target.value })}
                        placeholder="e.g. 500"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                    <div>
                      <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                        Budget Range
                      </label>
                      <input
                        type="text"
                        value={formData.budgetRange}
                        onChange={(e) => setFormData({ ...formData, budgetRange: e.target.value })}
                        placeholder="Optional"
                        className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                      />
                    </div>
                  </div>

                  {/* Row 5: Tell Us About Your Event */}
                  <div>
                    <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                      Tell Us About Your Event *
                    </label>
                    <textarea
                      rows={4}
                      required
                      value={formData.message}
                      onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                      placeholder="Share your event goals, theme, and any key details..."
                      className="w-full px-4 py-3 rounded-xl bg-black/50 border border-white/15 focus:border-[#7C3AED] text-white font-sans text-sm outline-none transition-colors"
                    />
                  </div>

                  <div className="pt-2">
                    <button
                      type="submit"
                      className="w-full py-4 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-archivo font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl shadow-[#2D0891]/30 active:scale-[0.99]"
                    >
                      <Calendar className="w-4 h-4" />
                      <span>Request Dr. Miller</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </form>
              )}
            </div>

          </div>
        </div>
      </section>
    </div>
  );
}
