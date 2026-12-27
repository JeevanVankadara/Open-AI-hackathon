const { isUuid } = require('../utils/uuid');
const { isCoordinate, sendInvalidInput } = require('../utils/validation');

const validateRiderId = (req, res, next) => {
  if (!isUuid(req.params.id)) {
    return sendInvalidInput(res, 'id', 'Provide a valid rider ID.');
  }

  next();
};

const validateOfferId = (req, res, next) => {
  if (!isUuid(req.params.offerId)) {
    return sendInvalidInput(res, 'offerId', 'Provide a valid offer ID.');
  }

  next();
};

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

module.exports = { validateRiderId, validateOfferId, validateLocation };
