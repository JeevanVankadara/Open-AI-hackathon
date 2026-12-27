const { randomUUID } = require('crypto');
const { callApi, wait } = require('./api');

const RIDER_COUNT = Number(process.env.RIDERS || 100);
const ORDER_COUNT = Number(process.env.ORDERS || 200);
const TIME_LIMIT_MS = Number(process.env.SECONDS || 120) * 1000;
const RESTAURANT_COUNT = 10;
const CUSTOMER_COUNT = 20;
const RIDER_CAPACITY = 2;
const CENTER = { lat: 17.4239, lng: 78.4483 };
const PING_MS = 5000;
const OFFER_CHECK_MS = 1000;
const ORDER_SHARE_OF_TIME = 0.5;
const STEP_DEGREES = 0.002;

const acceptedRiders = new Map();
const deliveredOrders = new Set();
const problems = [];
let isRunning = true;

// Creates moving riders and many orders, then checks that every order went to exactly one rider.
const simulateLoad = async () => {
  const startTime = Date.now();
  const { riders, restaurants, customers } = await callApi('/eval/actors', {
    method: 'POST',
    body: {
      riders: RIDER_COUNT,
      restaurants: RESTAURANT_COUNT,
      customers: CUSTOMER_COUNT,
      near: CENTER,
      rider_capacity: RIDER_CAPACITY,
    },
  });
  const menus = await Promise.all(restaurants.map(({ id }) => callApi(`/restaurants/${id}/menu`)));
  console.log(`Created ${riders.length} riders. Sending ${ORDER_COUNT} orders.`);

  const riderLoops = riders.flatMap((rider) => [moveRider(rider), deliverOrders(rider)]);
  const orderGapMs = (TIME_LIMIT_MS * ORDER_SHARE_OF_TIME) / ORDER_COUNT;
  await Promise.all(Array.from({ length: ORDER_COUNT }, async (_, index) => {
    await wait(index * orderGapMs);
    const restaurantIndex = index % restaurants.length;
    await runSafely(() => createReadyOrder(
      customers[index % customers.length], restaurants[restaurantIndex], menus[restaurantIndex].menuItems[0],
    ));
  }));

  while (deliveredOrders.size < ORDER_COUNT && Date.now() - startTime < TIME_LIMIT_MS) {
    await wait(OFFER_CHECK_MS);
  }
  isRunning = false;
  await Promise.all(riderLoops);
  showResults((Date.now() - startTime) / 1000);
};

async function createReadyOrder(customer, restaurant, menuItem) {
  const { id } = await callApi('/orders', {
    method: 'POST',
    token: customer.token,
    headers: { 'Idempotency-Key': randomUUID() },
    body: { restaurantId: restaurant.id, ...CENTER, items: [{ menuItemId: menuItem.id, quantity: 1 }] },
  });
  await callApi(`/orders/${id}/pay`, { method: 'POST', token: customer.token });
  await changeStatus(id, 'ACCEPTED', restaurant);
  await changeStatus(id, 'READY', restaurant);
}

async function moveRider({ id, token }) {
  const location = { lat: CENTER.lat + getStep() * 5, lng: CENTER.lng + getStep() * 5 };
  await wait(Math.random() * PING_MS);

  while (isRunning) {
    location.lat += getStep();
    location.lng += getStep();
    await runSafely(() => callApi(`/riders/${id}/location`, { method: 'POST', token, body: location }));
    await wait(PING_MS);
  }
}

async function deliverOrders(rider) {
  while (isRunning) {
    await runSafely(async () => {
      const { offers } = await callApi(`/riders/${rider.id}/offers`, rider);
      await Promise.all(offers.map((offer) => deliverOrder(rider, offer)));
    });
    await wait(OFFER_CHECK_MS);
  }
}

async function deliverOrder(rider, { offer_id: offerId, order_id: orderId }) {
  await callApi(`/riders/${rider.id}/offers/${offerId}/accept`, { method: 'POST', token: rider.token });

  if (acceptedRiders.has(orderId)) {
    problems.push(`Order ${orderId} was given to two riders.`);
  }
  acceptedRiders.set(orderId, rider.id);

  const { openOrders, capacity } = await callApi(`/riders/${rider.id}`, rider);
  if (openOrders > capacity) {
    problems.push(`Rider ${rider.id} has ${openOrders} orders.`);
  }

  await changeStatus(orderId, 'PICKED_UP', rider);
  await changeStatus(orderId, 'DELIVERED', rider);
  deliveredOrders.add(orderId);
}

function changeStatus(orderId, status, { token }) {
  return callApi(`/orders/${orderId}/status`, { method: 'POST', token, body: { status } });
}

// Saves the error and goes on, so one failed request does not stop the whole simulation.
async function runSafely(action) {
  try {
    await action();
  } catch (error) {
    problems.push(error.message);
  }
}

function getStep() {
  return (Math.random() - 0.5) * STEP_DEGREES;
}

function showResults(seconds) {
  console.log(`Delivered ${deliveredOrders.size} of ${ORDER_COUNT} orders in ${seconds.toFixed(0)} seconds.`);
  console.log(problems.length ? `Problems: ${problems.length}` : 'No order had two riders, and no rider passed the capacity.');
  [...new Set(problems)].slice(0, 5).forEach((problem) => console.log(`- ${problem}`));
  process.exitCode = problems.length || deliveredOrders.size < ORDER_COUNT ? 1 : 0;
}

simulateLoad().catch((error) => {
  console.error('Simulation stopped:', error.message);
  process.exitCode = 1;
});
