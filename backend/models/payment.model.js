const { getDB } = require('../config/db');

// Saves the event and marks the order as paid together. Returns false when the event was already saved.
const savePayment = ({ id, orderId, amountPaise }) => getDB().transaction(async (tx) => {
  const { affectedRows } = await tx.execute(tx.raw.sql`
    INSERT INTO payment_events (id, order_id, amount_paise, created_at)
    VALUES (${id}, ${orderId}::uuid, ${amountPaise}::float8, now())
    ON CONFLICT (id) DO NOTHING
  `.affectedCount().build());
  if (!affectedRows) {
    return false;
  }

  await tx.orm.public.Order
    .where({ id: orderId })
    .where((order) => order.paidAt.isNull())
    .updateAndCount({ paidAt: new Date() });
  return true;
});

module.exports = { savePayment };
