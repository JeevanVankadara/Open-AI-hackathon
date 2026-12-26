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

module.exports = { createOrder, findOrderByKey };
