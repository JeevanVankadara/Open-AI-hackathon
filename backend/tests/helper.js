const { randomUUID } = require('crypto');
const { after } = require('node:test');
const { Pool } = require('pg');
const { createSignature } = require('../utils/signature');
const { DATABASE_URI, PORT, WEBHOOK_SECRET } = require('./config');

const API_URL = `http://127.0.0.1:${PORT}/api`;
const WAIT_MS = 10_000;

const pool = new Pool({ connectionString: DATABASE_URI, max: 2 });
after(() => pool.end());

const queryDatabase = async (sql, values) => (await pool.query(sql, values)).rows;

const callApi = async (method, path, { token, body, headers } = {}) => {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
      ...headers,
    },
    body: typeof body === 'string' ? body : body && JSON.stringify(body),
  });
  return { status: response.status, data: response.status === 204 ? null : await response.json() };
};

// Every test uses its own place on the map, so riders from other tests are always out of reach.
const createActors = async (counts) => {
  const near = { lat: Math.random() * 100 - 50, lng: Math.random() * 300 - 150 };
  const { data } = await callApi('POST', '/eval/actors', { body: { riders: 0, restaurants: 1, customers: 1, near, ...counts } });
  return { ...data, near };
};

const placeOrder = async ({ restaurants: [restaurant], customers: [customer], near }, options = {}) => {
  const { data: { menuItems } } = await callApi('GET', `/restaurants/${restaurant.id}/menu`);
  return callApi('POST', '/orders', {
    token: customer.token,
    headers: { 'Idempotency-Key': options.key ?? randomUUID() },
    body: { restaurant_id: restaurant.id, ...near, items: [{ menu_item_id: menuItems[0].id, quantity: 1 }] },
  });
};

const sendWebhook = (event, { secret = WEBHOOK_SECRET, seconds } = {}) => {
  const body = JSON.stringify(event);
  return callApi('POST', '/payments/webhook', { body, headers: { 'X-Signature': createSignature(body, secret, seconds) } });
};

const createPayment = ({ id, total }) => ({
  id: `evt_${randomUUID()}`, type: 'payment.succeeded', data: { order_id: id, amount: total },
});

const changeStatus = (id, status, { token }) => callApi('POST', `/orders/${id}/status`, { token, body: { status } });

// Places, pays, accepts and finishes cooking an order, so that dispatch starts.
const createReadyOrder = async (actors) => {
  const { data: order } = await placeOrder(actors);
  await sendWebhook(createPayment(order));
  await changeStatus(order.id, 'ACCEPTED', actors.restaurants[0]);
  const { data } = await changeStatus(order.id, 'READY', actors.restaurants[0]);
  return data;
};

const getOffers = async ({ id, token }) => (await callApi('GET', `/riders/${id}/offers`, { token })).data.offers;

const acceptOffer = ({ id, token }, offerId) => callApi('POST', `/riders/${id}/offers/${offerId}/accept`, { token });

const sendLocation = ({ id, token }, body) => callApi('POST', `/riders/${id}/location`, { token, body });

// Repeats a check until it gives a value, because dispatch and location saves run in the background.
const waitFor = async (check, message) => {
  const endTime = Date.now() + WAIT_MS;
  while (Date.now() < endTime) {
    const value = await check();
    if (value) {
      return value;
    }
    await new Promise((resolve) => { setTimeout(resolve, 100); });
  }
  throw new Error(`Timed out: ${message}`);
};

const waitForOffer = (rider) => waitFor(async () => (await getOffers(rider))[0], 'the rider got no offer');

module.exports = {
  API_URL,
  acceptOffer,
  callApi,
  changeStatus,
  createActors,
  createPayment,
  createReadyOrder,
  getOffers,
  placeOrder,
  queryDatabase,
  sendLocation,
  sendWebhook,
  waitFor,
  waitForOffer,
};
