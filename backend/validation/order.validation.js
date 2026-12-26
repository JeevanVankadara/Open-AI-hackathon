const { STATUS_CHANGES } = require('../utils/order-status');
const { isUuid } = require('../utils/uuid');
const { isCoordinate, sendInvalidInput } = require('../utils/validation');

const MAX_KEY_LENGTH = 100;
const MAX_ITEMS = 50;
const MAX_QUANTITY = 20;

const validateOrder = (req, res, next) => {
  const { restaurantId, latitude, longitude, items } = req.body ?? {};
  const key = req.get('Idempotency-Key');

  if (!key || key.length > MAX_KEY_LENGTH) {
    return sendInvalidInput(res, 'Idempotency-Key', `Send a header with up to ${MAX_KEY_LENGTH} characters.`);
  }

  if (!isUuid(restaurantId)) {
    return sendInvalidInput(res, 'restaurantId', 'Provide a valid restaurant ID.');
  }

  if (!isCoordinate(latitude, 90)) {
    return sendInvalidInput(res, 'latitude', 'Enter a latitude between -90 and 90.');
  }

  if (!isCoordinate(longitude, 180)) {
    return sendInvalidInput(res, 'longitude', 'Enter a longitude between -180 and 180.');
  }

  if (!Array.isArray(items) || !items.length || items.length > MAX_ITEMS || !items.every(isOrderItem)) {
    return sendInvalidInput(res, 'items', `Add 1 to ${MAX_ITEMS} items, each with a quantity from 1 to ${MAX_QUANTITY}.`);
  }

  if (new Set(items.map(({ menuItemId }) => menuItemId.toLowerCase())).size !== items.length) {
    return sendInvalidInput(res, 'items', 'List each menu item once and use its quantity.');
  }

  next();
};

const validateOrderId = (req, res, next) => {
  if (!isUuid(req.params.id)) {
    return sendInvalidInput(res, 'id', 'Provide a valid order ID.');
  }

  next();
};

const validateStatusChange = (req, res, next) => {
  const allowedStatuses = Object.keys(STATUS_CHANGES);

  if (!allowedStatuses.includes(req.body?.status)) {
    return sendInvalidInput(res, 'status', `Choose a status from ${allowedStatuses.join(', ')}.`);
  }

  next();
};

function isOrderItem(item) {
  return isUuid(item?.menuItemId)
    && Number.isInteger(item.quantity) && item.quantity >= 1 && item.quantity <= MAX_QUANTITY;
}

module.exports = { validateOrder, validateOrderId, validateStatusChange };
