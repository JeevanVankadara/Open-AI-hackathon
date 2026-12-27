const express = require('express');
const { addActors } = require('../controllers/eval.controller');
const { validateActors } = require('../validation/eval.validation');

const router = express.Router();

router.post('/actors', validateActors, addActors);

module.exports = router;
