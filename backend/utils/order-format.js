const { getDistanceKm } = require('./distance');
const { TRACKED_STATUSES } = require('./order-status');

const AVERAGE_SPEED_KMPH = 20;

// The total and prices are in paise.
const formatOrder = (order) => {
  const {
    id, customerId, restaurantId, riderId, status, latitude, longitude, totalPaise, paidAt, createdAt, items,
  } = order;
  const riderLocation = getRiderLocation(order);

  return {
    id,
    customerId,
    restaurantId,
    riderId,
    status,
    isPaid: Boolean(paidAt),
    total: totalPaise,
    latitude,
    longitude,
    riderLocation,
    etaMinutes: riderLocation && getEtaMinutes(order, riderLocation),
    createdAt,
    items: items.map(({ menuItemId, name, pricePaise, quantity }) => ({ menuItemId, name, pricePaise, quantity })),
  };
};

function getRiderLocation({ status, rider }) {
  if (!rider?.location || !TRACKED_STATUSES.includes(status)) {
    return null;
  }

  const { latitude, longitude } = rider.location;
  return { latitude, longitude };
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
