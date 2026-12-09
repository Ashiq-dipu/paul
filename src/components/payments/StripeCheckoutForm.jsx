import React, { useState } from 'react';
import { Elements, PaymentElement, useStripe, useElements } from '@stripe/react-stripe-js';
import { Lock, AlertCircle, KeyRound } from 'lucide-react';
import { getStripePromise, isStripeConfigured as envStripeConfigured, paymentConfig } from '../../config/paymentConfig';
import { createStripePaymentIntent } from '../../services/paymentApi';

function StripePaymentInner({ orderTotal, customerEmail, onSuccess, onError }) {
  const stripe = useStripe();
  const elements = useElements();
  const [isProcessing, setIsProcessing] = useState(false);

  const handleConfirm = async (e) => {
    e.preventDefault();
    if (!stripe || !elements) return;

    setIsProcessing(true);
    onError('');

    const { error, paymentIntent } = await stripe.confirmPayment({
      elements,
      confirmParams: {
        receipt_email: customerEmail || undefined,
      },
      redirect: 'if_required',
    });

    if (error) {
      onError(error.message || 'Stripe payment failed. Please check your card details.');
      setIsProcessing(false);
      return;
    }

    if (paymentIntent && paymentIntent.status === 'succeeded') {
      onSuccess({
        gateway: 'Stripe',
        transactionId: paymentIntent.id,
      });
    } else {
      onError(`Unexpected payment status: ${paymentIntent?.status || 'unknown'}`);
    }
    setIsProcessing(false);
  };

  return (
    <div className="space-y-4">
      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
        <PaymentElement options={{ layout: 'tabs' }} />
      </div>

      <button
        type="button"
        onClick={handleConfirm}
        disabled={!stripe || isProcessing}
        className="w-full py-4 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs uppercase font-bold tracking-wider transition-all shadow-xl shadow-[#2D0891]/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:pointer-events-none"
      >
        {isProcessing ? (
          <>
            <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
            <span>Confirming with Stripe...</span>
          </>
        ) : (
          <>
            <Lock className="w-4 h-4" />
            <span>Pay ${orderTotal} via Stripe</span>
          </>
        )}
      </button>
    </div>
  );
}

export default function StripeCheckoutForm({
  cart,
  shippingMethod,
  formData,
  orderTotal,
  validateForm,
  onSuccess,
  onSandboxSubmit,
  runtimeConfig,
}) {
  const [clientSecret, setClientSecret] = useState('');
  const [isInitializing, setIsInitializing] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const publishableKey =
    runtimeConfig?.stripePublishableKey || paymentConfig.stripePublishableKey;
  const stripeReady = Boolean(
    (runtimeConfig?.stripeConfigured && publishableKey?.startsWith('pk_')) ||
      envStripeConfigured
  );

  const handleInitializeStripe = async () => {
    if (!validateForm()) return;
    setErrorMsg('');
    setIsInitializing(true);
    try {
      const data = await createStripePaymentIntent({
        items: cart,
        shippingMethod,
        customer: {
          firstName: formData.firstName,
          lastName: formData.lastName,
          email: formData.email,
          phone: formData.phone,
        },
        shippingAddress: {
          address: formData.address,
          city: formData.city,
          state: formData.state,
          zip: formData.zip,
        },
      });
      setClientSecret(data.clientSecret);
    } catch (err) {
      setErrorMsg(err.message || 'Could not connect to Stripe payment server.');
    } finally {
      setIsInitializing(false);
    }
  };

  if (!stripeReady) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-[#7C3AED]/40 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#2D0891]/40 border border-[#7C3AED]/40 flex items-center justify-center shrink-0 text-[#A78BFA]">
            <KeyRound className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <p className="font-bold text-white uppercase tracking-wider font-mono">
              Stripe API Not Connected Yet
            </p>
            <p className="text-white/65 leading-relaxed">
              Add your Stripe Publishable Key &amp; Secret Key in the{' '}
              <code className="text-[#A78BFA]">/admin</code> dashboard under{' '}
              <strong className="text-white">Payment Gateways</strong> to accept live or test Stripe payments.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (validateForm()) onSandboxSubmit('Stripe (Sandbox Demo)');
          }}
          className="w-full py-3.5 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>Simulate Stripe Order · ${orderTotal}</span>
        </button>
      </div>
    );
  }

  const stripePromise = getStripePromise(publishableKey);

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      {!clientSecret ? (
        <button
          type="button"
          onClick={handleInitializeStripe}
          disabled={isInitializing || cart.length === 0}
          className="w-full py-4 rounded-full bg-[#2D0891] hover:bg-[#3D0CB8] text-white font-sans text-xs uppercase font-bold tracking-wider transition-all shadow-xl shadow-[#2D0891]/30 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
        >
          {isInitializing ? (
            <>
              <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              <span>Initializing Secure Stripe Session...</span>
            </>
          ) : (
            <>
              <Lock className="w-4 h-4" />
              <span>Continue to Stripe Payment · ${orderTotal}</span>
            </>
          )}
        </button>
      ) : (
        <Elements
          stripe={stripePromise}
          options={{
            clientSecret,
            appearance: {
              theme: 'night',
              variables: {
                colorPrimary: '#7C3AED',
                colorBackground: '#171412',
                colorText: '#ffffff',
                borderRadius: '12px',
              },
            },
          }}
        >
          <StripePaymentInner
            orderTotal={orderTotal}
            customerEmail={formData.email}
            onSuccess={onSuccess}
            onError={setErrorMsg}
          />
        </Elements>
      )}
    </div>
  );
}
