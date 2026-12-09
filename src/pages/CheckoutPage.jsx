import React, { useState, useRef, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CheckCircle,
  ShieldCheck,
  Lock,
  Truck,
  CreditCard,
  ArrowLeft,
  ShoppingBag,
  Check,
  Copy,
  AlertCircle,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { isStripeConfigured, isPayPalConfigured } from '../config/paymentConfig';
import { fetchPaymentServerConfig } from '../services/paymentApi';
import { createOrderOnServer } from '../services/orderApi';
import StripeCheckoutForm from '../components/payments/StripeCheckoutForm';
import PayPalCheckoutButtons from '../components/payments/PayPalCheckoutButtons';

export default function CheckoutPage() {
  const navigate = useNavigate();
  const { cart, subtotal, itemCount, clearCart } = useCart();

  const formRef = useRef(null);
  const [shippingMethod, setShippingMethod] = useState('standard');
  const [paymentGateway, setPaymentGateway] = useState('stripe');
  const [orderComplete, setOrderComplete] = useState(false);
  const [orderData, setOrderData] = useState(null);
  const [copiedOrder, setCopiedOrder] = useState(false);
  const [runtimeConfig, setRuntimeConfig] = useState(null);
  const [fieldErrors, setFieldErrors] = useState({});
  const [validationBanner, setValidationBanner] = useState('');

  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    address: '',
    apt: '',
    city: '',
    state: '',
    zip: '',
  });

  useEffect(() => {
    fetchPaymentServerConfig()
      .then((cfg) => setRuntimeConfig(cfg))
      .catch(() => {});
  }, []);

  const stripeLive = Boolean(runtimeConfig?.stripeConfigured || isStripeConfigured);
  const paypalLive = Boolean(runtimeConfig?.paypalConfigured || isPayPalConfigured);

  // Shipping & Totals
  const freeShipping = subtotal >= 75;
  const shippingCost =
    shippingMethod === 'priority' ? 12.99 : freeShipping ? 0 : 5.99;
  const estimatedTax = Number((subtotal * 0.08).toFixed(2));
  const orderTotal = (subtotal + shippingCost + estimatedTax).toFixed(2);

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        if (Object.keys(next).length === 0) setValidationBanner('');
        return next;
      });
    }
  };

  const validateForm = () => {
    const errors = {};
    const missingLabels = [];

    if (!formData.firstName.trim()) {
      errors.firstName = 'First name is required';
      missingLabels.push('First Name');
    }
    if (!formData.lastName.trim()) {
      errors.lastName = 'Last name is required';
      missingLabels.push('Last Name');
    }
    if (!formData.email.trim() || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = 'Enter a valid email address';
      missingLabels.push('Email Address');
    }
    if (!formData.address.trim()) {
      errors.address = 'Street address is required';
      missingLabels.push('Street Address');
    }
    if (!formData.city.trim()) {
      errors.city = 'City is required';
      missingLabels.push('City');
    }
    if (!formData.state.trim()) {
      errors.state = 'State / Region is required';
      missingLabels.push('State / Region');
    }
    if (!formData.zip.trim()) {
      errors.zip = 'ZIP / Postal code is required';
      missingLabels.push('ZIP / Postal Code');
    }

    setFieldErrors(errors);

    if (missingLabels.length > 0) {
      setValidationBanner(
        `Please fill out the required field${missingLabels.length > 1 ? 's' : ''} before continuing: ${missingLabels.join(', ')}.`
      );
      const firstKey = Object.keys(errors)[0];
      const firstEl = formRef.current?.querySelector(`[name="${firstKey}"]`);
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: 'smooth', block: 'center' });
        firstEl.focus();
      }
      return false;
    }

    setValidationBanner('');
    return true;
  };

  const inputClass = (name) =>
    `w-full px-4 py-3 rounded-xl text-white placeholder-white/40 text-xs focus:outline-none transition-all ${
      fieldErrors[name]
        ? 'bg-red-500/10 border-2 border-red-500 ring-2 ring-red-500/25 focus:border-red-400'
        : 'bg-white/5 border border-white/10 focus:border-[#7C3AED]'
    }`;

  const finalizeOrder = ({ gateway, transactionId }) => {
    const randomOrderNum = Math.floor(100000 + Math.random() * 900000);
    const generatedOrder = {
      orderId: `DPM-${randomOrderNum}`,
      gateway,
      transactionId,
      customerName:
        `${formData.firstName} ${formData.lastName}`.trim() || 'Valued Supporter',
      email: formData.email || 'customer@example.com',
      address: `${formData.address}${formData.apt ? ', ' + formData.apt : ''}, ${formData.city}, ${formData.state} ${formData.zip}`,
      items: [...cart],
      total: orderTotal,
      shippingMethod:
        shippingMethod === 'priority'
          ? 'Priority Express (2-3 Days)'
          : 'Standard Ground (3-5 Days)',
      placedAt: new Date().toLocaleDateString('en-US', {
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
    };

    setOrderData(generatedOrder);
    setOrderComplete(true);
    clearCart();
    window.scrollTo({ top: 0, behavior: 'smooth' });

    createOrderOnServer({
      ...generatedOrder,
      phone: formData.phone,
      subtotal,
      shippingCost,
      tax: estimatedTax,
    }).catch(() => {});
  };

  const handleSandboxSubmit = (gatewayLabel) => {
    const mockTx = `SIM-${Math.random().toString(36).substring(2, 10).toUpperCase()}`;
    finalizeOrder({ gateway: gatewayLabel, transactionId: mockTx });
  };

  const copyOrderId = () => {
    if (orderData?.orderId) {
      navigator.clipboard.writeText(orderData.orderId);
      setCopiedOrder(true);
      setTimeout(() => setCopiedOrder(false), 2000);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B0A09] text-white pt-28 pb-20 selection:bg-[#2D0891] selection:text-white">
      <div className="max-w-[1280px] mx-auto px-6 sm:px-10 space-y-8">
        
        {/* Top Page Header */}
        <div className="flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-white/10">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-[#2D0891] flex items-center justify-center text-white shadow-lg shadow-[#2D0891]/30">
              {orderComplete ? (
                <CheckCircle className="w-5 h-5 text-emerald-400" />
              ) : (
                <Lock className="w-5 h-5" />
              )}
            </div>
            <div>
              <h1 className="font-archivo text-2xl sm:text-3xl font-black uppercase tracking-tight">
                {orderComplete ? 'Order Confirmation' : 'Secure Checkout'}
              </h1>
              <p className="font-mono text-[11px] text-white/55 uppercase tracking-wider flex items-center gap-1.5 mt-0.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>256-Bit Encrypted · Official Store</span>
              </p>
            </div>
          </div>

          <Link
            to="/shop"
            className="px-4 py-2.5 rounded-full border border-white/15 hover:border-white/35 hover:bg-white/5 text-xs font-mono uppercase tracking-wider flex items-center gap-2 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Shop</span>
          </Link>
        </div>

        {/* ========================================================
            STATE A: ORDER CONFIRMATION
        ======================================================== */}
        {orderComplete && orderData ? (
          <div className="bg-[#12100E] border border-white/10 rounded-3xl p-6 sm:p-10 max-w-3xl mx-auto space-y-8">
            <div className="flex flex-col items-center justify-center text-center space-y-3 pb-6 border-b border-white/10">
              <div className="w-16 h-16 rounded-full bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shadow-lg shadow-emerald-500/10">
                <Check className="w-8 h-8 stroke-[3]" />
              </div>
              <div className="space-y-1">
                <span className="font-mono text-xs uppercase tracking-widest text-emerald-400 font-bold">
                  Order Received Successfully
                </span>
                <h2 className="font-archivo text-2xl sm:text-3xl font-black text-white">
                  Thank You, {orderData.customerName}!
                </h2>
                <p className="text-sm text-white/70 max-w-md mx-auto">
                  Your official Dr. Paul Miller merchandise order has been processed. Updates will be sent to{' '}
                  <span className="text-white font-semibold">{orderData.email}</span>.
                </p>
              </div>

              <div className="flex items-center gap-2 px-4 py-2 rounded-full bg-white/5 border border-white/10 text-xs font-mono">
                <span className="text-white/50">ORDER ID:</span>
                <span className="font-bold text-[#A78BFA]">{orderData.orderId}</span>
                <button
                  onClick={copyOrderId}
                  className="p-1 hover:text-[#A78BFA] transition-colors cursor-pointer text-white/60"
                  title="Copy Order ID"
                >
                  {copiedOrder ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>
            </div>

            <div className="grid sm:grid-cols-2 gap-6 bg-white/[0.03] border border-white/10 rounded-2xl p-6 text-xs font-mono">
              <div className="space-y-2 text-left">
                <span className="text-white/40 uppercase tracking-wider block">Shipping To</span>
                <p className="text-white font-sans text-sm font-semibold">{orderData.customerName}</p>
                <p className="text-white/70 font-sans leading-relaxed">{orderData.address}</p>
                <p className="text-white/50 pt-1 flex items-center gap-1.5 font-sans">
                  <Truck className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>{orderData.shippingMethod}</span>
                </p>
              </div>

              <div className="space-y-2 text-left sm:text-right border-t sm:border-t-0 sm:border-l border-white/10 pt-4 sm:pt-0 sm:pl-6">
                <span className="text-white/40 uppercase tracking-wider block">Order Details</span>
                <p className="text-white font-sans text-sm">Placed: {orderData.placedAt}</p>
                <p className="text-white/70 font-sans">
                  Gateway: <span className="text-white font-semibold">{orderData.gateway}</span>
                </p>
                <p className="text-white/50 font-mono text-[11px]">TX: {orderData.transactionId}</p>
                <p className="text-white/70 font-sans">
                  Total Paid: <span className="font-bold text-white text-base">${orderData.total}</span>
                </p>
              </div>
            </div>

            <div className="space-y-3 text-left">
              <h3 className="font-mono text-xs uppercase tracking-wider text-white/50">
                Purchased Items ({orderData.items.reduce((s, i) => s + i.quantity, 0)})
              </h3>
              <div className="divide-y divide-white/5 border border-white/10 rounded-2xl bg-white/[0.02] overflow-hidden">
                {orderData.items.map((item, idx) => (
                  <div key={idx} className="p-3.5 flex items-center gap-4">
                    <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.img || item.cdnImg}
                        alt={item.name}
                        onError={(e) => {
                          if (item.cdnImg && e.currentTarget.src !== item.cdnImg) {
                            e.currentTarget.src = item.cdnImg;
                          }
                        }}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-xs font-bold text-white truncate">{item.name}</p>
                      <p className="font-mono text-[11px] text-white/50">
                        Size: {item.size} · Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-white">
                      ${(item.priceNum * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-2 flex justify-center">
              <button
                onClick={() => navigate('/shop')}
                className="px-8 py-3.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs uppercase font-bold tracking-wider transition-all shadow-lg shadow-[#2D0891]/30 cursor-pointer"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        ) : cart.length === 0 ? (
          /* ========================================================
             STATE B: EMPTY CART
          ======================================================== */
          <div className="bg-[#12100E] border border-white/10 rounded-3xl p-12 text-center max-w-xl mx-auto space-y-5">
            <div className="w-16 h-16 rounded-full bg-white/5 border border-white/10 flex items-center justify-center mx-auto text-white/40">
              <ShoppingBag className="w-7 h-7" />
            </div>
            <div className="space-y-1.5">
              <h2 className="font-archivo text-xl font-bold text-white">
                Your bag is currently empty
              </h2>
              <p className="text-xs text-white/60 leading-relaxed">
                Add items from the official Gutter to Greatness shop before proceeding to checkout.
              </p>
            </div>
            <Link
              to="/shop"
              className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs font-bold uppercase tracking-wider transition-all"
            >
              Browse Shop
            </Link>
          </div>
        ) : (
          /* ========================================================
             STATE C: FULL-PAGE CHECKOUT FORM & SUMMARY
          ======================================================== */
          <form
            ref={formRef}
            onSubmit={(e) => e.preventDefault()}
            className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start"
          >
            {/* Left Column: Customer, Shipping & Payment (7 Cols) */}
            <div className="lg:col-span-7 bg-[#12100E] border border-white/10 rounded-3xl p-6 sm:p-8 space-y-7">
              
              {/* Noticeable Validation Notification */}
              {validationBanner && (
                <div
                  role="alert"
                  className="p-4 rounded-2xl bg-red-500/15 border-2 border-red-500/60 text-red-200 text-xs flex items-start gap-3 shadow-lg shadow-red-500/10 animate-pulse"
                >
                  <AlertCircle className="w-5 h-5 text-red-400 shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="font-mono font-bold uppercase tracking-wider text-red-300">
                      Required Information Missing
                    </p>
                    <p className="leading-relaxed text-white/90">{validationBanner}</p>
                  </div>
                </div>
              )}

              {/* 1. Contact Information */}
              <div className="space-y-3">
                <h2 className="font-mono text-xs uppercase tracking-wider text-white/75 font-bold flex items-center gap-2">
                  <span className="w-5 h-5 rounded-full bg-[#2D0891] flex items-center justify-center text-[10px] text-white">
                    1
                  </span>
                  Contact Information
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="text"
                      name="firstName"
                      required
                      placeholder="First Name *"
                      value={formData.firstName}
                      onChange={handleInputChange}
                      className={inputClass('firstName')}
                    />
                    {fieldErrors.firstName && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.firstName}</p>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      name="lastName"
                      required
                      placeholder="Last Name *"
                      value={formData.lastName}
                      onChange={handleInputChange}
                      className={inputClass('lastName')}
                    />
                    {fieldErrors.lastName && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.lastName}</p>
                    )}
                  </div>
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="Email Address (for tracking updates) *"
                      value={formData.email}
                      onChange={handleInputChange}
                      className={inputClass('email')}
                    />
                    {fieldErrors.email && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.email}</p>
                    )}
                  </div>
                  <div>
                    <input
                      type="tel"
                      name="phone"
                      placeholder="Phone Number (optional)"
                      value={formData.phone}
                      onChange={handleInputChange}
                      className={inputClass('phone')}
                    />
                  </div>
                </div>
              </div>

              {/* 2. Shipping Address */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <h2 className="font-mono text-xs uppercase tracking-wider text-white/75 font-bold flex items-center gap-2 pt-3">
                  <span className="w-5 h-5 rounded-full bg-[#2D0891] flex items-center justify-center text-[10px] text-white">
                    2
                  </span>
                  Shipping Address
                </h2>
                <div>
                  <input
                    type="text"
                    name="address"
                    required
                    placeholder="Street Address *"
                    value={formData.address}
                    onChange={handleInputChange}
                    className={inputClass('address')}
                  />
                  {fieldErrors.address && (
                    <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.address}</p>
                  )}
                </div>
                <div className="grid sm:grid-cols-3 gap-3">
                  <div>
                    <input
                      type="text"
                      name="city"
                      required
                      placeholder="City *"
                      value={formData.city}
                      onChange={handleInputChange}
                      className={inputClass('city')}
                    />
                    {fieldErrors.city && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.city}</p>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      name="state"
                      required
                      placeholder="State / Region *"
                      value={formData.state}
                      onChange={handleInputChange}
                      className={inputClass('state')}
                    />
                    {fieldErrors.state && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.state}</p>
                    )}
                  </div>
                  <div>
                    <input
                      type="text"
                      name="zip"
                      required
                      placeholder="ZIP / Postal Code *"
                      value={formData.zip}
                      onChange={handleInputChange}
                      className={inputClass('zip')}
                    />
                    {fieldErrors.zip && (
                      <p className="mt-1 text-[11px] text-red-400 font-mono">{fieldErrors.zip}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* 3. Delivery Method */}
              <div className="space-y-3 pt-2 border-t border-white/10">
                <h2 className="font-mono text-xs uppercase tracking-wider text-white/75 font-bold flex items-center gap-2 pt-3">
                  <span className="w-5 h-5 rounded-full bg-[#2D0891] flex items-center justify-center text-[10px] text-white">
                    3
                  </span>
                  Delivery Method
                </h2>
                <div className="grid sm:grid-cols-2 gap-3">
                  <label
                    onClick={() => setShippingMethod('standard')}
                    className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      shippingMethod === 'standard'
                        ? 'border-[#7C3AED] bg-[#2D0891]/20 shadow-sm'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold font-sans">Standard Ground</p>
                      <p className="text-[10px] text-white/50 font-mono">3–5 Business Days</p>
                    </div>
                    <span className="font-mono text-xs font-bold">
                      {freeShipping ? <span className="text-emerald-400">FREE</span> : '$5.99'}
                    </span>
                  </label>

                  <label
                    onClick={() => setShippingMethod('priority')}
                    className={`p-3.5 rounded-xl border flex items-center justify-between cursor-pointer transition-all ${
                      shippingMethod === 'priority'
                        ? 'border-[#7C3AED] bg-[#2D0891]/20 shadow-sm'
                        : 'border-white/10 bg-white/5 hover:border-white/20'
                    }`}
                  >
                    <div>
                      <p className="text-xs font-bold font-sans">Priority Express</p>
                      <p className="text-[10px] text-white/50 font-mono">2–3 Business Days</p>
                    </div>
                    <span className="font-mono text-xs font-bold">$12.99</span>
                  </label>
                </div>
              </div>

              {/* 4. Payment Gateway */}
              <div className="space-y-4 pt-2 border-t border-white/10">
                <div className="flex items-center justify-between pt-3">
                  <h2 className="font-mono text-xs uppercase tracking-wider text-white/75 font-bold flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-[#2D0891] flex items-center justify-center text-[10px] text-white">
                      4
                    </span>
                    Payment Gateway
                  </h2>
                  <div className="flex items-center gap-1.5 text-white/50 text-[10px] font-mono">
                    <Lock className="w-3.5 h-3.5 text-emerald-400" />
                    <span>PCI-DSS Compliant</span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setPaymentGateway('stripe')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      paymentGateway === 'stripe'
                        ? 'border-[#7C3AED] bg-[#2D0891]/25 shadow-sm'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <CreditCard className="w-4 h-4 text-[#A78BFA]" />
                      <div>
                        <p className="text-xs font-bold font-sans text-white">Stripe</p>
                        <p className="text-[10px] text-white/50 font-mono">Card · Apple/Google Pay</p>
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                        stripeLive
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {stripeLive ? 'Live' : 'Setup'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setPaymentGateway('paypal')}
                    className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
                      paymentGateway === 'paypal'
                        ? 'border-[#0070BA] bg-[#0070BA]/20 shadow-sm'
                        : 'border-white/10 bg-white/5 hover:border-white/25'
                    }`}
                  >
                    <div className="flex items-center gap-2.5">
                      <span className="font-archivo text-sm font-black italic text-[#60A5FA]">P</span>
                      <div>
                        <p className="text-xs font-bold font-sans text-white">PayPal</p>
                        <p className="text-[10px] text-white/50 font-mono">PayPal · Pay Later</p>
                      </div>
                    </div>
                    <span
                      className={`text-[9px] font-mono uppercase px-2 py-0.5 rounded-full font-bold ${
                        paypalLive
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : 'bg-white/10 text-white/60'
                      }`}
                    >
                      {paypalLive ? 'Live' : 'Setup'}
                    </span>
                  </button>
                </div>

                {paymentGateway === 'stripe' ? (
                  <StripeCheckoutForm
                    cart={cart}
                    shippingMethod={shippingMethod}
                    formData={formData}
                    orderTotal={orderTotal}
                    validateForm={validateForm}
                    onSuccess={finalizeOrder}
                    onSandboxSubmit={handleSandboxSubmit}
                    runtimeConfig={runtimeConfig}
                  />
                ) : (
                  <PayPalCheckoutButtons
                    cart={cart}
                    shippingMethod={shippingMethod}
                    formData={formData}
                    orderTotal={orderTotal}
                    validateForm={validateForm}
                    onSuccess={finalizeOrder}
                    onSandboxSubmit={handleSandboxSubmit}
                    runtimeConfig={runtimeConfig}
                  />
                )}
              </div>

              <p className="text-center font-mono text-[10px] text-white/40">
                Payments are tokenized directly by Stripe or PayPal. Card numbers never touch our servers.
              </p>
            </div>

            {/* Right Column: Sticky Order Summary Sidebar (5 Cols) */}
            <div className="lg:col-span-5 lg:sticky lg:top-28 bg-[#141210] border border-white/10 rounded-3xl p-6 sm:p-7 space-y-5">
              <div className="flex items-center justify-between border-b border-white/10 pb-4">
                <h2 className="font-archivo text-sm font-bold uppercase tracking-tight text-white">
                  Order Summary
                </h2>
                <span className="font-mono text-xs text-white/50">
                  {itemCount} {itemCount === 1 ? 'item' : 'items'}
                </span>
              </div>

              <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                {cart.map((item) => (
                  <div key={item.key} className="flex items-center gap-3 py-2 border-b border-white/5">
                    <div className="w-12 h-12 rounded-xl bg-white p-1 shrink-0 flex items-center justify-center overflow-hidden">
                      <img
                        src={item.img || item.cdnImg}
                        alt={item.name}
                        onError={(e) => {
                          if (item.cdnImg && e.currentTarget.src !== item.cdnImg) {
                            e.currentTarget.src = item.cdnImg;
                          }
                        }}
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-sans text-xs font-semibold text-white truncate">{item.name}</p>
                      <p className="font-mono text-[10px] text-white/50">
                        Size: {item.size} · Qty: {item.quantity}
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-white shrink-0">
                      ${(item.priceNum * item.quantity).toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              <div className="space-y-2 pt-2 border-t border-white/10 text-xs font-mono">
                <div className="flex justify-between text-white/70">
                  <span>Subtotal</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>Shipping</span>
                  <span>
                    {shippingCost === 0 ? (
                      <span className="text-emerald-400 font-semibold">FREE</span>
                    ) : (
                      `$${shippingCost.toFixed(2)}`
                    )}
                  </span>
                </div>
                <div className="flex justify-between text-white/70">
                  <span>Estimated Tax (8%)</span>
                  <span>${estimatedTax.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-white font-bold text-sm pt-3 border-t border-white/10">
                  <span>Total</span>
                  <span className="text-lg text-white font-black">${orderTotal}</span>
                </div>
              </div>

              <div className="pt-2 border-t border-white/5 space-y-2 text-[11px] font-sans text-white/60">
                <div className="flex items-center gap-2">
                  <Truck className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>Free Standard Shipping on orders over $75</span>
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck className="w-3.5 h-3.5 text-[#A78BFA]" />
                  <span>100% Quality Guaranteed · Official Merch</span>
                </div>
              </div>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
