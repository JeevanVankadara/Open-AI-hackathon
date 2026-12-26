const jwt = require('jsonwebtoken');

const createToken = ({ id, role }) => jwt.sign({ role }, process.env.JWT_SECRET, {
  algorithm: 'HS256',
  subject: id,
  expiresIn: '1h',
});

module.exports = { createToken };
