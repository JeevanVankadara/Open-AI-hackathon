const express = require('express');
const { placeOrder } = require('../controllers/order.controller');
const requireAuth = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateOrder } = require('../validation/order.validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('CUSTOMER'), validateOrder, placeOrder);

module.exports = router;
