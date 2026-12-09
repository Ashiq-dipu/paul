import { paymentConfig } from '../config/paymentConfig';

async function requestJson(endpoint, options = {}) {
  const url = `${paymentConfig.apiBaseUrl}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {}),
    },
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Payment API error (${response.status})`);
  }
  return data;
}

/**
 * Check which payment gateways are active on the backend server.
 */
export function fetchPaymentServerConfig() {
  return requestJson('/payments/config', { method: 'GET' });
}

/**
 * Create a Stripe PaymentIntent for the current cart and shipping selection.
 */
export function createStripePaymentIntent({ items, shippingMethod, customer, shippingAddress }) {
  return requestJson('/payments/stripe/create-payment-intent', {
    method: 'POST',
    body: JSON.stringify({ items, shippingMethod, customer, shippingAddress }),
  });
}

/**
 * Create a PayPal Order on the backend via PayPal Orders v2 API.
 */
export function createPayPalOrder({ items, shippingMethod, customer, shippingAddress }) {
  return requestJson('/payments/paypal/create-order', {
    method: 'POST',
    body: JSON.stringify({ items, shippingMethod, customer, shippingAddress }),
  });
}

/**
 * Capture an approved PayPal Order on the backend.
 */
export function capturePayPalOrder(orderId) {
  return requestJson('/payments/paypal/capture-order', {
    method: 'POST',
    body: JSON.stringify({ orderId }),
  });
}

/**
 * Admin: Fetch saved payment gateway settings (with masked secrets).
 */
export function fetchAdminPaymentSettings(adminKey) {
  return requestJson('/admin/payment-settings', {
    method: 'GET',
    headers: { 'x-admin-key': adminKey },
  });
}

/**
 * Admin: Save Stripe & PayPal API keys.
 */
export function saveAdminPaymentSettings(adminKey, payload) {
  return requestJson('/admin/payment-settings', {
    method: 'PUT',
    headers: { 'x-admin-key': adminKey },
    body: JSON.stringify(payload),
  });
}
