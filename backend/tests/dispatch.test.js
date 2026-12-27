const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  acceptOffer, callApi, changeStatus, createActors, createReadyOrder, getOffers, queryDatabase, sendLocation, waitFor, waitForOffer,
} = require('./helper');

const expireOffer = (id) => queryDatabase("UPDATE offers SET expires_at = now() - interval '1 second' WHERE id = $1", [id]);

const waitForAnyOffer = (riders) => waitFor(async () => {
  const offers = await Promise.all(riders.map(getOffers));
  const index = offers.findIndex(({ length }) => length);
  return index >= 0 && { rider: riders[index], offer: offers[index][0] };
}, 'no rider got an offer');

test('the nearest rider gets the offer', async () => {
  const actors = await createActors({ riders: 5 });
  const nearest = actors.riders[3];
  await sendLocation(nearest, actors.near);
  await waitFor(async () => {
    const { data } = await callApi('GET', `/riders/${nearest.id}`, nearest);
    return Math.abs(data.location?.latitude - actors.near.lat) < 0.0001;
  }, 'the location was not saved');

  const order = await createReadyOrder(actors);
  const { rider, offer } = await waitForAnyOffer(actors.riders);
  assert.equal(rider.id, nearest.id);
  assert.equal(offer.order_id, order.id);
});

test('an offer that times out moves to the next rider, and a late accept is refused', async () => {
  const actors = await createActors({ riders: 2 });
  await createReadyOrder(actors);
  const first = await waitForAnyOffer(actors.riders);
  await expireOffer(first.offer.offer_id);

  const late = await acceptOffer(first.rider, first.offer.offer_id);
  assert.deepEqual([late.status, late.data.error.code], [409, 'OFFER_CLOSED']);

  const nextRider = actors.riders.find(({ id }) => id !== first.rider.id);
  const nextOffer = await waitForOffer(nextRider);
  assert.equal((await acceptOffer(nextRider, nextOffer.offer_id)).data.riderId, nextRider.id);
  assert.equal((await acceptOffer(first.rider, first.offer.offer_id)).status, 409);
});

test('a declined offer goes to another rider only', async () => {
  const actors = await createActors({ riders: 2 });
  await createReadyOrder(actors);
  const { rider, offer } = await waitForAnyOffer(actors.riders);
  assert.equal((await callApi('POST', `/riders/${rider.id}/offers/${offer.offer_id}/reject`, rider)).status, 204);

  await waitForOffer(actors.riders.find(({ id }) => id !== rider.id));
  assert.deepEqual(await getOffers(rider), []);
});

test('a rider who is silent for 60 seconds is offline and gets no offers', async () => {
  const actors = await createActors({ riders: 1 });
  const [rider] = actors.riders;
  const isOnline = async () => (await callApi('GET', `/riders/${rider.id}`, rider)).data.isOnline;
  await waitFor(isOnline, 'the rider did not come online');
  await queryDatabase("UPDATE rider_locations SET last_seen_at = now() - interval '61 seconds' WHERE rider_id = $1", [rider.id]);

  assert.equal(await isOnline(), false);
  await createReadyOrder(actors);
  await new Promise((resolve) => { setTimeout(resolve, 1500); });
  assert.deepEqual(await getOffers(rider), []);

  await sendLocation(rider, actors.near);
  assert.ok(await waitForOffer(rider));
});

test('riders cannot act for each other', async () => {
  const actors = await createActors({ riders: 2 });
  const [first, second] = actors.riders;
  await createReadyOrder(actors);
  const { rider, offer } = await waitForAnyOffer(actors.riders);
  const other = rider.id === first.id ? second : first;

  assert.equal((await acceptOffer(other, offer.offer_id)).status, 404);
  assert.equal((await acceptOffer({ id: rider.id, token: other.token }, offer.offer_id)).status, 403);
  assert.equal((await sendLocation({ id: rider.id, token: other.token }, actors.near)).status, 403);
});

test('two orders for one route go to the same rider', async () => {
  const actors = await createActors({ riders: 3 });
  await createReadyOrder(actors);
  const { rider, offer } = await waitForAnyOffer(actors.riders);
  await acceptOffer(rider, offer.offer_id);

  // Another rider is now closer, but the first one is already collecting from this restaurant.
  await sendLocation(actors.riders.find(({ id }) => id !== rider.id), actors.near);
  await new Promise((resolve) => { setTimeout(resolve, 1000); });
  await createReadyOrder(actors);
  assert.equal((await waitForAnyOffer(actors.riders)).rider.id, rider.id);
});

test('parallel dispatch never gives an order to two riders or passes a capacity', async () => {
  const actors = await createActors({ riders: 10, restaurants: 1, customers: 1, rider_capacity: 2 });
  const orders = await Promise.all(Array.from({ length: 30 }, () => createReadyOrder(actors)));
  const orderIds = orders.map(({ id }) => id);
  const acceptedOrders = [];

  // Each accept is sent five times at once, to test the race on every offer.
  await waitFor(async () => {
    const results = await Promise.all(actors.riders.map(async (rider) => {
      const offers = await getOffers(rider);
      return Promise.all(offers.map(async (offer) => {
        const answers = await Promise.all(Array.from({ length: 5 }, () => acceptOffer(rider, offer.offer_id)));
        assert.ok(answers.every(({ status, data }) => status === 200 && data.riderId === rider.id));
        return offer.order_id;
      }));
    }));
    acceptedOrders.push(...results.flat());
    return acceptedOrders.length >= 20;
  }, 'the riders were not filled');

  await new Promise((resolve) => { setTimeout(resolve, 1500); });
  const loads = await queryDatabase('SELECT rider_id, count(*)::int AS count FROM orders WHERE id = ANY($1) AND rider_id IS NOT NULL GROUP BY rider_id', [orderIds]);
  assert.equal(new Set(acceptedOrders).size, 20);
  assert.deepEqual(loads.map(({ count }) => count), Array(10).fill(2));

  // Delivering twice at the same time frees only one place.
  const rider = actors.riders.find(({ id }) => id === loads[0].rider_id);
  const { data: { orders: [order] } } = await callApi('GET', '/orders', rider);
  await changeStatus(order.id, 'PICKED_UP', rider);
  const deliveries = await Promise.all([changeStatus(order.id, 'DELIVERED', rider), changeStatus(order.id, 'DELIVERED', rider)]);
  assert.deepEqual(deliveries.map(({ status }) => status).sort(), [200, 409]);
  assert.ok(await waitForOffer(rider));
});
