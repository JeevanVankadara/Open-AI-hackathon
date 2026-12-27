const { createSignature } = require('../utils/signature');

// Acts as the payment provider: it signs a success event and sends it to our own webhook.
const sendMockPayment = async ({ id, totalPaise }) => {
  const { PAYMENT_WEBHOOK_URL, PAYMENT_WEBHOOK_SECRET, PORT } = process.env;
  const body = JSON.stringify({
    id: `mock_${id}`,
    type: 'payment.succeeded',
    data: { order_id: id, amount: totalPaise },
  });

  const response = await fetch(PAYMENT_WEBHOOK_URL || `http://127.0.0.1:${PORT}/api/payments/webhook`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Signature': createSignature(body, PAYMENT_WEBHOOK_SECRET) },
    body,
  });
  if (!response.ok) {
    throw new Error(`The payment webhook answered ${response.status}.`);
  }
};

module.exports = { sendMockPayment };
