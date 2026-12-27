const express = require('express');
const {
  saveLocation, listOffers, takeOffer, declineOffer, getRider, listRiders,
} = require('../controllers/rider.controller');
const { requireAuth, requireToken } = require('../middleware/auth.middleware');
const requireSameRider = require('../middleware/rider.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateRiderId, validateOfferId, validateLocation } = require('../validation/rider.validation');

const router = express.Router();
const requireRider = [requireRole('RIDER'), validateRiderId, requireSameRider];

router.get('/', requireAuth, requireRole('ADMIN'), listRiders);
router.get('/:id', requireAuth, requireRider, getRider);
router.post('/:id/location', requireToken, requireRider, validateLocation, saveLocation);
router.get('/:id/offers', requireAuth, requireRider, listOffers);
router.post('/:id/offers/:offerId/accept', requireAuth, requireRider, validateOfferId, takeOffer);
router.post('/:id/offers/:offerId/reject', requireAuth, requireRider, validateOfferId, declineOffer);

module.exports = router;
