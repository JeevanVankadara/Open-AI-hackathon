const { findAvailableMenuItems } = require('../models/menu.model');
const { createOrder, findOrderByKey, findOrders, findOrderById } = require('../models/order.model');
const { findRestaurantByUserId } = require('../models/restaurant.model');

const placeOrder = async (req, res, next) => {
  const { restaurantId, latitude, longitude, items: cartItems } = req.body;
  const customerId = req.user.id;
  const idempotencyKey = req.get('Idempotency-Key');

  const existingOrder = await findOrderByKey(customerId, idempotencyKey);
  if (existingOrder) {
    return res.json({ order: formatOrder(existingOrder) });
  }

  const items = await priceItems(restaurantId, cartItems);
  if (!items) {
    return res.status(409).json({
      error: { code: 'ITEMS_UNAVAILABLE', field: 'items', message: 'Some items are not available at this restaurant.' },
    });
  }

  const totalPaise = items.reduce((total, { pricePaise, quantity }) => total + pricePaise * quantity, 0);

  try {
    const order = await createOrder({
      customerId, restaurantId, latitude, longitude, totalPaise, idempotencyKey,
    }, items);
    res.status(201).json({ order: formatOrder(order) });
  } catch (error) {
    // A simultaneous request with the same key can save its order first.
    const savedOrder = error.sqlState === '23505' && await findOrderByKey(customerId, idempotencyKey);
    if (savedOrder) {
      res.json({ order: formatOrder(savedOrder) });
    } else {
      next(error);
    }
  }
};

const listOrders = async (req, res) => {
  const owner = await findOrderOwner(req.user);
  const orders = owner ? await findOrders(owner) : [];
  res.json({ orders: orders.map(formatOrder) });
};

const getOrder = async (req, res) => {
  const owner = await findOrderOwner(req.user);
  const order = owner && await findOrderById(req.params.id, owner);

  if (!order) {
    return res.status(404).json({
      error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' },
    });
  }

  res.json({ order: formatOrder(order) });
};

// Customers own the orders they placed. Restaurants own the orders they received.
async function findOrderOwner({ id, role }) {
  if (role === 'CUSTOMER') {
    return { customerId: id };
  }

  const restaurant = await findRestaurantByUserId(id);
  return restaurant && { restaurantId: restaurant.id };
}

async function priceItems(restaurantId, items) {
  const menuItems = await findAvailableMenuItems(restaurantId, items.map(({ menuItemId }) => menuItemId));
  if (menuItems.length !== items.length) {
    return null;
  }

  const menuItemsById = new Map(menuItems.map((menuItem) => [menuItem.id, menuItem]));
  return items.map(({ menuItemId, quantity }) => {
    const { id, name, pricePaise } = menuItemsById.get(menuItemId.toLowerCase());
    return { menuItemId: id, name, pricePaise, quantity };
  });
}

function formatOrder({ id, restaurantId, status, latitude, longitude, totalPaise, createdAt, items }) {
  return {
    id,
    restaurantId,
    status,
    latitude,
    longitude,
    totalPaise,
    createdAt,
    items: items.map(({ menuItemId, name, pricePaise, quantity }) => ({ menuItemId, name, pricePaise, quantity })),
  };
}

module.exports = { placeOrder, listOrders, getOrder };
