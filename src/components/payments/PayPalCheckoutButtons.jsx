import React, { useState } from 'react';
import { PayPalScriptProvider, PayPalButtons } from '@paypal/react-paypal-js';
import { Lock, AlertCircle, KeyRound } from 'lucide-react';
import { isPayPalConfigured as envPayPalConfigured, paymentConfig } from '../../config/paymentConfig';
import { createPayPalOrder, capturePayPalOrder } from '../../services/paymentApi';

export default function PayPalCheckoutButtons({
  cart,
  shippingMethod,
  formData,
  orderTotal,
  validateForm,
  onSuccess,
  onSandboxSubmit,
  runtimeConfig,
}) {
  const [errorMsg, setErrorMsg] = useState('');

  const paypalClientId =
    runtimeConfig?.paypalClientId || paymentConfig.paypalClientId;
  const currency = runtimeConfig?.currency || paymentConfig.currency;
  const paypalReady = Boolean(
    (runtimeConfig?.paypalConfigured && paypalClientId) || envPayPalConfigured
  );

  if (!paypalReady) {
    return (
      <div className="p-4 sm:p-5 rounded-2xl bg-white/[0.03] border border-[#0070BA]/50 space-y-4">
        <div className="flex items-start gap-3">
          <div className="w-9 h-9 rounded-xl bg-[#0070BA]/20 border border-[#0070BA]/40 flex items-center justify-center shrink-0 text-[#60A5FA]">
            <KeyRound className="w-4 h-4" />
          </div>
          <div className="space-y-1 text-xs">
            <p className="font-bold text-white uppercase tracking-wider font-mono">
              PayPal API Not Connected Yet
            </p>
            <p className="text-white/65 leading-relaxed">
              Add your PayPal Client ID &amp; Secret in the{' '}
              <code className="text-[#60A5FA]">/admin</code> dashboard under{' '}
              <strong className="text-white">Payment Gateways</strong> to enable PayPal Express Checkout.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            if (validateForm()) onSandboxSubmit('PayPal (Sandbox Demo)');
          }}
          className="w-full py-3.5 rounded-full bg-[#0070BA] hover:bg-[#005EA6] text-white font-sans text-xs uppercase font-bold tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <Lock className="w-4 h-4" />
          <span>Simulate PayPal Order · ${orderTotal}</span>
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-300 text-xs flex items-start gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/10">
        <PayPalScriptProvider
          options={{
            'client-id': paypalClientId,
            currency,
            intent: 'capture',
          }}
        >
          <PayPalButtons
            style={{ layout: 'vertical', shape: 'pill', label: 'paypal' }}
            disabled={cart.length === 0}
            onClick={(_data, actions) => {
              setErrorMsg('');
              if (!validateForm()) {
                return actions.reject();
              }
              return actions.resolve();
            }}
            createOrder={async () => {
              const data = await createPayPalOrder({
                items: cart,
                shippingMethod,
                customer: {
                  firstName: formData.firstName,
                  lastName: formData.lastName,
                  email: formData.email,
                },
                shippingAddress: {
                  address: formData.address,
                  city: formData.city,
                  state: formData.state,
                  zip: formData.zip,
                },
              });
              return data.id;
            }}
            onApprove={async (data) => {
              const capture = await capturePayPalOrder(data.orderID);
              onSuccess({
                gateway: 'PayPal',
                transactionId: capture.captureId || data.orderID,
              });
            }}
            onError={(err) => {
              setErrorMsg(err?.message || 'PayPal checkout encountered an error.');
            }}
          />
        </PayPalScriptProvider>
      </div>
    </div>
  );
}
