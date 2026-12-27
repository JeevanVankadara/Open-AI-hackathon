const { findOrderById, findTrackedOrders } = require('../models/order.model');
const { formatOrder } = require('../utils/order-format');

const subscribers = new Set();

// Calls onOrder with every change to the owner's orders. Returns a function that stops it.
const subscribeToOrders = (owner, onOrder) => {
  const subscriber = { owner, onOrder };
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
};

const publishOrder = (id) => publish(async () => [await findOrderById(id)]);

// Sends the new rider location to everyone who follows the riders' current orders.
const publishRiderOrders = (riderIds) => publish(() => findTrackedOrders(riderIds));

// The change is already saved, so a failed live update is logged and does not fail the request.
async function publish(loadOrders) {
  if (!subscribers.size) {
    return;
  }

  try {
    const orders = await loadOrders();
    orders.forEach(sendToSubscribers);
  } catch (error) {
    console.error('Live update failed:', error.code || error.name);
  }
}

function sendToSubscribers(order) {
  const formattedOrder = formatOrder(order);
  subscribers.forEach(({ owner, onOrder }) => {
    if (isOwnedBy(order, owner)) {
      onOrder(formattedOrder);
    }
  });
}

function isOwnedBy(order, owner) {
  return Object.entries(owner).every(([field, value]) => order[field] === value);
}

module.exports = { subscribeToOrders, publishOrder, publishRiderOrders };
