const { OFFLINE_SECONDS } = require('../models/rider.model');

const formatRider = ({ userId, capacity, openOrders, location }) => ({
  id: userId,
  capacity,
  openOrders,
  isOnline: Boolean(location) && Date.now() - location.lastSeenAt.getTime() < OFFLINE_SECONDS * 1000,
  lastSeenAt: location?.lastSeenAt ?? null,
  location: location && { latitude: location.latitude, longitude: location.longitude },
});

module.exports = { formatRider };
