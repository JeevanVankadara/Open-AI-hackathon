const { findOrderById } = require('../models/order.model');
const { savePayment } = require('../models/payment.model');
const { sendMockPayment } = require('../services/payment.service');
const { publishOrder } = require('../services/tracking.service');
const { formatOrder } = require('../utils/order-format');

const receivePayment = async (req, res) => {
  const { id, type, data } = req.body;

  // Providers send other events too. A success answer stops them from sending those again.
  if (type !== 'payment.succeeded') {
    return res.json({ received: true });
  }

  const order = await findOrderById(data.orderId);
  if (!order) {
    return sendOrderNotFound(res);
  }

  if (data.amount !== order.totalPaise) {
    return res.status(409).json({
      error: { code: 'AMOUNT_MISMATCH', field: 'amount', message: 'The amount does not match the order total.' },
    });
  }

  const isNew = await savePayment({ id, orderId: order.id, amountPaise: data.amount });
  if (isNew) {
    await publishOrder(order.id);
  }
  res.json({ received: true, duplicate: !isNew });
};

const payOrder = async (req, res) => {
  const order = await findOrderById(req.params.id, { customerId: req.user.id });
  if (!order) {
    return sendOrderNotFound(res);
  }

  if (order.status !== 'PLACED' || order.paidAt) {
    return res.status(409).json({
      error: { code: 'PAYMENT_NOT_NEEDED', message: 'This order is already paid or closed.' },
    });
  }

  await sendMockPayment(order);
  res.json(formatOrder(await findOrderById(order.id)));
};

function sendOrderNotFound(res) {
  res.status(404).json({ error: { code: 'ORDER_NOT_FOUND', message: 'Order not found.' } });
}

module.exports = { receivePayment, payOrder };
