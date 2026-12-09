import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import Stripe from 'stripe';
import {
  loadProducts,
  saveProducts,
  normalizeProductPayload,
  saveUploadedImage,
} from './productStore.js';
import {
  loadPaymentSettings,
  savePaymentSettings,
  maskSecret,
} from './settingsStore.js';
import {
  loadOrders,
  saveOrders,
  createOrderRecord,
  appendOrderTrajectory,
  ORDER_STAGES,
} from './orderStore.js';

const app = express();
const PORT = Number(process.env.PAYMENT_SERVER_PORT) || 4242;
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'drpmiller-admin';

app.use(cors());
app.use(express.json({ limit: '10mb' }));

function getPayPalBaseUrl(mode) {
  return mode === 'live'
    ? 'https://api-m.paypal.com'
    : 'https://api-m.sandbox.paypal.com';
}

/**
 * Compute authoritative order totals on the server using catalog pricing.
 */
function calculateOrderTotals(items = [], shippingMethod = 'standard') {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error('Cart is empty.');
  }

  const catalog = loadProducts();
  let subtotal = 0;
  for (const item of items) {
    const catalogItem = catalog.find(
      (m) => m.id === item.id || m.name === item.name
    );
    const unitPrice = catalogItem
      ? parseFloat(catalogItem.price.replace(/[^0-9.]/g, ''))
      : Number(item.priceNum);

    const qty = Math.max(1, Math.min(99, Number(item.quantity) || 1));
    if (!Number.isFinite(unitPrice) || unitPrice <= 0) {
      throw new Error(`Invalid item price for ${item.name || item.id}`);
    }
    subtotal += unitPrice * qty;
  }

  subtotal = Number(subtotal.toFixed(2));
  const freeShipping = subtotal >= 75;
  const shippingCost =
    shippingMethod === 'priority' ? 12.99 : freeShipping ? 0 : 5.99;
  const tax = Number((subtotal * 0.08).toFixed(2));
  const total = Number((subtotal + shippingCost + tax).toFixed(2));
  const amountCents = Math.round(total * 100);

  return { subtotal, shippingCost, tax, total, amountCents };
}

/**
 * Fetch an OAuth2 access token from PayPal REST API.
 */
async function getPayPalAccessToken(settings) {
  if (!settings.paypalClientId || !settings.paypalClientSecret) {
    throw new Error('PayPal API credentials are not configured yet.');
  }

  const baseUrl = getPayPalBaseUrl(settings.paypalMode);
  const auth = Buffer.from(
    `${settings.paypalClientId}:${settings.paypalClientSecret}`
  ).toString('base64');
  const response = await fetch(`${baseUrl}/v1/oauth2/token`, {
    method: 'POST',
    headers: {
      Authorization: `Basic ${auth}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: 'grant_type=client_credentials',
  });

  const data = await response.json();
  if (!response.ok || !data.access_token) {
    throw new Error(data.error_description || 'Failed to authenticate with PayPal.');
  }
  return data.access_token;
}

app.get('/', (_req, res) => {
  res.json({
    ok: true,
    service: 'drp-miller-payment-api',
    frontend: 'http://localhost:3000',
    endpoints: [
      'GET /api/health',
      'GET /api/payments/config',
      'POST /api/payments/stripe/create-payment-intent',
      'POST /api/payments/paypal/create-order',
      'POST /api/payments/paypal/capture-order',
    ],
  });
});

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'drp-miller-payment-api' });
});

/* ==========================================================
   PUBLIC STOREFRONT PRODUCTS API
========================================================== */
app.get('/api/products', (_req, res) => {
  const products = loadProducts().filter((p) => p.status !== 'draft');
  res.json({ products });
});

/* ==========================================================
   ADMIN-ONLY PRODUCT MANAGEMENT API (WooCommerce-style)
========================================================== */
function requireAdmin(req, res, next) {
  const key = req.headers['x-admin-key'] || '';
  if (!key || key !== ADMIN_PASSWORD) {
    return res.status(401).json({ error: 'Unauthorized: Invalid admin passcode.' });
  }
  next();
}

app.post('/api/admin/login', (req, res) => {
  const { password } = req.body || {};
  if (password === ADMIN_PASSWORD) {
    return res.json({ ok: true });
  }
  return res.status(401).json({ error: 'Invalid admin passcode.' });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const products = loadProducts();
  res.json({ products });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  try {
    const products = loadProducts();
    const created = normalizeProductPayload(req.body || {});
    const updated = [created, ...products];
    saveProducts(updated);
    res.status(201).json({ product: created, products: updated });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to create product.' });
  }
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  try {
    const { id } = req.params;
    const products = loadProducts();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const updatedItem = normalizeProductPayload(req.body || {}, products[idx]);
    products[idx] = updatedItem;
    saveProducts(products);
    res.json({ product: updatedItem, products });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update product.' });
  }
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const { id } = req.params;
  const products = loadProducts();
  const next = products.filter((p) => p.id !== id);
  if (next.length === products.length) {
    return res.status(404).json({ error: 'Product not found.' });
  }
  saveProducts(next);
  res.json({ ok: true, products: next });
});

app.post('/api/admin/upload-image', requireAdmin, (req, res) => {
  try {
    const { filename, dataUrl } = req.body || {};
    if (!dataUrl) {
      return res.status(400).json({ error: 'No image data provided.' });
    }
    const url = saveUploadedImage(filename, dataUrl);
    res.json({ url });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Image upload failed.' });
  }
});

/* ==========================================================
   ORDERS & TRAJECTORY TRACKING API
========================================================== */
app.post('/api/orders', (req, res) => {
  try {
    const order = createOrderRecord(req.body || {});
    res.status(201).json({ order });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to record order.' });
  }
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const orders = loadOrders();
  res.json({ orders, stages: ORDER_STAGES });
});

app.put('/api/admin/orders/:orderId/trajectory', requireAdmin, (req, res) => {
  try {
    const { orderId } = req.params;
    const result = appendOrderTrajectory(orderId, req.body || {});
    res.json(result);
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to update order trajectory.' });
  }
});

app.delete('/api/admin/orders/:orderId', requireAdmin, (req, res) => {
  const { orderId } = req.params;
  const orders = loadOrders();
  const next = orders.filter((o) => o.orderId !== orderId);
  if (next.length === orders.length) {
    return res.status(404).json({ error: 'Order not found.' });
  }
  saveOrders(next);
  res.json({ ok: true, orders: next });
});

app.get('/api/admin/payment-settings', requireAdmin, (_req, res) => {
  const s = loadPaymentSettings();
  res.json({
    stripePublishableKey: s.stripePublishableKey,
    stripeSecretKey: maskSecret(s.stripeSecretKey),
    hasStripeSecret: Boolean(s.stripeSecretKey),
    paypalClientId: s.paypalClientId,
    paypalClientSecret: maskSecret(s.paypalClientSecret),
    hasPaypalSecret: Boolean(s.paypalClientSecret),
    paypalMode: s.paypalMode,
    currency: s.currency,
    updatedAt: s.updatedAt,
  });
});

app.put('/api/admin/payment-settings', requireAdmin, (req, res) => {
  try {
    const s = savePaymentSettings(req.body || {});
    res.json({
      ok: true,
      stripePublishableKey: s.stripePublishableKey,
      stripeSecretKey: maskSecret(s.stripeSecretKey),
      hasStripeSecret: Boolean(s.stripeSecretKey),
      paypalClientId: s.paypalClientId,
      paypalClientSecret: maskSecret(s.paypalClientSecret),
      hasPaypalSecret: Boolean(s.paypalClientSecret),
      paypalMode: s.paypalMode,
      currency: s.currency,
      updatedAt: s.updatedAt,
    });
  } catch (err) {
    res.status(400).json({ error: err.message || 'Failed to save payment settings.' });
  }
});

app.get('/api/payments/config', (_req, res) => {
  const s = loadPaymentSettings();
  res.json({
    stripeConfigured: Boolean(s.stripePublishableKey && s.stripeSecretKey),
    stripePublishableKey: s.stripePublishableKey || '',
    paypalConfigured: Boolean(s.paypalClientId && s.paypalClientSecret),
    paypalClientId: s.paypalClientId || '',
    paypalMode: s.paypalMode,
    currency: s.currency || 'USD',
  });
});

/**
 * Stripe: Create PaymentIntent
 */
app.post('/api/payments/stripe/create-payment-intent', async (req, res) => {
  try {
    const s = loadPaymentSettings();
    if (!s.stripeSecretKey) {
      return res.status(503).json({
        error: 'Stripe is not configured. Add your Stripe API keys in Admin → Payment Gateways.',
      });
    }

    const stripeClient = new Stripe(s.stripeSecretKey);
    const { items, shippingMethod, customer, shippingAddress } = req.body || {};
    const totals = calculateOrderTotals(items, shippingMethod);

    const paymentIntent = await stripeClient.paymentIntents.create({
      amount: totals.amountCents,
      currency: (s.currency || 'USD').toLowerCase(),
      automatic_payment_methods: { enabled: true },
      receipt_email: customer?.email || undefined,
      metadata: {
        customerName: `${customer?.firstName || ''} ${customer?.lastName || ''}`.trim(),
        shippingMethod: shippingMethod || 'standard',
        shippingCity: shippingAddress?.city || '',
        shippingState: shippingAddress?.state || '',
      },
    });

    res.json({
      clientSecret: paymentIntent.client_secret,
      paymentIntentId: paymentIntent.id,
      totals,
    });
  } catch (err) {
    console.error('[Stripe Create Intent Error]', err);
    res.status(400).json({ error: err.message || 'Unable to initialize Stripe payment.' });
  }
});

/**
 * PayPal: Create Order (Orders v2 API)
 */
app.post('/api/payments/paypal/create-order', async (req, res) => {
  try {
    const s = loadPaymentSettings();
    const baseUrl = getPayPalBaseUrl(s.paypalMode);
    const { items, shippingMethod } = req.body || {};
    const totals = calculateOrderTotals(items, shippingMethod);
    const accessToken = await getPayPalAccessToken(s);
    const currencyCode = (s.currency || 'USD').toUpperCase();

    const response = await fetch(`${baseUrl}/v2/checkout/orders`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        intent: 'CAPTURE',
        purchase_units: [
          {
            description: 'Dr. Paul Miller Official Store Order',
            amount: {
              currency_code: currencyCode,
              value: totals.total.toFixed(2),
              breakdown: {
                item_total: { currency_code: currencyCode, value: totals.subtotal.toFixed(2) },
                shipping: { currency_code: currencyCode, value: totals.shippingCost.toFixed(2) },
                tax_total: { currency_code: currencyCode, value: totals.tax.toFixed(2) },
              },
            },
          },
        ],
      }),
    });

    const order = await response.json();
    if (!response.ok || !order.id) {
      throw new Error(order.message || 'Failed to create PayPal order.');
    }

    res.json({ id: order.id, totals });
  } catch (err) {
    console.error('[PayPal Create Order Error]', err);
    res.status(400).json({ error: err.message || 'Unable to create PayPal order.' });
  }
});

/**
 * PayPal: Capture Order (Orders v2 API)
 */
app.post('/api/payments/paypal/capture-order', async (req, res) => {
  try {
    const { orderId } = req.body || {};
    if (!orderId) {
      return res.status(400).json({ error: 'Missing PayPal orderId.' });
    }

    const s = loadPaymentSettings();
    const baseUrl = getPayPalBaseUrl(s.paypalMode);
    const accessToken = await getPayPalAccessToken(s);
    const response = await fetch(
      `${baseUrl}/v2/checkout/orders/${encodeURIComponent(orderId)}/capture`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    const captureData = await response.json();
    if (!response.ok) {
      throw new Error(captureData.message || 'Failed to capture PayPal payment.');
    }

    const captureId =
      captureData?.purchase_units?.[0]?.payments?.captures?.[0]?.id || orderId;

    res.json({
      status: captureData.status,
      captureId,
      order: captureData,
    });
  } catch (err) {
    console.error('[PayPal Capture Error]', err);
    res.status(400).json({ error: err.message || 'Unable to capture PayPal payment.' });
  }
});

app.listen(PORT, () => {
  console.log(`Payment API server running on http://localhost:${PORT}`);
});
