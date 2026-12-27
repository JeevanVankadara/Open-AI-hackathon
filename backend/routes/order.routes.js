const express = require('express');
const { placeOrder, listOrders, getOrder, changeOrderStatus } = require('../controllers/order.controller');
const { payOrder } = require('../controllers/payment.controller');
const { trackOrder, streamOrders } = require('../controllers/tracking.controller');
const { requireAuth } = require('../middleware/auth.middleware');
const { limitOrders } = require('../middleware/rate-limit.middleware');
const requireRole = require('../middleware/role.middleware');
const { validateOrder, validateOrderId, validateStatusChange } = require('../validation/order.validation');

const router = express.Router();

router.use(requireAuth);
router.post('/', requireRole('CUSTOMER'), limitOrders, validateOrder, placeOrder);
router.get('/', listOrders);
router.get('/stream', streamOrders);
router.get('/:id', validateOrderId, getOrder);
router.get('/:id/track', validateOrderId, trackOrder);
router.post('/:id/pay', requireRole('CUSTOMER'), validateOrderId, payOrder);
router.post('/:id/status', validateOrderId, validateStatusChange, changeOrderStatus);

module.exports = router;
