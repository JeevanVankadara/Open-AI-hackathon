const bcrypt = require('bcrypt');
const { createUser, findUserByEmail } = require('../models/user.model');
const { createToken } = require('../utils/jwt');

const BCRYPT_ROUNDS = 12;
const SIGNUP_ROLES = ['CUSTOMER', 'RESTAURANT', 'RIDER'];

const signup = async (req, res, next) => {
  const { name, email, password, role = 'CUSTOMER' } = req.body ?? {};
  const cleanEmail = normalizeEmail(email);

  if (typeof name !== 'string' || !/\S/.test(name) || name.length > 100) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'name', message: 'Enter a name with up to 100 characters.' },
    });
  }

  if (!cleanEmail) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'email', message: 'Enter a valid email address.' },
    });
  }

  if (!validPassword(password) || password.length < 8) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'password', message: 'Use a password between 8 and 20 characters.' },
    });
  }

  if (!SIGNUP_ROLES.includes(role)) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'role', message: `Choose a role from ${SIGNUP_ROLES.join(', ')}.` },
    });
  }

  try {
    const passwordHash = await bcrypt.hash(password, BCRYPT_ROUNDS);
    const user = await createUser({ name, email: cleanEmail, passwordHash, role });
    res.status(201).json(authResponse(user));
  } catch (error) {
    if (error.sqlState === '23505') {
      res.status(409).json({ error: { code: 'EMAIL_IN_USE', field: 'email', message: 'Email is already registered.' } });
    } else {
      next(error);
    }
  }
};

const login = async (req, res) => {
  const { email, password } = req.body ?? {};
  const cleanEmail = normalizeEmail(email);

  if (!cleanEmail) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'email', message: 'Enter a valid email address.' },
    });
  }

  if (!validPassword(password)) {
    return res.status(400).json({
      error: { code: 'INVALID_INPUT', field: 'password', message: 'Enter a password with up to 20 characters.' },
    });
  }

  const user = await findUserByEmail(cleanEmail);
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
    return res.status(401).json({ error: { code: 'INVALID_CREDENTIALS', message: 'Invalid email or password.' } });
  }

  res.json(authResponse(user));
};

function normalizeEmail(email) {
  const normalized = typeof email === 'string' ? email.trim().toLowerCase() : '';
  return normalized.length <= 254 && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalized) ? normalized : '';
}

function validPassword(password) {
  return typeof password === 'string' && password.length > 0 && password.length <= 20;
}

function authResponse({ id, name, email, role }) {
  return { user: { id, name, email, role }, token: createToken({ id, role }) };
}

module.exports = { signup, login };
