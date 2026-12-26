const express = require('express');
const { placeOrder, listOrders, getOrder } = require('../controllers/order.controller');
const requireAuth = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateOrder, validateOrderId } = require('../validation/order.validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('CUSTOMER'), validateOrder, placeOrder);
router.get('/', requireAuth, requireRole('CUSTOMER', 'RESTAURANT'), listOrders);
router.get('/:id', requireAuth, requireRole('CUSTOMER', 'RESTAURANT'), validateOrderId, getOrder);

module.exports = router;
