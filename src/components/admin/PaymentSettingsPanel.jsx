import React, { useState, useEffect } from 'react';
import { CreditCard, KeyRound, Eye, EyeOff, Save, CheckCircle2, AlertTriangle, ShieldCheck } from 'lucide-react';
import { fetchAdminPaymentSettings, saveAdminPaymentSettings } from '../../services/paymentApi';

export default function PaymentSettingsPanel({ adminKey, onSaved }) {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [showStripeSecret, setShowStripeSecret] = useState(false);
  const [showPaypalSecret, setShowPaypalSecret] = useState(false);

  const [form, setForm] = useState({
    stripePublishableKey: '',
    stripeSecretKey: '',
    paypalClientId: '',
    paypalClientSecret: '',
    paypalMode: 'sandbox',
    currency: 'USD',
    hasStripeSecret: false,
    hasPaypalSecret: false,
    updatedAt: null,
  });

  useEffect(() => {
    let mounted = true;
    setIsLoading(true);
    fetchAdminPaymentSettings(adminKey)
      .then((data) => {
        if (!mounted) return;
        setForm({
          stripePublishableKey: data.stripePublishableKey || '',
          stripeSecretKey: data.stripeSecretKey || '',
          paypalClientId: data.paypalClientId || '',
          paypalClientSecret: data.paypalClientSecret || '',
          paypalMode: data.paypalMode === 'live' ? 'live' : 'sandbox',
          currency: data.currency || 'USD',
          hasStripeSecret: Boolean(data.hasStripeSecret),
          hasPaypalSecret: Boolean(data.hasPaypalSecret),
          updatedAt: data.updatedAt || null,
        });
      })
      .catch((err) => {
        if (mounted) setErrorMsg(err.message || 'Failed to load payment settings.');
      })
      .finally(() => {
        if (mounted) setIsLoading(false);
      });

    return () => {
      mounted = false;
    };
  }, [adminKey]);

  const handleSave = async (e) => {
    e.preventDefault();
    setErrorMsg('');
    setIsSaving(true);
    try {
      const updated = await saveAdminPaymentSettings(adminKey, {
        stripePublishableKey: form.stripePublishableKey,
        stripeSecretKey: form.stripeSecretKey,
        paypalClientId: form.paypalClientId,
        paypalClientSecret: form.paypalClientSecret,
        paypalMode: form.paypalMode,
        currency: form.currency,
      });
      setForm({
        stripePublishableKey: updated.stripePublishableKey || '',
        stripeSecretKey: updated.stripeSecretKey || '',
        paypalClientId: updated.paypalClientId || '',
        paypalClientSecret: updated.paypalClientSecret || '',
        paypalMode: updated.paypalMode === 'live' ? 'live' : 'sandbox',
        currency: updated.currency || 'USD',
        hasStripeSecret: Boolean(updated.hasStripeSecret),
        hasPaypalSecret: Boolean(updated.hasPaypalSecret),
        updatedAt: updated.updatedAt || null,
      });
      if (onSaved) onSaved('Payment gateway API settings saved and active!');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to save payment settings.');
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="p-12 text-center font-mono text-xs text-white/50 bg-[#141210] border border-white/10 rounded-2xl">
        Loading payment gateway configuration...
      </div>
    );
  }

  const stripeReady = Boolean(form.stripePublishableKey && (form.hasStripeSecret || (form.stripeSecretKey && !form.stripeSecretKey.includes('••••'))));
  const paypalReady = Boolean(form.paypalClientId && (form.hasPaypalSecret || (form.paypalClientSecret && !form.paypalClientSecret.includes('••••'))));

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {errorMsg && (
        <div className="p-4 rounded-xl bg-red-500/15 border border-red-500/30 text-red-300 text-xs flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="grid lg:grid-cols-2 gap-6">
        {/* STRIPE CARD */}
        <div className="p-6 rounded-2xl bg-[#141210] border border-white/10 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#2D0891]/40 border border-[#7C3AED]/40 flex items-center justify-center text-[#A78BFA]">
                <CreditCard className="w-5 h-5" />
              </div>
              <div>
                <h2 className="font-archivo text-lg font-bold text-white">Stripe API</h2>
                <p className="font-mono text-[10px] text-white/50 uppercase">
                  Credit Cards · Apple Pay · Google Pay
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase font-bold ${
                stripeReady
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-white/10 text-white/60'
              }`}
            >
              {stripeReady ? 'Connected' : 'Not Configured'}
            </span>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                Stripe Publishable Key
              </label>
              <input
                type="text"
                value={form.stripePublishableKey}
                onChange={(e) => setForm((p) => ({ ...p, stripePublishableKey: e.target.value }))}
                placeholder="pk_test_... or pk_live_..."
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-white/30 focus:outline-none focus:border-[#7C3AED]"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                Stripe Secret Key
              </label>
              <div className="relative">
                <input
                  type={showStripeSecret ? 'text' : 'password'}
                  value={form.stripeSecretKey}
                  onChange={(e) => setForm((p) => ({ ...p, stripeSecretKey: e.target.value }))}
                  placeholder={form.hasStripeSecret ? 'Saved (paste new key to replace)' : 'sk_test_... or sk_live_...'}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-white/30 focus:outline-none focus:border-[#7C3AED]"
                />
                <button
                  type="button"
                  onClick={() => setShowStripeSecret((v) => !v)}
                  className="absolute right-3 top-3 text-white/40 hover:text-white cursor-pointer"
                  title={showStripeSecret ? 'Hide' : 'Show'}
                >
                  {showStripeSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-white/45">
                Found in Stripe Dashboard → Developers → API Keys. Secret key is stored server-side only.
              </p>
            </div>
          </div>
        </div>

        {/* PAYPAL CARD */}
        <div className="p-6 rounded-2xl bg-[#141210] border border-white/10 space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#0070BA]/20 border border-[#0070BA]/40 flex items-center justify-center font-archivo font-black italic text-[#60A5FA] text-lg">
                P
              </div>
              <div>
                <h2 className="font-archivo text-lg font-bold text-white">PayPal API</h2>
                <p className="font-mono text-[10px] text-white/50 uppercase">
                  PayPal Express · Pay Later
                </p>
              </div>
            </div>
            <span
              className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase font-bold ${
                paypalReady
                  ? 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30'
                  : 'bg-white/10 text-white/60'
              }`}
            >
              {paypalReady ? `Connected (${form.paypalMode})` : 'Not Configured'}
            </span>
          </div>

          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                  Environment Mode
                </label>
                <select
                  value={form.paypalMode}
                  onChange={(e) => setForm((p) => ({ ...p, paypalMode: e.target.value }))}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#0070BA]"
                >
                  <option value="sandbox">Sandbox (Testing)</option>
                  <option value="live">Live (Production)</option>
                </select>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                  Store Currency
                </label>
                <select
                  value={form.currency}
                  onChange={(e) => setForm((p) => ({ ...p, currency: e.target.value }))}
                  className="w-full px-3.5 py-3 rounded-xl bg-[#1A1715] border border-white/10 text-xs font-mono text-white focus:outline-none focus:border-[#0070BA]"
                >
                  <option value="USD">USD ($)</option>
                  <option value="CAD">CAD ($)</option>
                  <option value="GBP">GBP (£)</option>
                  <option value="EUR">EUR (€)</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                PayPal Client ID
              </label>
              <input
                type="text"
                value={form.paypalClientId}
                onChange={(e) => setForm((p) => ({ ...p, paypalClientId: e.target.value }))}
                placeholder="Paste PayPal REST App Client ID"
                className="w-full px-4 py-3 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-white/30 focus:outline-none focus:border-[#0070BA]"
              />
            </div>

            <div>
              <label className="block font-mono text-[11px] uppercase text-white/65 mb-1.5">
                PayPal Client Secret
              </label>
              <div className="relative">
                <input
                  type={showPaypalSecret ? 'text' : 'password'}
                  value={form.paypalClientSecret}
                  onChange={(e) => setForm((p) => ({ ...p, paypalClientSecret: e.target.value }))}
                  placeholder={form.hasPaypalSecret ? 'Saved (paste new secret to replace)' : 'Paste PayPal REST App Secret'}
                  className="w-full pl-4 pr-11 py-3 rounded-xl bg-white/5 border border-white/10 text-xs font-mono text-white placeholder-white/30 focus:outline-none focus:border-[#0070BA]"
                />
                <button
                  type="button"
                  onClick={() => setShowPaypalSecret((v) => !v)}
                  className="absolute right-3 top-3 text-white/40 hover:text-white cursor-pointer"
                  title={showPaypalSecret ? 'Hide' : 'Show'}
                >
                  {showPaypalSecret ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="mt-1.5 text-[11px] text-white/45">
                Found in PayPal Developer Dashboard → Apps &amp; Credentials.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Save Bar */}
      <div className="p-5 rounded-2xl bg-[#141210] border border-white/10 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5 text-xs text-white/60">
          <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>
            Keys are saved securely on your backend server and take effect immediately on Checkout.
            {form.updatedAt && (
              <span className="ml-2 text-white/40 font-mono text-[11px]">
                Last updated: {new Date(form.updatedAt).toLocaleString()}
              </span>
            )}
          </span>
        </div>

        <button
          type="submit"
          disabled={isSaving}
          className="px-7 py-3.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs font-bold uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-[#2D0891]/30 cursor-pointer disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{isSaving ? 'Saving Keys...' : 'Save Payment API Settings'}</span>
        </button>
      </div>
    </form>
  );
}
