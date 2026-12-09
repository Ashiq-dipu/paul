import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const SETTINGS_FILE = path.join(DATA_DIR, 'payment-settings.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function getEnvDefaults() {
  return {
    stripePublishableKey: process.env.VITE_STRIPE_PUBLISHABLE_KEY || '',
    stripeSecretKey: process.env.STRIPE_SECRET_KEY || '',
    paypalClientId: process.env.PAYPAL_CLIENT_ID || process.env.VITE_PAYPAL_CLIENT_ID || '',
    paypalClientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    paypalMode: process.env.PAYPAL_MODE === 'live' ? 'live' : 'sandbox',
    currency: (process.env.VITE_CURRENCY || 'USD').toUpperCase(),
    updatedAt: null,
  };
}

export function loadPaymentSettings() {
  ensureDataDir();
  const defaults = getEnvDefaults();
  if (!fs.existsSync(SETTINGS_FILE)) {
    return defaults;
  }
  try {
    const raw = fs.readFileSync(SETTINGS_FILE, 'utf-8');
    const saved = JSON.parse(raw);
    return {
      stripePublishableKey: saved.stripePublishableKey ?? defaults.stripePublishableKey,
      stripeSecretKey: saved.stripeSecretKey ?? defaults.stripeSecretKey,
      paypalClientId: saved.paypalClientId ?? defaults.paypalClientId,
      paypalClientSecret: saved.paypalClientSecret ?? defaults.paypalClientSecret,
      paypalMode: saved.paypalMode === 'live' ? 'live' : 'sandbox',
      currency: String(saved.currency || defaults.currency || 'USD').toUpperCase(),
      updatedAt: saved.updatedAt || null,
    };
  } catch {
    return defaults;
  }
}

export function savePaymentSettings(payload = {}) {
  ensureDataDir();
  const current = loadPaymentSettings();

  const next = {
    stripePublishableKey:
      payload.stripePublishableKey !== undefined
        ? String(payload.stripePublishableKey).trim()
        : current.stripePublishableKey,
    stripeSecretKey:
      payload.stripeSecretKey !== undefined && !String(payload.stripeSecretKey).includes('••••')
        ? String(payload.stripeSecretKey).trim()
        : current.stripeSecretKey,
    paypalClientId:
      payload.paypalClientId !== undefined
        ? String(payload.paypalClientId).trim()
        : current.paypalClientId,
    paypalClientSecret:
      payload.paypalClientSecret !== undefined && !String(payload.paypalClientSecret).includes('••••')
        ? String(payload.paypalClientSecret).trim()
        : current.paypalClientSecret,
    paypalMode:
      payload.paypalMode === 'live' || payload.paypalMode === 'sandbox'
        ? payload.paypalMode
        : current.paypalMode,
    currency: payload.currency
      ? String(payload.currency).trim().toUpperCase()
      : current.currency,
    updatedAt: new Date().toISOString(),
  };

  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(next, null, 2), 'utf-8');
  return next;
}

export function maskSecret(secret = '') {
  if (!secret) return '';
  if (secret.length <= 8) return '••••••••';
  return `${secret.slice(0, 6)}••••${secret.slice(-4)}`;
}
