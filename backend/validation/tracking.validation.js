const { isCoordinate, sendInvalidInput } = require('../utils/validation');

const validateLocation = (req, res, next) => {
  const { latitude, longitude } = req.body ?? {};

  if (!isCoordinate(latitude, 90)) {
    return sendInvalidInput(res, 'latitude', 'Enter a latitude between -90 and 90.');
  }

  if (!isCoordinate(longitude, 180)) {
    return sendInvalidInput(res, 'longitude', 'Enter a longitude between -180 and 180.');
  }

  next();
};

module.exports = { validateLocation };
