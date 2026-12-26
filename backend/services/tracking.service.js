const { findOrderById } = require('../models/order.model');
const { formatOrder } = require('../utils/order-format');

const subscribers = new Set();

// Calls onOrder with every change to the owner's orders. Returns a function that stops it.
const subscribeToOrders = (owner, onOrder) => {
  const subscriber = { owner, onOrder };
  subscribers.add(subscriber);
  return () => subscribers.delete(subscriber);
};

// The change is already saved, so a failed live update is logged and does not fail the request.
const publishOrder = async (id) => {
  if (!subscribers.size) {
    return;
  }

  try {
    const order = await findOrderById(id);
    const formattedOrder = formatOrder(order);
    subscribers.forEach(({ owner, onOrder }) => {
      if (isOwnedBy(order, owner)) {
        onOrder(formattedOrder);
      }
    });
  } catch (error) {
    console.error('Live update failed:', error.code || error.name);
  }
};

function isOwnedBy(order, owner) {
  return Object.entries(owner).every(([field, value]) => order[field] === value);
}

module.exports = { subscribeToOrders, publishOrder };
