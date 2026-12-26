const { getDB } = require('../config/db');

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
  .first();

const findOrders = (owner) => getDB().orm.public.Order
  .where(owner)
  .include('items')
  .orderBy((order) => order.createdAt.desc())
  .all();

const findOrderById = (id, owner) => getDB().orm.public.Order
  .where({ id, ...owner })
  .include('items')
  .first();

module.exports = { createOrder, findOrderByKey, findOrders, findOrderById };
