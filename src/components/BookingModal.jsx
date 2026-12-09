import React, { useState, useEffect } from 'react';
import { X, ArrowRight, Check } from 'lucide-react';

export default function BookingModal({ isOpen, onClose, preselectedKeynote }) {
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
    message: preselectedKeynote ? `Interested in: ${preselectedKeynote}` : ''
  });

  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    if (preselectedKeynote) {
      setFormData(prev => ({
        ...prev,
        message: prev.message || `Interested in: ${preselectedKeynote}`
      }));
    }
  }, [preselectedKeynote]);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && isOpen) {
        onClose?.();
      }
    };
    if (isOpen) {
      document.body.style.overflow = 'hidden';
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitted(true);
  };

  const handleClose = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    setSubmitted(false);
    onClose?.();
  };

  return (
    <div 
      className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6 bg-black/90 backdrop-blur-xl overflow-y-auto animate-fadeIn"
      onClick={handleClose}
      role="dialog"
      aria-modal="true"
    >
      {/* Background overlay click trap */}
      <div className="absolute inset-0" aria-hidden="true" />

      {/* Modal Dialog Card (Stop propagation so clicking inside doesn't close) */}
      <div 
        onClick={(e) => e.stopPropagation()}
        className="relative z-10 w-full max-w-xl bg-[#0E1017] border border-white/20 rounded-2xl overflow-hidden shadow-2xl my-8 text-white"
      >
        {/* Header */}
        <div className="p-6 sm:p-8 pb-6 border-b border-white/10 flex items-start justify-between bg-[#090A0E]">
          <div>
            <span className="font-mono text-[10px] uppercase tracking-widest text-amber-400 block mb-1">
              MAINSTAGE CALENDAR INQUIRY
            </span>
            <h3 className="font-archivo font-black text-2xl sm:text-3xl uppercase text-white">
              Book Dr. Paul Miller
            </h3>
          </div>
          <button
            type="button"
            onClick={handleClose}
            aria-label="Close dialog"
            className="p-2 rounded-full text-white/60 hover:text-white hover:bg-white/15 transition-all cursor-pointer active:scale-95"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 sm:p-8">
          {submitted ? (
            <div className="text-center py-10 space-y-4">
              <div className="w-12 h-12 rounded bg-white text-black flex items-center justify-center mx-auto">
                <Check className="w-6 h-6" />
              </div>
              <h4 className="font-archivo font-bold text-2xl uppercase text-white">
                Request Dispatched
              </h4>
              <p className="text-xs sm:text-sm text-white/70 max-w-sm mx-auto leading-relaxed font-light">
                Dr. Paul Miller’s executive speaker management team has received your dates and will respond with customized engagement options and availability within 24 business hours.
              </p>
              <button
                type="button"
                onClick={handleClose}
                className="mt-6 px-8 py-3 rounded-full bg-white text-black font-archivo font-bold text-xs uppercase tracking-wider cursor-pointer hover:bg-slate-200 transition-colors"
              >
                Done
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4 font-mono text-xs">
              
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
                    onChange={e => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Your full name"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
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
                    onChange={e => setFormData({ ...formData, email: e.target.value })}
                    placeholder="you@organization.com"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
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
                    onChange={e => setFormData({ ...formData, organization: e.target.value })}
                    placeholder="Company, School, or Org"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                    Phone
                  </label>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={e => setFormData({ ...formData, phone: e.target.value })}
                    placeholder="(555) 000-0000"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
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
                    onChange={e => setFormData({ ...formData, eventType: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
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
                    onChange={e => setFormData({ ...formData, eventDate: e.target.value })}
                    placeholder="e.g. March 14, 2026"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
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
                    onChange={e => setFormData({ ...formData, location: e.target.value })}
                    placeholder="City, State / Virtual"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                    Audience Size
                  </label>
                  <input
                    type="text"
                    value={formData.audienceSize}
                    onChange={e => setFormData({ ...formData, audienceSize: e.target.value })}
                    placeholder="e.g. 500"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                    Budget Range
                  </label>
                  <input
                    type="text"
                    value={formData.budgetRange}
                    onChange={e => setFormData({ ...formData, budgetRange: e.target.value })}
                    placeholder="Optional"
                    className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Row 5: Tell Us About Your Event */}
              <div>
                <label className="block text-white/70 uppercase tracking-wider mb-1.5 text-[10px]">
                  Tell Us About Your Event *
                </label>
                <textarea
                  rows={3}
                  required
                  value={formData.message}
                  onChange={e => setFormData({ ...formData, message: e.target.value })}
                  placeholder="Share your event goals, theme, and any key details..."
                  className="w-full px-3.5 py-2.5 rounded bg-black/50 border border-white/15 focus:border-white text-white font-sans text-sm outline-none transition-colors"
                />
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  className="w-full py-4 rounded-full bg-white hover:bg-slate-200 text-black font-archivo font-bold text-xs uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-xl active:scale-[0.99]"
                >
                  <span>Request Dr. Miller</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>

            </form>
          )}
        </div>

      </div>
    </div>
  );
}
