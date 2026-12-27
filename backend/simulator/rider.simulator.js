const { getDistanceKm } = require('../utils/distance');
const { callApi, wait } = require('./api');

const SPEED_UP = Number(process.env.SPEED_UP || 10);
const UPDATE_MS = SPEED_UP > 1 ? 1000 : 5000;
const TRIP_SECONDS_PER_UPDATE = (UPDATE_MS / 1000) * SPEED_UP;

const MIN_SPEED_KMPH = 15;
const MAX_SPEED_KMPH = 25;
const STOPPED_SHARE = 0.12;
const MIN_STOP_SECONDS = 10;
const MAX_STOP_SECONDS = 20;
const START_OFFSET_DEGREES = 0.005;
const OFFER_CHECK_MS = 2000;

const simulateDelivery = async () => {
  const rider = await login();
  const order = await getCurrentOrder(rider) ?? await waitForOrder(rider);
  const { restaurant } = await callApi(`/restaurants/${order.restaurantId}`);
  const customer = { latitude: order.latitude, longitude: order.longitude };
  let location = order.riderLocation ?? getStartLocation(restaurant);
  console.log(`Delivering order ${order.id} at ${SPEED_UP}x speed.`);

  if (order.status === 'READY') {
    location = await travel(rider, location, restaurant, 'restaurant');
    await changeStatus(rider, order.id, 'PICKED_UP');
  }

  await travel(rider, location, customer, 'customer');
  await changeStatus(rider, order.id, 'DELIVERED');
};

async function login() {
  const { RIDER_EMAIL: email, RIDER_PASSWORD: password } = process.env;
  if (!email || !password) {
    throw new Error('Set RIDER_EMAIL and RIDER_PASSWORD in the backend .env file.');
  }

  const { user, token } = await callApi('/auth/login', { method: 'POST', body: { email, password } });
  return { id: user.id, token };
}

async function getCurrentOrder({ token }) {
  const { orders } = await callApi('/orders', { token });
  return orders.find(({ status }) => status !== 'DELIVERED');
}

// Stays online near the first restaurant until an offer arrives, then accepts it.
async function waitForOrder(rider) {
  const { restaurants: [restaurant] } = await callApi('/restaurants');
  if (!restaurant) {
    throw new Error('Create a restaurant first.');
  }

  console.log(`Online near ${restaurant.name}. Mark an order READY to get an offer.`);
  while (true) {
    await sendLocation(rider, getStartLocation(restaurant));
    const { offers: [offer] } = await callApi(`/riders/${rider.id}/offers`, rider);
    if (offer) {
      return callApi(`/riders/${rider.id}/offers/${offer.offer_id}/accept`, { method: 'POST', token: rider.token });
    }
    await wait(OFFER_CHECK_MS);
  }
}

function getStartLocation({ latitude, longitude }) {
  return { latitude: latitude + START_OFFSET_DEGREES, longitude: longitude + START_OFFSET_DEGREES };
}

async function travel(rider, start, destination, destinationName) {
  let location = start;
  let stoppedUpdates = 0;
  await sendLocation(rider, location);

  while (getDistanceKm(location, destination) > 0) {
    await wait(UPDATE_MS);
    stoppedUpdates = stoppedUpdates > 0 ? stoppedUpdates - 1 : getNewStop();

    if (stoppedUpdates === 0) {
      location = moveTowards(location, destination);
    }

    await sendLocation(rider, location);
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

function sendLocation({ id, token }, { latitude, longitude }) {
  return callApi(`/riders/${id}/location`, { method: 'POST', token, body: { latitude, longitude } });
}

async function changeStatus({ token }, orderId, status) {
  await callApi(`/orders/${orderId}/status`, { method: 'POST', token, body: { status } });
  console.log(`Order is now ${status}.`);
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
