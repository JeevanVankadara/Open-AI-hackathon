const { findPendingOffers, findOffer, acceptOffer, rejectOffer } = require('../models/offer.model');
const { findOrderById } = require('../models/order.model');
const { findRiders, findRiderById } = require('../models/rider.model');
const { recordLocation } = require('../services/location.service');
const { publishOrder } = require('../services/tracking.service');
const { formatOrder } = require('../utils/order-format');
const { formatRider } = require('../utils/rider-format');

const saveLocation = (req, res) => {
  const { latitude, longitude } = req.body;
  recordLocation(req.user.id, { latitude, longitude });
  res.status(204).end();
};

const listOffers = async (req, res) => {
  const offers = await findPendingOffers(req.user.id);
  res.json({
    offers: offers.map(({ id, orderId, expiresAt, order }) => ({
      offer_id: id,
      order_id: orderId,
      expires_at: expiresAt,
      order: formatOrder(order),
    })),
  });
};

const takeOffer = async (req, res) => {
  const { id: riderId } = req.user;
  const isAccepted = await acceptOffer(req.params.offerId, riderId);
  const offer = await findOffer(req.params.offerId, riderId);

  // A repeated accept gets the same answer as the first one.
  if (offer?.status !== 'ACCEPTED') {
    return sendOfferClosed(res, offer);
  }

  if (isAccepted) {
    await publishOrder(offer.orderId);
  }
  res.json(formatOrder(await findOrderById(offer.orderId)));
};

const declineOffer = async (req, res) => {
  const { id: riderId } = req.user;

  if (!(await rejectOffer(req.params.offerId, riderId))) {
    return sendOfferClosed(res, await findOffer(req.params.offerId, riderId));
  }

  res.status(204).end();
};

const getRider = async (req, res) => {
  res.json(formatRider(await findRiderById(req.user.id)));
};

const listRiders = async (req, res) => {
  const riders = await findRiders();
  res.json({ riders: riders.map(formatRider) });
};

function sendOfferClosed(res, offer) {
  if (!offer) {
    return res.status(404).json({ error: { code: 'OFFER_NOT_FOUND', message: 'Offer not found.' } });
  }

  res.status(409).json({
    error: { code: 'OFFER_CLOSED', message: 'This offer is no longer open. Offers close after 30 seconds.' },
  });
}

module.exports = { saveLocation, listOffers, takeOffer, declineOffer, getRider, listRiders };
