const assert = require('node:assert/strict');
const { test } = require('node:test');
const {
  API_URL, acceptOffer, changeStatus, createActors, createReadyOrder, sendLocation, waitFor, waitForOffer,
} = require('./helper');

// Collects the orders from a live connection until the test ends.
const followOrder = async (id, { token }, signal) => {
  const response = await fetch(`${API_URL}/orders/${id}/track`, { headers: { Authorization: `Bearer ${token}` }, signal });
  const events = [];
  const readEvents = async () => {
    let text = '';
    for await (const chunk of response.body.pipeThrough(new TextDecoderStream())) {
      const parts = (text + chunk).split('\n\n');
      text = parts.pop();
      parts.forEach((part) => {
        const data = part.split('\n').find((line) => line.startsWith('data: '));
        if (data) {
          events.push(JSON.parse(data.slice(6)));
        }
      });
    }
  };
  readEvents().catch(() => {});
  return { response, events };
};

test('a customer sees the status, rider location and ETA live', async (context) => {
  const controller = new AbortController();
  context.after(() => controller.abort());
  const actors = await createActors({ riders: 1 });
  const { riders: [rider], customers: [customer], near } = actors;
  const order = await createReadyOrder(actors);
  const { response, events } = await followOrder(order.id, customer, controller.signal);
  assert.match(response.headers.get('content-type'), /text\/event-stream/);
  await waitFor(() => events.length === 1 && events[0].status === 'READY', 'the first event is missing');

  await acceptOffer(rider, (await waitForOffer(rider)).offer_id);
  await waitFor(() => events.at(-1).riderId === rider.id, 'the rider event is missing');
  await changeStatus(order.id, 'PICKED_UP', rider);

  await sendLocation(rider, { lat: near.lat + 0.03, lng: near.lng });
  const farEvent = await waitFor(() => events.find(({ status, etaMinutes }) => status === 'PICKED_UP' && etaMinutes === 11), 'the first ETA is missing');
  assert.ok(Math.abs(farEvent.riderLocation.latitude - near.lat - 0.03) < 0.0001);
  await sendLocation(rider, { lat: near.lat + 0.01, lng: near.lng });
  await waitFor(() => events.at(-1).etaMinutes === 4, 'the ETA did not change');

  await changeStatus(order.id, 'DELIVERED', rider);
  await waitFor(() => events.at(-1).status === 'DELIVERED', 'the delivered event is missing');
});
