const jwt = require('jsonwebtoken');

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;
  if (!secret || Buffer.byteLength(secret) < 32) {
    throw new Error('Set JWT_SECRET in the backend .env file with at least 32 characters.');
  }
  return secret;
};

const createToken = ({ id, role }) => jwt.sign({ role }, getJwtSecret(), {
  algorithm: 'HS256',
  subject: id,
  expiresIn: '1h',
});

module.exports = { createToken, getJwtSecret };
