const { isValidSignature } = require('../utils/signature');

// Checks the exact bytes that were sent, so it must run before the body is parsed.
const requireSignature = (req, res, next) => {
  if (!Buffer.isBuffer(req.body) || !isValidSignature(req.get('X-Signature'), req.body, process.env.PAYMENT_WEBHOOK_SECRET)) {
    return res.status(401).json({
      error: { code: 'INVALID_SIGNATURE', message: 'The webhook signature is wrong or too old.' },
    });
  }

  next();
};

module.exports = requireSignature;
