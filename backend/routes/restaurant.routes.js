const express = require('express');
const {
  addRestaurant, listRestaurants, getOwnRestaurant, getRestaurant,
} = require('../controllers/restaurant.controller');
const { addMenuItem, listMenuItems, editMenuItem } = require('../controllers/menu.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateRestaurant, validateRestaurantId } = require('../validation/restaurant.validation');
const { validateMenuItem, validateMenuItemId, validateMenuChanges } = require('../validation/menu.validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('RESTAURANT'), validateRestaurant, addRestaurant);
router.get('/', listRestaurants);
router.get('/mine', requireAuth, requireRole('RESTAURANT'), getOwnRestaurant);
router.get('/:id', validateRestaurantId, getRestaurant);
router.post('/:id/menu', requireAuth, requireRole('RESTAURANT'), validateRestaurantId, validateMenuItem, addMenuItem);
router.get('/:id/menu', validateRestaurantId, listMenuItems);
router.patch(
  '/:id/menu/:itemId',
  requireAuth,
  requireRole('RESTAURANT'),
  validateRestaurantId,
  validateMenuItemId,
  validateMenuChanges,
  editMenuItem,
);

module.exports = router;
