const EARTH_RADIUS_KM = 6371;
const AVERAGE_SPEED_KMPH = 20;

// Straight-line distance between two { latitude, longitude } points, as the backend measures it.
const getDistanceKm = (start, end) => {
  const latitudeChange = toRadians(end.latitude - start.latitude);
  const longitudeChange = toRadians(end.longitude - start.longitude);
  const haversine = Math.sin(latitudeChange / 2) ** 2
    + Math.cos(toRadians(start.latitude)) * Math.cos(toRadians(end.latitude)) * Math.sin(longitudeChange / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.min(1, Math.sqrt(haversine)));
};

const getTravelMinutes = (distanceKm) => Math.max(1, Math.ceil((distanceKm / AVERAGE_SPEED_KMPH) * 60));

function toRadians(degrees) {
  return (degrees * Math.PI) / 180;
}

export { getDistanceKm, getTravelMinutes };
