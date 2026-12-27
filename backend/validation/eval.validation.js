const { isCoordinate, sendInvalidInput } = require('../utils/validation');

const MAX_ACTORS = 500;
const MAX_CAPACITY = 10;
const DEFAULT_CAPACITY = 2;
const ACTOR_TYPES = ['riders', 'restaurants', 'customers'];

const validateActors = (req, res, next) => {
  const { near, riderCapacity = DEFAULT_CAPACITY } = req.body ?? {};
  const invalidType = ACTOR_TYPES.find((type) => !isCount(req.body?.[type] ?? 0, 0, MAX_ACTORS));

  if (invalidType) {
    return sendInvalidInput(res, invalidType, `Enter a whole number from 0 to ${MAX_ACTORS}.`);
  }

  if (!isCoordinate(near?.latitude, 90) || !isCoordinate(near?.longitude, 180)) {
    return sendInvalidInput(res, 'near', 'Send near with a valid lat and lng.');
  }

  if (!isCount(riderCapacity, 1, MAX_CAPACITY)) {
    return sendInvalidInput(res, 'rider_capacity', `Enter a whole number from 1 to ${MAX_CAPACITY}.`);
  }

  req.body.riderCapacity = riderCapacity;
  next();
};

function isCount(value, min, max) {
  return Number.isInteger(value) && value >= min && value <= max;
}

module.exports = { validateActors };
