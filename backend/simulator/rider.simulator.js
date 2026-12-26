const dotenv = require('dotenv');
const { getDistanceKm } = require('../utils/distance');

dotenv.config({ quiet: true });

const API_URL = process.env.API_URL || `http://localhost:${process.env.PORT}/api`;
const SPEED_UP = Number(process.env.SPEED_UP || 10);
const UPDATE_MS = SPEED_UP > 1 ? 1000 : 5000;
const TRIP_SECONDS_PER_UPDATE = (UPDATE_MS / 1000) * SPEED_UP;

const MIN_SPEED_KMPH = 15;
const MAX_SPEED_KMPH = 25;
const STOPPED_SHARE = 0.12;
const MIN_STOP_SECONDS = 10;
const MAX_STOP_SECONDS = 20;
const START_OFFSET_DEGREES = 0.005;

const simulateDelivery = async () => {
  const token = await login();
  const order = await getOrder(token);
  const { restaurant } = await callApi(`/restaurants/${order.restaurantId}`);
  const customer = { latitude: order.latitude, longitude: order.longitude };
  let location = order.riderLocation ?? getStartLocation(order, restaurant);
  console.log(`Delivering order ${order.id} at ${SPEED_UP}x speed.`);

  if (order.status === 'READY') {
    location = await travel(token, order.id, location, restaurant, 'restaurant');
    await changeStatus(token, order.id, 'PICKED_UP');
  }

  await travel(token, order.id, location, customer, 'customer');
  await changeStatus(token, order.id, 'DELIVERED');
};

async function login() {
  const { RIDER_EMAIL: email, RIDER_PASSWORD: password } = process.env;
  if (!email || !password) {
    throw new Error('Set RIDER_EMAIL and RIDER_PASSWORD in the backend .env file.');
  }

  const { token } = await callApi('/auth/login', { method: 'POST', body: { email, password } });
  return token;
}

// Continues the rider's current order, or claims the oldest available one.
async function getOrder(token) {
  const { orders } = await callApi('/orders', { token });
  const currentOrder = orders.find(({ status }) => status !== 'DELIVERED');
  if (currentOrder) {
    return currentOrder;
  }

  const { orders: [availableOrder] } = await callApi('/orders/available', { token });
  if (!availableOrder) {
    throw new Error('No order is ready. Mark an order READY, then run this again.');
  }

  const { order } = await callApi(`/orders/${availableOrder.id}/claim`, { method: 'POST', token });
  return order;
}

function getStartLocation({ status }, restaurant) {
  const { latitude, longitude } = restaurant;
  return status === 'PICKED_UP'
    ? { latitude, longitude }
    : { latitude: latitude + START_OFFSET_DEGREES, longitude: longitude + START_OFFSET_DEGREES };
}

async function travel(token, orderId, start, destination, destinationName) {
  let location = start;
  let stoppedUpdates = 0;
  await sendLocation(token, orderId, location);

  while (getDistanceKm(location, destination) > 0) {
    await new Promise((resolve) => { setTimeout(resolve, UPDATE_MS); });
    stoppedUpdates = stoppedUpdates > 0 ? stoppedUpdates - 1 : getNewStop();

    if (stoppedUpdates === 0) {
      location = moveTowards(location, destination);
    }

    await sendLocation(token, orderId, location);
    const distanceKm = getDistanceKm(location, destination).toFixed(2);
    console.log(`${stoppedUpdates ? 'Stopped in traffic' : 'Moving'}: ${distanceKm} km to the ${destinationName}`);
  }

  return location;
}

// Starts stops often enough for the rider to be stopped for about STOPPED_SHARE of the trip.
function getNewStop() {
  const averageStopSeconds = (MIN_STOP_SECONDS + MAX_STOP_SECONDS) / 2;
  const averageUpdates = Math.max(1, averageStopSeconds / TRIP_SECONDS_PER_UPDATE);
  const startChance = STOPPED_SHARE / ((1 - STOPPED_SHARE) * averageUpdates);

  if (Math.random() >= startChance) {
    return 0;
  }

  return Math.max(1, Math.round(getRandomBetween(MIN_STOP_SECONDS, MAX_STOP_SECONDS) / TRIP_SECONDS_PER_UPDATE));
}

function moveTowards(location, destination) {
  const speedKmph = getRandomBetween(MIN_SPEED_KMPH, MAX_SPEED_KMPH);
  const stepKm = (speedKmph / 3600) * TRIP_SECONDS_PER_UPDATE;
  const distanceKm = getDistanceKm(location, destination);

  if (stepKm >= distanceKm) {
    return { latitude: destination.latitude, longitude: destination.longitude };
  }

  const share = stepKm / distanceKm;
  return {
    latitude: location.latitude + (destination.latitude - location.latitude) * share,
    longitude: location.longitude + (destination.longitude - location.longitude) * share,
  };
}

function getRandomBetween(min, max) {
  return min + Math.random() * (max - min);
}

function sendLocation(token, orderId, { latitude, longitude }) {
  return callApi(`/orders/${orderId}/location`, { method: 'PUT', token, body: { latitude, longitude } });
}

async function changeStatus(token, orderId, status) {
  await callApi(`/orders/${orderId}/status`, { method: 'PATCH', token, body: { status } });
  console.log(`Order is now ${status}.`);
}

async function callApi(path, { method = 'GET', token, body } = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      ...(body && { 'Content-Type': 'application/json' }),
      ...(token && { Authorization: `Bearer ${token}` }),
    },
    body: body && JSON.stringify(body),
  });
  const data = response.status === 204 ? null : await response.json();

  if (!response.ok) {
    throw new Error(data.error.message);
  }

  return data;
}

if (!(SPEED_UP > 0)) {
  console.error('Set SPEED_UP to a number above 0.');
  process.exitCode = 1;
} else {
  simulateDelivery().catch((error) => {
    console.error('Simulation stopped:', error.message);
    process.exitCode = 1;
  });
}
