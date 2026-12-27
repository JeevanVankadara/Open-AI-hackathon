const { isUuid } = require('../utils/uuid');
const { sendInvalidInput } = require('../utils/validation');

const MAX_ID_LENGTH = 200;

const validatePayment = (req, res, next) => {
  const { id, type, data } = req.body ?? {};

  if (typeof id !== 'string' || !id || id.length > MAX_ID_LENGTH) {
    return sendInvalidInput(res, 'id', `Send an event ID with up to ${MAX_ID_LENGTH} characters.`);
  }

  if (typeof type !== 'string') {
    return sendInvalidInput(res, 'type', 'Send an event type.');
  }

  if (type === 'payment.succeeded' && !isUuid(data?.orderId)) {
    return sendInvalidInput(res, 'order_id', 'Provide a valid order ID.');
  }

  if (type === 'payment.succeeded' && !Number.isFinite(data.amount)) {
    return sendInvalidInput(res, 'amount', 'Send the amount as a number in paise.');
  }

  next();
};

module.exports = { validatePayment };
