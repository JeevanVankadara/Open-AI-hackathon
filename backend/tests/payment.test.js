const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  callApi, changeStatus, createActors, createPayment, placeOrder, queryDatabase, sendWebhook,
} = require('./helper');

const isPaid = async (order, customer) => (await callApi('GET', `/orders/${order.id}`, customer)).data.isPaid;

test('an order is accepted only after it is paid', async () => {
  const actors = await createActors();
  const { data: order } = await placeOrder(actors);
  const [restaurant] = actors.restaurants;

  const early = await changeStatus(order.id, 'ACCEPTED', restaurant);
  assert.deepEqual([early.status, early.data.error.code], [409, 'PAYMENT_REQUIRED']);
  assert.equal((await sendWebhook(createPayment(order))).status, 200);
  assert.equal((await changeStatus(order.id, 'ACCEPTED', restaurant)).status, 200);
});

test('forged, changed and old webhooks are refused', async () => {
  const actors = await createActors();
  const { data: order } = await placeOrder(actors);
  const event = createPayment(order);
  const oldSeconds = Math.floor(Date.now() / 1000) - 600;

  assert.equal((await sendWebhook(event, { secret: 'wrong' })).status, 401);
  assert.equal((await sendWebhook(event, { seconds: oldSeconds })).status, 401);
  assert.equal((await callApi('POST', '/payments/webhook', { body: event })).status, 401);
  assert.equal((await callApi('POST', '/payments/webhook', { body: event, headers: { 'X-Signature': 't=1,v1=zz' } })).status, 401);
  assert.equal((await sendWebhook({ ...event, data: { ...event.data, amount: 1 } })).status, 409);
  assert.equal(await isPaid(order, actors.customers[0]), false);
});

test('a repeated webhook is processed once', async () => {
  const actors = await createActors();
  const { data: order } = await placeOrder(actors);
  const event = createPayment(order);
  const results = await Promise.all(Array.from({ length: 10 }, () => sendWebhook(event)));

  assert.ok(results.every(({ status }) => status === 200));
  assert.equal(results.filter(({ data }) => !data.duplicate).length, 1);
  assert.equal((await queryDatabase('SELECT id FROM payment_events WHERE order_id = $1', [order.id])).length, 1);
  assert.equal(await isPaid(order, actors.customers[0]), true);
});

test('the mock provider pays through the webhook', async () => {
  const actors = await createActors();
  const { data: order } = await placeOrder(actors);
  const [customer] = actors.customers;

  assert.equal((await callApi('POST', `/orders/${order.id}/pay`, customer)).data.isPaid, true);
  assert.equal((await callApi('POST', `/orders/${order.id}/pay`, customer)).status, 409);
});
