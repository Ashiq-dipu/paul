import { loadStripe } from '@stripe/stripe-js';

export const paymentConfig = {
  stripePublishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
  paypalClientId: import.meta.env.VITE_PAYPAL_CLIENT_ID || '',
  apiBaseUrl: import.meta.env.VITE_PAYMENT_API_BASE_URL || '/api',
  currency: import.meta.env.VITE_CURRENCY || 'USD',
};

export const isStripeConfigured = Boolean(
  paymentConfig.stripePublishableKey &&
    paymentConfig.stripePublishableKey.startsWith('pk_')
);

export const isPayPalConfigured = Boolean(
  paymentConfig.paypalClientId &&
    paymentConfig.paypalClientId.length > 10
);

const stripePromiseCache = new Map();

/**
 * Lazily loads Stripe.js for the given publishable key (or .env fallback).
 */
export function getStripePromise(publishableKey = paymentConfig.stripePublishableKey) {
  if (!publishableKey || !publishableKey.startsWith('pk_')) return null;
  if (!stripePromiseCache.has(publishableKey)) {
    stripePromiseCache.set(publishableKey, loadStripe(publishableKey));
  }
  return stripePromiseCache.get(publishableKey);
}
