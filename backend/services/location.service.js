const { saveRiderLocations } = require('../models/rider.model');
const { publishRiderOrders } = require('./tracking.service');
const { startLoop } = require('../utils/loop');

const SAVE_MS = 500;

const waitingLocations = new Map();

// Keeps only the newest location of each rider until the next save.
const recordLocation = (riderId, { latitude, longitude }) => {
  waitingLocations.set(riderId, { riderId, latitude, longitude });
};

const startSavingLocations = () => startLoop('Location save', saveWaitingLocations, SAVE_MS);

async function saveWaitingLocations() {
  if (!waitingLocations.size) {
    return;
  }

  const locations = [...waitingLocations.values()];
  waitingLocations.clear();
  await saveRiderLocations(locations);
  await publishRiderOrders(locations.map(({ riderId }) => riderId));
}

module.exports = { recordLocation, startSavingLocations };
