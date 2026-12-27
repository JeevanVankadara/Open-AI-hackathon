const { createEvalActors } = require('../services/eval.service');

const addActors = async (req, res) => {
  const { riders = 0, restaurants = 0, customers = 0, near, riderCapacity } = req.body;
  res.status(201).json(await createEvalActors({ riders, restaurants, customers, near, riderCapacity }));
};

module.exports = { addActors };
