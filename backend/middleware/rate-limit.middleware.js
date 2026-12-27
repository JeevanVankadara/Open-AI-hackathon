const { rateLimit } = require('express-rate-limit');

const MINUTE_MS = 60_000;
const LOGINS_PER_MINUTE = 30;
const ORDERS_PER_MINUTE = 300;

const createLimit = (options) => rateLimit({
  windowMs: MINUTE_MS,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => {
    res.status(429).json({ error: { code: 'TOO_MANY_REQUESTS', message: 'Too many requests. Wait a minute and try again.' } });
  },
  ...options,
});

// Counts by IP address, because these visitors have not logged in yet.
const limitLogins = createLimit({ limit: LOGINS_PER_MINUTE });

// Use after requireAuth, which sets req.user.
const limitOrders = createLimit({ limit: ORDERS_PER_MINUTE, keyGenerator: (req) => req.user.id });

module.exports = { limitLogins, limitOrders };
