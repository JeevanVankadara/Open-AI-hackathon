const jwt = require('jsonwebtoken');
const { findUserById } = require('../models/user.model');
const { isUuid } = require('../utils/uuid');

const requireAuth = async (req, res, next) => {
  const authorization = req.get('Authorization') || '';
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Provide a bearer token.' },
    });
  }

  const secret = process.env.JWT_SECRET;
  if (!secret) {
    return res.status(500).json({
      error: { code: 'INTERNAL_SERVER_ERROR', message: 'Server configuration error.' },
    });
  }

  let claims;
  try {
    claims = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
  } catch (error) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Token is invalid or expired.' },
    });
  }

  if (!isUuid(claims?.sub) || !Number.isFinite(claims.exp)) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Token is invalid or expired.' },
    });
  }

  const user = await findUserById(claims.sub);
  if (!user || user.role !== claims.role) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Sign in again to continue.' },
    });
  }

  req.user = user;
  next();
};

module.exports = requireAuth;
