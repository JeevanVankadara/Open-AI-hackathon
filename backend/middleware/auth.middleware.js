const jwt = require('jsonwebtoken');
const { findUserById } = require('../models/user.model');
const { getJwtSecret } = require('../utils/jwt');

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const requireAuth = async (req, res, next) => {
  const authorization = req.get('Authorization') || '';
  const match = /^Bearer\s+(\S+)$/i.exec(authorization);

  if (!match) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Provide a bearer token.' },
    });
  }

  const secret = getJwtSecret();
  let claims;
  try {
    claims = jwt.verify(match[1], secret, { algorithms: ['HS256'] });
  } catch (error) {
    return res.status(401).json({
      error: { code: 'UNAUTHORIZED', message: 'Token is invalid or expired.' },
    });
  }

  if (typeof claims?.sub !== 'string' || !UUID_PATTERN.test(claims.sub) || !Number.isFinite(claims.exp)) {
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
