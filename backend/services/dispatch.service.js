const { dispatchNextOrder, expireOffers } = require('../models/dispatch.model');
const { startLoop } = require('../utils/loop');

const WAIT_MS = 500;
const WORKER_COUNT = 4;

// Works through the queue in the background, so no HTTP request waits for a rider to be found.
const startDispatch = () => {
  startLoop('Offer expiry', expireOffers, WAIT_MS);
  for (let worker = 0; worker < WORKER_COUNT; worker += 1) {
    startLoop('Dispatch', dispatchNextOrder, WAIT_MS);
  }
};

module.exports = { startDispatch };
