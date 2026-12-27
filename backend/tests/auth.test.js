const assert = require('node:assert/strict');
const { randomUUID } = require('crypto');
const { test } = require('node:test');
const { callApi, changeStatus, createActors, placeOrder, queryDatabase } = require('./helper');

const createAccount = (role) => {
  const body = { name: 'Asha', email: `${randomUUID()}@example.com`, password: 'sample-pass', role };
  return callApi('POST', '/auth/signup', { body });
};

test('people sign up, log in and cannot make themselves an admin', async () => {
  const { status, data } = await createAccount('RIDER');
  assert.equal(status, 201);
  assert.equal((await callApi('GET', `/riders/${data.user.id}`, data)).data.isOnline, false);

  const { email } = data.user;
  assert.equal((await callApi('POST', '/auth/login', { body: { email, password: 'sample-pass' } })).status, 200);
  assert.equal((await callApi('POST', '/auth/login', { body: { email, password: 'wrong-pass' } })).status, 401);
  assert.equal((await createAccount('ADMIN')).status, 400);
  assert.equal((await callApi('GET', '/riders', data)).status, 403);
});

test('an admin sees every order and rider, and can cancel a new order', async () => {
  const { data: { user } } = await createAccount('CUSTOMER');
  await queryDatabase("UPDATE users SET role = 'ADMIN' WHERE id = $1", [user.id]);
  const { data: admin } = await callApi('POST', '/auth/login', { body: { email: user.email, password: 'sample-pass' } });
  const actors = await createActors({ riders: 1 });
  const { data: order } = await placeOrder(actors);

  assert.equal((await callApi('GET', `/orders/${order.id}`, admin)).data.id, order.id);
  assert.ok((await callApi('GET', '/orders', admin)).data.orders.some(({ id }) => id === order.id));
  assert.ok((await callApi('GET', '/riders', admin)).data.riders.some(({ id }) => id === actors.riders[0].id));
  assert.equal((await changeStatus(order.id, 'ACCEPTED', admin)).status, 403);
  assert.equal((await changeStatus(order.id, 'CANCELLED', admin)).data.status, 'CANCELLED');
});

// This test comes last, because it uses up the login limit of this computer.
test('too many login attempts are refused for a while', async () => {
  const body = { email: 'nobody@example.com', password: 'wrong-pass' };
  const results = await Promise.all(Array.from({ length: 31 }, () => callApi('POST', '/auth/login', { body })));
  const refused = results.find(({ status }) => status === 429);
  assert.equal(refused.data.error.code, 'TOO_MANY_REQUESTS');
});
