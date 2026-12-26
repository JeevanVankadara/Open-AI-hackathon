const { sendInvalidInput } = require('../utils/validation');

const MAX_NAME_LENGTH = 100;
const MAX_PRICE_PAISE = 1_000_000;

const validateMenuItem = (req, res, next) => {
  const { name, pricePaise } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.length > MAX_NAME_LENGTH) {
    return sendInvalidInput(res, 'name', `Enter a name with up to ${MAX_NAME_LENGTH} characters.`);
  }

  if (!Number.isInteger(pricePaise) || pricePaise < 1 || pricePaise > MAX_PRICE_PAISE) {
    return sendInvalidInput(res, 'pricePaise', `Enter a whole number between 1 and ${MAX_PRICE_PAISE}.`);
  }

  next();
};

module.exports = { validateMenuItem };
