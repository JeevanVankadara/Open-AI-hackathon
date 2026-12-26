const { getDB } = require('../config/db');
const { TRACKED_STATUSES } = require('../utils/order-status');

const createOrder = (data, items) => getDB().transaction(async (tx) => {
  const order = await tx.orm.public.Order.create(data);
  const orderItems = await tx.orm.public.OrderItem.createAll(
    items.map((item) => ({ ...item, orderId: order.id })),
  );
  return { ...order, items: orderItems };
});

const findOrderByKey = (customerId, idempotencyKey) => getDB().orm.public.Order
  .where({ customerId, idempotencyKey })
  .include('items')
  .include('restaurant', selectLocation)
  .first();

const findOrders = (owner) => getDB().orm.public.Order
  .where(owner)
  .include('items')
  .include('restaurant', selectLocation)
  .orderBy((order) => order.createdAt.desc())
  .all();

const findOrderById = (id, owner) => getDB().orm.public.Order
  .where({ id, ...owner })
  .include('items')
  .include('restaurant', selectLocation)
  .first();

const findAvailableOrders = () => getDB().orm.public.Order
  .where({ status: 'READY' })
  .where((order) => order.riderId.isNull())
  .include('items')
  .include('restaurant', selectLocation)
  .orderBy((order) => order.createdAt.asc())
  .all();

// The empty rider check lets only one rider claim an order.
const assignRider = (id, riderId) => getDB().orm.public.Order
  .where({ id, status: 'READY' })
  .where((order) => order.riderId.isNull())
  .updateAndCount({ riderId });

// Matching the current status stops two simultaneous changes from both succeeding.
const updateOrderStatus = async (id, currentStatus, newStatus) => {
  const updatedCount = await getDB().orm.public.Order
    .where({ id, status: currentStatus })
    .updateAndCount({ status: newStatus });
  return updatedCount === 1;
};

// Overwrites the last location, because customers only need the latest one.
const updateRiderLocation = async (id, riderId, { latitude, longitude }) => {
  const updatedCount = await getDB().orm.public.Order
    .where({ id, riderId })
    .where((order) => order.status.in(TRACKED_STATUSES))
    .updateAndCount({ riderLatitude: latitude, riderLongitude: longitude });
  return updatedCount === 1;
};

function selectLocation(restaurant) {
  return restaurant.select('latitude', 'longitude');
}

module.exports = {
  createOrder,
  findOrderByKey,
  findOrders,
  findOrderById,
  findAvailableOrders,
  assignRider,
  updateOrderStatus,
  updateRiderLocation,
};
