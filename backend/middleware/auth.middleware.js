const jwt = require('jsonwebtoken');
const { findUserById } = require('../models/user.model');
const { isUuid } = require('../utils/uuid');

const BEARER_PATTERN = /^Bearer\s+(\S+)$/i;

// Trusts the signed token without a database query. Use it for requests that arrive every few seconds.
const requireToken = (req, res, next) => {
  const match = BEARER_PATTERN.exec(req.get('Authorization') || '');
  if (!match) {
    return sendUnauthorized(res, 'Provide a bearer token.');
  }

  const claims = readClaims(match[1]);
  if (!isUuid(claims?.sub) || !Number.isFinite(claims.exp)) {
    return sendUnauthorized(res, 'Token is invalid or expired.');
  }

  req.user = { id: claims.sub, role: claims.role };
  next();
};

// Also checks that the account still exists with the same role.
const checkAccount = async (req, res, next) => {
  const user = await findUserById(req.user.id);
  if (!user || user.role !== req.user.role) {
    return sendUnauthorized(res, 'Sign in again to continue.');
  }

  req.user = user;
  next();
};

const requireAuth = [requireToken, checkAccount];

function readClaims(token) {
  try {
    return jwt.verify(token, process.env.JWT_SECRET, { algorithms: ['HS256'] });
  } catch {
    return null;
  }
}

function sendUnauthorized(res, message) {
  res.status(401).json({ error: { code: 'UNAUTHORIZED', message } });
}

module.exports = { requireAuth, requireToken };
