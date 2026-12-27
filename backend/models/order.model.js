const { getDB } = require('../config/db');
const { TRACKED_STATUSES } = require('../utils/order-status');
const { addDispatchJob } = require('./dispatch.model');
const { releaseRider } = require('./rider.model');

const MAX_LISTED_ORDERS = 500;

// Adds what an order response needs: its items, the restaurant's place and the rider's latest location.
const includeOrderDetails = (orders) => orders
  .include('items')
  .include('restaurant', (restaurant) => restaurant.select('latitude', 'longitude'))
  .include('rider', (rider) => rider.include('location'));

const createOrder = (data, items) => getDB().transaction(async (tx) => {
  const order = await tx.orm.public.Order.create(data);
  const orderItems = await tx.orm.public.OrderItem.createAll(
    items.map((item) => ({ ...item, orderId: order.id })),
  );
  return { ...order, items: orderItems };
});

const findOrderByKey = (customerId, idempotencyKey) => includeOrderDetails(getDB().orm.public.Order)
  .where({ customerId, idempotencyKey })
  .first();

const findOrders = (owner) => includeOrderDetails(getDB().orm.public.Order)
  .where(owner)
  .orderBy((order) => order.createdAt.desc())
  .limit(MAX_LISTED_ORDERS)
  .all();

const findOrderById = (id, owner) => includeOrderDetails(getDB().orm.public.Order)
  .where({ id, ...owner })
  .first();

const findTrackedOrders = (riderIds) => includeOrderDetails(getDB().orm.public.Order)
  .where((order) => order.riderId.in(riderIds))
  .where((order) => order.status.in(TRACKED_STATUSES))
  .all();

// Matching the current status stops two simultaneous changes from both succeeding.
// A ready order joins the dispatch queue, and a delivered one frees its rider, in the same transaction.
const updateOrderStatus = ({ id, riderId }, currentStatus, newStatus) => getDB().transaction(async (tx) => {
  const updatedCount = await tx.orm.public.Order
    .where({ id, status: currentStatus })
    .updateAndCount({ status: newStatus });
  if (updatedCount !== 1) {
    return false;
  }

  if (newStatus === 'READY') {
    await addDispatchJob(tx, id);
  } else if (newStatus === 'DELIVERED') {
    await releaseRider(tx, riderId);
  }
  return true;
});

module.exports = {
  includeOrderDetails,
  createOrder,
  findOrderByKey,
  findOrders,
  findOrderById,
  findTrackedOrders,
  updateOrderStatus,
};
