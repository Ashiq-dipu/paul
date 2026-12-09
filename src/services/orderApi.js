import { paymentConfig } from '../config/paymentConfig';

async function orderApiRequest(endpoint, options = {}, adminKey = '') {
  const url = `${paymentConfig.apiBaseUrl}${endpoint}`;
  const headers = {
    'Content-Type': 'application/json',
    ...(adminKey ? { 'x-admin-key': adminKey } : {}),
    ...(options.headers || {}),
  };

  const response = await fetch(url, { ...options, headers });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error || `Order API error (${response.status})`);
  }
  return data;
}

export function createOrderOnServer(payload) {
  return orderApiRequest('/orders', {
    method: 'POST',
    body: JSON.stringify(payload),
  });
}

export function fetchAdminOrders(adminKey) {
  return orderApiRequest('/admin/orders', { method: 'GET' }, adminKey);
}

export function updateAdminOrderTrajectory(adminKey, orderId, payload) {
  return orderApiRequest(
    `/admin/orders/${encodeURIComponent(orderId)}/trajectory`,
    { method: 'PUT', body: JSON.stringify(payload) },
    adminKey
  );
}

export function deleteAdminOrder(adminKey, orderId) {
  return orderApiRequest(
    `/admin/orders/${encodeURIComponent(orderId)}`,
    { method: 'DELETE' },
    adminKey
  );
}
