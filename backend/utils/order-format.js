const { getDistanceKm } = require('./distance');
const { TRACKED_STATUSES } = require('./order-status');

const AVERAGE_SPEED_KMPH = 20;

const formatOrder = (order) => {
  const { id, restaurantId, riderId, status, latitude, longitude, totalPaise, createdAt, items } = order;
  const riderLocation = getRiderLocation(order);

  return {
    id,
    restaurantId,
    riderId,
    status,
    latitude,
    longitude,
    riderLocation,
    etaMinutes: riderLocation && getEtaMinutes(order, riderLocation),
    totalPaise,
    createdAt,
    items: items.map(({ menuItemId, name, pricePaise, quantity }) => ({ menuItemId, name, pricePaise, quantity })),
  };
};

function getRiderLocation({ status, riderLatitude, riderLongitude }) {
  const isTracked = TRACKED_STATUSES.includes(status) && Number.isFinite(riderLatitude);
  return isTracked ? { latitude: riderLatitude, longitude: riderLongitude } : null;
}

// Before pickup, the rider still has to travel through the restaurant.
function getEtaMinutes({ status, restaurant, latitude, longitude }, riderLocation) {
  const customer = { latitude, longitude };
  const distanceKm = status === 'PICKED_UP'
    ? getDistanceKm(riderLocation, customer)
    : getDistanceKm(riderLocation, restaurant) + getDistanceKm(restaurant, customer);
  return Math.ceil((distanceKm / AVERAGE_SPEED_KMPH) * 60);
}

module.exports = { formatOrder };
