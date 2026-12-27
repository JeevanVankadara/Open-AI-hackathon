const express = require('express');
const { signup, login } = require('../controllers/auth.controller');
const { limitLogins } = require('../middleware/rate-limit.middleware');

const router = express.Router();

router.post('/signup', limitLogins, signup);
router.post('/login', limitLogins, login);

module.exports = router;
