import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MERCH } from '../src/data/merchData.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, 'data');
const PRODUCTS_FILE = path.join(DATA_DIR, 'products.json');
const UPLOADS_DIR = path.join(__dirname, '..', 'public', 'images', 'shop', 'uploads');

function ensureDirs() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
}

function formatPrice(val) {
  const num = parseFloat(String(val ?? '0').replace(/[^0-9.]/g, '')) || 0;
  return `$${num.toFixed(2)}`;
}

function seedProductsFromMerch() {
  return MERCH.map((item) => {
    const basePrice = parseFloat(item.price.replace(/[^0-9.]/g, '')) || 0;
    const sizes = Array.isArray(item.sizes) ? item.sizes : ['ONE SIZE'];
    const variations = sizes.map((sz, idx) => ({
      id: `${item.id}-var-${idx + 1}`,
      size: sz,
      color: 'Default',
      sku: `${item.id.toUpperCase().slice(0, 8)}-${sz.replace(/[^A-Z0-9]/gi, '')}`,
      price: basePrice.toFixed(2),
      stock: 25,
    }));

    return {
      ...item,
      sku: item.id.toUpperCase().slice(0, 10),
      regularPrice: basePrice.toFixed(2),
      salePrice: '',
      price: formatPrice(basePrice),
      stock: variations.reduce((sum, v) => sum + v.stock, 0),
      stockStatus: 'instock',
      status: 'published',
      variations,
      updatedAt: new Date().toISOString(),
    };
  });
}

export function loadProducts() {
  ensureDirs();
  if (!fs.existsSync(PRODUCTS_FILE)) {
    const seeded = seedProductsFromMerch();
    fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(seeded, null, 2), 'utf-8');
    return seeded;
  }
  try {
    const raw = fs.readFileSync(PRODUCTS_FILE, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : seedProductsFromMerch();
  } catch {
    return seedProductsFromMerch();
  }
}

export function saveProducts(products) {
  ensureDirs();
  fs.writeFileSync(PRODUCTS_FILE, JSON.stringify(products, null, 2), 'utf-8');
  return products;
}

export function normalizeProductPayload(payload, existing = null) {
  const name = String(payload.name ?? existing?.name ?? '').trim();
  if (!name) {
    throw new Error('Product name is required.');
  }

  const id =
    existing?.id ||
    payload.id ||
    `${name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')}-${Date.now().toString(36).slice(-4)}`;

  const regularNum = parseFloat(String(payload.regularPrice ?? payload.price ?? existing?.regularPrice ?? '0').replace(/[^0-9.]/g, '')) || 0;
  const saleRaw = payload.salePrice !== undefined ? String(payload.salePrice).trim() : (existing?.salePrice || '');
  const saleNum = saleRaw ? parseFloat(saleRaw.replace(/[^0-9.]/g, '')) : null;
  const activePrice = saleNum && saleNum > 0 && saleNum < regularNum ? saleNum : regularNum;

  const variations = Array.isArray(payload.variations)
    ? payload.variations.map((v, i) => ({
        id: v.id || `${id}-var-${i + 1}`,
        size: String(v.size || 'ONE SIZE').trim(),
        color: String(v.color || 'Default').trim(),
        sku: String(v.sku || `${id.toUpperCase().slice(0, 6)}-${i + 1}`).trim(),
        price: (parseFloat(String(v.price ?? activePrice).replace(/[^0-9.]/g, '')) || activePrice).toFixed(2),
        stock: Math.max(0, parseInt(v.stock, 10) || 0),
      }))
    : existing?.variations || [];

  const sizesFromVars = variations.length > 0
    ? [...new Set(variations.map((v) => v.size).filter(Boolean))]
    : (Array.isArray(payload.sizes) && payload.sizes.length > 0 ? payload.sizes : ['ONE SIZE']);

  const computedStock =
    variations.length > 0 && payload.stock === undefined
      ? variations.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
      : Math.max(0, parseInt(payload.stock ?? existing?.stock ?? 0, 10) || 0);

  const stockStatus =
    payload.stockStatus ||
    (computedStock > 0 ? 'instock' : 'outofstock');

  return {
    id,
    sku: String(payload.sku ?? existing?.sku ?? id.toUpperCase().slice(0, 10)).trim(),
    name,
    category: String(payload.category ?? existing?.category ?? 'TEES').trim().toUpperCase(),
    regularPrice: regularNum.toFixed(2),
    salePrice: saleNum && saleNum > 0 ? saleNum.toFixed(2) : '',
    price: formatPrice(activePrice),
    stock: computedStock,
    stockStatus,
    status: payload.status === 'draft' ? 'draft' : 'published',
    sizes: sizesFromVars,
    variations,
    desc: String(payload.desc ?? existing?.desc ?? '').trim(),
    img: String(payload.img ?? existing?.img ?? '/images/shop/merch-greentech-tee.jpg').trim(),
    cdnImg: String(payload.cdnImg ?? existing?.cdnImg ?? payload.img ?? '').trim(),
    href: String(payload.href ?? existing?.href ?? '#').trim(),
    updatedAt: new Date().toISOString(),
  };
}

export function saveUploadedImage(filename, base64Data) {
  ensureDirs();
  const safeExt = path.extname(filename || '.png').toLowerCase() || '.png';
  const allowed = ['.png', '.jpg', '.jpeg', '.webp', '.gif'];
  const ext = allowed.includes(safeExt) ? safeExt : '.png';
  const cleanName = `product-${Date.now()}${ext}`;
  const cleanBase64 = String(base64Data).replace(/^data:image\/[a-zA-Z+]+;base64,/, '');
  const buffer = Buffer.from(cleanBase64, 'base64');
  fs.writeFileSync(path.join(UPLOADS_DIR, cleanName), buffer);
  return `/images/shop/uploads/${cleanName}`;
}
