const express = require('express');
const {
  placeOrder, listOrders, getOrder, listAvailableOrders, claimOrder, changeOrderStatus,
} = require('../controllers/order.controller');
const requireAuth = require('../middleware/auth.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateOrder, validateOrderId, validateStatusChange } = require('../validation/order.validation');

const router = express.Router();

router.post('/', requireAuth, requireRole('CUSTOMER'), validateOrder, placeOrder);
router.get('/', requireAuth, requireRole('CUSTOMER', 'RESTAURANT', 'RIDER'), listOrders);
router.get('/available', requireAuth, requireRole('RIDER'), listAvailableOrders);
router.get('/:id', requireAuth, requireRole('CUSTOMER', 'RESTAURANT', 'RIDER'), validateOrderId, getOrder);
router.post('/:id/claim', requireAuth, requireRole('RIDER'), validateOrderId, claimOrder);
router.patch(
  '/:id/status',
  requireAuth,
  requireRole('CUSTOMER', 'RESTAURANT', 'RIDER'),
  validateOrderId,
  validateStatusChange,
  changeOrderStatus,
);

module.exports = router;
