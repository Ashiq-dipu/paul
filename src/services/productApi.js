import { paymentConfig } from '../config/paymentConfig';

async function apiRequest(endpoint, options = {}, adminKey = '') {
  const url = `${paymentConfig.apiBaseUrl}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(adminKey ? { 'x-admin-key': adminKey } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `API error (${response.status})`);
  }
  return data;
}

export function fetchPublicProducts() {
  return apiRequest('/products', { method: 'GET' });
}

export function adminLogin(password) {
  return apiRequest('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password }),
  });
}

export function fetchAdminProducts(adminKey) {
  return apiRequest('/admin/products', { method: 'GET' }, adminKey);
}

export function createAdminProduct(adminKey, payload) {
  return apiRequest(
    '/admin/products',
    { method: 'POST', body: JSON.stringify(payload) },
    adminKey
  );
}

export function updateAdminProduct(adminKey, id, payload) {
  return apiRequest(
    `/admin/products/${encodeURIComponent(id)}`,
    { method: 'PUT', body: JSON.stringify(payload) },
    adminKey
  );
}

export function deleteAdminProduct(adminKey, id) {
  return apiRequest(
    `/admin/products/${encodeURIComponent(id)}`,
    { method: 'DELETE' },
    adminKey
  );
}

export function uploadAdminProductImage(adminKey, filename, dataUrl) {
  return apiRequest(
    '/admin/upload-image',
    { method: 'POST', body: JSON.stringify({ filename, dataUrl }) },
    adminKey
  );
}
