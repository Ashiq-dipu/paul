import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');

export const ORDER_STAGES = [
  { id: 'placed', label: 'Order Placed' },
  { id: 'processing', label: 'Processing' },
  { id: 'packed', label: 'Packed & Ready' },
  { id: 'shipped', label: 'Shipped / In Transit' },
  { id: 'out_for_delivery', label: 'Out for Delivery' },
  { id: 'delivered', label: 'Delivered' },
  { id: 'cancelled', label: 'Cancelled' },
];

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

export function loadOrders() {
  ensureDataDir();
  if (!fs.existsSync(ORDERS_FILE)) {
    fs.writeFileSync(ORDERS_FILE, JSON.stringify([], null, 2), 'utf-8');
    return [];
  }
  try {
    const raw = fs.readFileSync(ORDERS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveOrders(orders) {
  ensureDataDir();
  fs.writeFileSync(ORDERS_FILE, JSON.stringify(orders, null, 2), 'utf-8');
  return orders;
}

export function createOrderRecord(payload = {}) {
  const now = new Date().toISOString();
  const orderId =
    payload.orderId || `DPM-${Math.floor(100000 + Math.random() * 900000)}`;

  const record = {
    orderId,
    customerName: String(payload.customerName || 'Valued Supporter').trim(),
    email: String(payload.email || '').trim(),
    phone: String(payload.phone || '').trim(),
    address: String(payload.address || '').trim(),
    shippingMethod: String(payload.shippingMethod || 'Standard Ground (3-5 Days)'),
    items: Array.isArray(payload.items) ? payload.items : [],
    subtotal: Number(payload.subtotal || 0).toFixed(2),
    shippingCost: Number(payload.shippingCost || 0).toFixed(2),
    tax: Number(payload.tax || 0).toFixed(2),
    total: String(payload.total || '0.00'),
    gateway: String(payload.gateway || 'Stripe'),
    transactionId: String(payload.transactionId || ''),
    status: 'placed',
    carrier: '',
    trackingNumber: '',
    trajectory: [
      {
        id: `evt-${Date.now()}`,
        stage: 'placed',
        label: 'Order Placed',
        location: 'Online Store',
        note: `Authorized via ${payload.gateway || 'Checkout'}`,
        timestamp: now,
      },
    ],
    placedAt: payload.placedAt || now,
    createdAt: now,
    updatedAt: now,
  };

  const orders = loadOrders();
  const next = [record, ...orders];
  saveOrders(next);
  return record;
}

export function appendOrderTrajectory(orderId, update = {}) {
  const orders = loadOrders();
  const idx = orders.findIndex((o) => o.orderId === orderId);
  if (idx === -1) {
    throw new Error('Order not found.');
  }

  const current = orders[idx];
  const stageObj =
    ORDER_STAGES.find((s) => s.id === update.stage) || ORDER_STAGES[0];
  const now = new Date().toISOString();

  const event = {
    id: `evt-${Date.now()}`,
    stage: stageObj.id,
    label: stageObj.label,
    location: String(update.location || '').trim() || 'Fulfillment Center',
    note: String(update.note || '').trim() || `Order moved to ${stageObj.label}`,
    timestamp: now,
  };

  const updatedOrder = {
    ...current,
    status: stageObj.id,
    carrier:
      update.carrier !== undefined ? String(update.carrier).trim() : current.carrier,
    trackingNumber:
      update.trackingNumber !== undefined
        ? String(update.trackingNumber).trim()
        : current.trackingNumber,
    trajectory: [...(current.trajectory || []), event],
    updatedAt: now,
  };

  orders[idx] = updatedOrder;
  saveOrders(orders);
  return { order: updatedOrder, orders };
}
