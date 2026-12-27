const SHORT_NAMES = { lat: 'latitude', lng: 'longitude' };

// Accepts order_id as well as orderId, and lat and lng as well as latitude and longitude.
const normalizeBody = (req, res, next) => {
  if (req.body) {
    req.body = renameKeys(req.body);
  }
  next();
};

function renameKeys(value) {
  if (Array.isArray(value)) {
    return value.map(renameKeys);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(Object.entries(value).map(([key, item]) => [toFieldName(key), renameKeys(item)]));
}

function toFieldName(key) {
  return SHORT_NAMES[key] ?? key.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

module.exports = normalizeBody;
