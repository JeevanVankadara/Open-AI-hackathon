const { findAvailableMenuItems } = require('../models/menu.model');
const {
  createOrder, findOrderByKey, findOrders, findOrderById, findAvailableOrders, assignRider, updateOrderStatus,
} = require('../models/order.model');
const { findRestaurantByUserId } = require('../models/restaurant.model');
const { STATUS_CHANGES } = require('../utils/order-status');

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
  const order = await findUserOrder(req.params.id, req.user);

  if (!order) {
    return sendOrderNotFound(res);
  }

  res.json({ order: formatOrder(order) });
};

const listAvailableOrders = async (req, res) => {
  const orders = await findAvailableOrders();
  res.json({ orders: orders.map(formatOrder) });
};

const claimOrder = async (req, res, next) => {
  const riderId = req.user.id;

  try {
    await assignRider(req.params.id, riderId);
  } catch (error) {
    if (error.sqlState === '23505') {
      return res.status(409).json({
        error: { code: 'RIDER_BUSY', message: 'Deliver your current order before taking another.' },
      });
    }
    return next(error);
  }

  const order = await findOrderById(req.params.id, { riderId });
  if (!order) {
    return res.status(409).json({
      error: { code: 'ORDER_UNAVAILABLE', message: 'This order is not available to claim.' },
    });
  }

  res.json({ order: formatOrder(order) });
};

const changeOrderStatus = async (req, res) => {
  const { status } = req.body;
  const { from, roles } = STATUS_CHANGES[status];
  const order = await findUserOrder(req.params.id, req.user);

  if (!order) {
    return sendOrderNotFound(res);
  }

  if (!roles.includes(req.user.role)) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: `Your account role cannot change an order to ${status}.` },
    });
  }

  if (!(await updateOrderStatus(order.id, from, status))) {
    return res.status(409).json({
      error: { code: 'INVALID_STATUS_CHANGE', field: 'status', message: `An order must be ${from} to change to ${status}.` },
    });
  }

  res.json({ order: formatOrder({ ...order, status }) });
};

async function findUserOrder(id, user) {
  const owner = await findOrderOwner(user);
  return owner && findOrderById(id, owner);
}

function sendOrderNotFound(res) {
  res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
}

// Customers own the orders they placed, restaurants the ones they received, and riders the ones they claimed.
async function findOrderOwner({ id, role }) {
  if (role === 'CUSTOMER') {
    return { customerId: id };
  }

  if (role === 'RIDER') {
    return { riderId: id };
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

function formatOrder({
  id, restaurantId, riderId, status, latitude, longitude, totalPaise, createdAt, items,
}) {
  return {
    id,
    restaurantId,
    riderId,
    status,
    latitude,
    longitude,
    totalPaise,
    createdAt,
    items: items.map(({ menuItemId, name, pricePaise, quantity }) => ({ menuItemId, name, pricePaise, quantity })),
  };
}

module.exports = {
  placeOrder,
  listOrders,
  getOrder,
  listAvailableOrders,
  claimOrder,
  changeOrderStatus,
};
