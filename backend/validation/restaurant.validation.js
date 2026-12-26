const { isUuid } = require('../utils/uuid');
const { isCoordinate, sendInvalidInput } = require('../utils/validation');

const MAX_NAME_LENGTH = 100;

const validateRestaurant = (req, res, next) => {
  const { name, latitude, longitude } = req.body ?? {};

  if (typeof name !== 'string' || !name.trim() || name.length > MAX_NAME_LENGTH) {
    return sendInvalidInput(res, 'name', `Enter a name with up to ${MAX_NAME_LENGTH} characters.`);
  }

  if (!isCoordinate(latitude, 90)) {
    return sendInvalidInput(res, 'latitude', 'Enter a latitude between -90 and 90.');
  }

  if (!isCoordinate(longitude, 180)) {
    return sendInvalidInput(res, 'longitude', 'Enter a longitude between -180 and 180.');
  }

  next();
};

const validateRestaurantId = (req, res, next) => {
  if (!isUuid(req.params.id)) {
    return sendInvalidInput(res, 'id', 'Provide a valid restaurant ID.');
  }

  next();
};

module.exports = { validateRestaurant, validateRestaurantId };
