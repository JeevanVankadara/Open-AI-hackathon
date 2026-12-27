const { findOrderById, findOrders } = require('../models/order.model');
const { findOrderOwner, findUserOrder } = require('../services/order.service');
const { subscribeToOrders } = require('../services/tracking.service');
const { formatOrder } = require('../utils/order-format');

const HEARTBEAT_MS = 25_000;

// Follows one order. Each event holds the order, and the first one arrives at once.
const trackOrder = async (req, res) => {
  const order = await findUserOrder(req.params.id, req.user);
  if (!order) {
    return res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
  }

  await streamChanges(res, { id: order.id }, {
    sendCurrent: async () => sendEvent(res, formatOrder(await findOrderById(order.id))),
    sendChange: (changedOrder) => sendEvent(res, changedOrder),
  });
};

// Follows all of the user's orders. It sends the current ones first, then each order again whenever it changes.
const streamOrders = async (req, res) => {
  const owner = await findOrderOwner(req.user);
  if (!owner) {
    return res.status(404).json({
      error: { code: 'RESTAURANT_NOT_FOUND', message: 'Create your restaurant before following its orders.' },
    });
  }

  await streamChanges(res, owner, {
    sendCurrent: async () => sendEvent(res, { orders: (await findOrders(owner)).map(formatOrder) }, 'orders'),
    sendChange: (order) => sendEvent(res, { order }, 'order'),
  });
};

async function streamChanges(res, owner, { sendCurrent, sendChange }) {
  // Changes that arrive while the current orders load are sent after them.
  let waitingOrders = [];
  const unsubscribe = subscribeToOrders(owner, (order) => {
    if (waitingOrders) {
      waitingOrders.push(order);
    } else {
      sendChange(order);
    }
  });
  res.on('close', unsubscribe);

  try {
    await sendCurrent();
  } catch (error) {
    unsubscribe();
    throw error;
  }

  waitingOrders.forEach(sendChange);
  waitingOrders = null;

  // Regular traffic keeps proxies from closing a quiet connection.
  const heartbeat = setInterval(() => res.write(': keep-alive\n\n'), HEARTBEAT_MS);
  res.on('close', () => clearInterval(heartbeat));
  if (res.closed) {
    clearInterval(heartbeat);
  }
}

function sendEvent(res, data, name = 'message') {
  if (!res.headersSent) {
    res.set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'X-Accel-Buffering': 'no',
    });
  }
  res.write(`event: ${name}\ndata: ${JSON.stringify(data)}\n\n`);
}

module.exports = { trackOrder, streamOrders };
