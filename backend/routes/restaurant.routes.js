const express = require('express');
const { addRestaurant, listRestaurants, getRestaurant } = require('../controllers/restaurant.controller');
const { addMenuItem, listMenuItems } = require('../controllers/menu.controller');
const requireAuth = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateRestaurant, validateRestaurantId } = require('../validation/restaurant.validation');
const { validateMenuItem } = require('../validation/menu.validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('RESTAURANT'), validateRestaurant, addRestaurant);
router.get('/', listRestaurants);
router.get('/:id', validateRestaurantId, getRestaurant);
router.post('/:id/menu', requireAuth, requireRole('RESTAURANT'), validateRestaurantId, validateMenuItem, addMenuItem);
router.get('/:id/menu', validateRestaurantId, listMenuItems);

module.exports = router;
