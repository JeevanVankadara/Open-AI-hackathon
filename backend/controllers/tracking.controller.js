const { findOrders, updateRiderLocation } = require('../models/order.model');
const { findOrderOwner } = require('../services/order.service');
const { publishOrder, subscribeToOrders } = require('../services/tracking.service');
const { formatOrder } = require('../utils/order-format');

const HEARTBEAT_MS = 25_000;

const saveRiderLocation = async (req, res) => {
  const { latitude, longitude } = req.body;

  if (!(await updateRiderLocation(req.params.id, req.user.id, { latitude, longitude }))) {
    return res.status(409).json({
      error: { code: 'ORDER_NOT_ACTIVE', message: 'You can only share your location for an order you are delivering.' },
    });
  }

  await publishOrder(req.params.id);
  res.status(204).end();
};

// Sends all current orders first, then each order again whenever it changes.
const streamOrders = async (req, res) => {
  const owner = await findOrderOwner(req.user);
  if (!owner) {
    return res.status(404).json({
      error: { code: 'RESTAURANT_NOT_FOUND', message: 'Create your restaurant before following its orders.' },
    });
  }

  // Changes that arrive while the current orders load are sent after them.
  let waitingOrders = [];
  const unsubscribe = subscribeToOrders(owner, (order) => {
    if (waitingOrders) {
      waitingOrders.push(order);
    } else {
      sendEvent(res, 'order', { order });
    }
  });
  res.on('close', unsubscribe);

  let orders;
  try {
    orders = await findOrders(owner);
  } catch (error) {
    unsubscribe();
    throw error;
  }

  if (res.closed) {
    return;
  }

  res.set({
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache, no-transform',
    'X-Accel-Buffering': 'no',
  });
  sendEvent(res, 'orders', { orders: orders.map(formatOrder) });
  waitingOrders.forEach((order) => sendEvent(res, 'order', { order }));
  waitingOrders = null;

  // Regular traffic keeps proxies from closing a quiet connection.
  const heartbeat = setInterval(() => res.write(': keep-alive\n\n'), HEARTBEAT_MS);
  res.on('close', () => clearInterval(heartbeat));
};

function sendEvent(res, name, data) {
  res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
}

module.exports = { saveRiderLocation, streamOrders };
