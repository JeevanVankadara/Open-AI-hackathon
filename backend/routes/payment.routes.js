const express = require('express');
const { receivePayment } = require('../controllers/payment.controller');
const normalizeBody = require('../middleware/body.middleware');
const requireSignature = require('../middleware/payment.middleware');
const { validatePayment } = require('../validation/payment.validation');

const router = express.Router();

// The body is read as raw bytes for the signature check, and parsed only after it passes.
const parseBody = (req, res, next) => {
  try {
    req.body = JSON.parse(req.body);
    next();
  } catch {
    next(Object.assign(new Error('Invalid JSON'), { type: 'entity.parse.failed' }));
  }
};

router.post(
  '/webhook',
  express.raw({ type: () => true }),
  requireSignature,
  parseBody,
  normalizeBody,
  validatePayment,
  receivePayment,
);

module.exports = router;
