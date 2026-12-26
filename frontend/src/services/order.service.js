import { fetchEventSource } from '@microsoft/fetch-event-source';
import { API_URL, callApi, createApiError, getAuthHeaders } from './api.service';

const RETRY_MS = 3000;

const placeOrder = async ({ restaurantId, latitude, longitude, items, idempotencyKey }) => {
  const { order } = await callApi('/orders', {
    method: 'POST',
    headers: { 'Idempotency-Key': idempotencyKey },
    body: { restaurantId, latitude, longitude, items },
  });
  return order;
};

const getAvailableOrders = async () => {
  const { orders } = await callApi('/orders/available');
  return orders;
};

const claimOrder = async (id) => {
  const { order } = await callApi(`/orders/${id}/claim`, { method: 'POST' });
  return order;
};

const updateOrderStatus = async (id, status) => {
  const { order } = await callApi(`/orders/${id}/status`, { method: 'PATCH', body: { status } });
  return order;
};

const sendRiderLocation = (id, { latitude, longitude }) => callApi(`/orders/${id}/location`, {
  method: 'PUT',
  body: { latitude, longitude },
});

// Keeps a live connection open until the signal is aborted, and reconnects when it drops.
const followOrders = ({ signal, onOrders, onOrder }) => fetchEventSource(`${API_URL}/orders/stream`, {
  headers: getAuthHeaders(),
  signal,
  onopen: async (response) => {
    if (!response.ok) {
      const error = await createApiError(response);
      throw Object.assign(error, { isFinal: response.status < 500 });
    }
  },
  onmessage: ({ event, data }) => {
    if (event === 'orders') {
      onOrders(JSON.parse(data).orders);
    } else if (event === 'order') {
      onOrder(JSON.parse(data).order);
    }
  },
  onclose: () => {
    throw new Error('The live connection closed.');
  },
  onerror: (error) => {
    if (error.isFinal) {
      throw error;
    }
    return RETRY_MS;
  },
});

export {
  claimOrder,
  followOrders,
  getAvailableOrders,
  placeOrder,
  sendRiderLocation,
  updateOrderStatus,
};
