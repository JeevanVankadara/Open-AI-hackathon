const assert = require('node:assert/strict');
const { randomUUID } = require('crypto');
const { test } = require('node:test');
const {
  acceptOffer, callApi, changeStatus, createActors, createPayment, placeOrder, sendWebhook, waitForOffer,
} = require('./helper');

test('an order goes through every status in order', async () => {
  const actors = await createActors({ riders: 1 });
  const { riders: [rider], restaurants: [restaurant] } = actors;
  const { status, data: order } = await placeOrder(actors);
  assert.equal(status, 201);
  assert.deepEqual([order.status, order.total, order.isPaid], ['PLACED', 4000, false]);

  assert.equal((await changeStatus(order.id, 'READY', restaurant)).status, 409);
  await sendWebhook(createPayment(order));
  assert.equal((await changeStatus(order.id, 'ACCEPTED', restaurant)).data.status, 'ACCEPTED');
  assert.equal((await changeStatus(order.id, 'ACCEPTED', restaurant)).status, 409);
  assert.equal((await changeStatus(order.id, 'CANCELLED', restaurant)).status, 409);
  assert.equal((await changeStatus(order.id, 'READY', restaurant)).data.status, 'READY');

  const offer = await waitForOffer(rider);
  assert.equal((await changeStatus(order.id, 'PICKED_UP', rider)).status, 404);
  await acceptOffer(rider, offer.offer_id);
  assert.equal((await changeStatus(order.id, 'DELIVERED', rider)).status, 409);
  assert.equal((await changeStatus(order.id, 'PICKED_UP', rider)).data.status, 'PICKED_UP');
  assert.equal((await changeStatus(order.id, 'PICKED_UP', restaurant)).status, 403);
  assert.equal((await changeStatus(order.id, 'DELIVERED', rider)).data.status, 'DELIVERED');
  assert.equal((await callApi('GET', `/riders/${rider.id}`, rider)).data.openOrders, 0);
});

test('repeated and parallel requests with one key create one order', async () => {
  const actors = await createActors();
  const key = randomUUID();
  const results = await Promise.all(Array.from({ length: 10 }, () => placeOrder(actors, { key })));
  results.push(await placeOrder(actors, { key }));

  assert.equal(new Set(results.map(({ data }) => data.id)).size, 1);
  assert.equal(results.filter(({ status }) => status === 201).length, 1);
  const { data } = await callApi('GET', '/orders', actors.customers[0]);
  assert.equal(data.orders.length, 1);
});

test('people only see and change their own orders', async () => {
  const actors = await createActors();
  const others = await createActors();
  const { data: order } = await placeOrder(actors);

  assert.equal((await callApi('GET', `/orders/${order.id}`)).status, 401);
  assert.equal((await callApi('GET', `/orders/${order.id}`, others.customers[0])).status, 404);
  assert.equal((await callApi('GET', `/orders/${order.id}/track`, others.customers[0])).status, 404);
  assert.equal((await changeStatus(order.id, 'CANCELLED', others.restaurants[0])).status, 404);
  assert.equal((await changeStatus(order.id, 'ACCEPTED', actors.customers[0])).status, 403);
  assert.equal((await changeStatus(order.id, 'CANCELLED', actors.customers[0])).data.status, 'CANCELLED');
});

test('wrong input gets one consistent error format', async () => {
  const { customers: [customer] } = await createActors();
  const results = [
    await callApi('POST', '/orders', { token: customer.token, body: {} }),
    await callApi('POST', '/orders', { token: customer.token, body: '{wrong' }),
    await callApi('GET', '/orders/not-an-id', customer),
    await callApi('POST', '/eval/actors', { body: { riders: -1 } }),
    await callApi('GET', '/nothing-here'),
  ];

  assert.deepEqual(results.map(({ status }) => status), [400, 400, 400, 400, 404]);
  results.forEach(({ data }) => {
    assert.equal(typeof data.error.code, 'string');
    assert.equal(typeof data.error.message, 'string');
  });
});
