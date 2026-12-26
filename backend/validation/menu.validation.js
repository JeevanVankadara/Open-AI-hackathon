const { isUuid } = require('../utils/uuid');
const { sendInvalidInput } = require('../utils/validation');

const MAX_NAME_LENGTH = 100;
const MAX_PRICE_PAISE = 1_000_000;

const validateMenuItem = (req, res, next) => {
  const { name, pricePaise } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.length > MAX_NAME_LENGTH) {
    return sendInvalidInput(res, 'name', `Enter a name with up to ${MAX_NAME_LENGTH} characters.`);
  }

  if (!isPrice(pricePaise)) {
    return sendInvalidPrice(res);
  }

  next();
};

const validateMenuItemId = (req, res, next) => {
  if (!isUuid(req.params.itemId)) {
    return sendInvalidInput(res, 'itemId', 'Provide a valid menu item ID.');
  }

  next();
};

const validateMenuChanges = (req, res, next) => {
  const { pricePaise, isAvailable } = req.body ?? {};

  if (pricePaise === undefined && isAvailable === undefined) {
    return sendInvalidInput(res, 'pricePaise', 'Send a new pricePaise, isAvailable or both.');
  }

  if (pricePaise !== undefined && !isPrice(pricePaise)) {
    return sendInvalidPrice(res);
  }

  if (isAvailable !== undefined && typeof isAvailable !== 'boolean') {
    return sendInvalidInput(res, 'isAvailable', 'Use true or false.');
  }

  next();
};

function isPrice(value) {
  return Number.isInteger(value) && value >= 1 && value <= MAX_PRICE_PAISE;
}

function sendInvalidPrice(res) {
  sendInvalidInput(res, 'pricePaise', `Enter a whole number between 1 and ${MAX_PRICE_PAISE}.`);
}

module.exports = { validateMenuItem, validateMenuItemId, validateMenuChanges };
