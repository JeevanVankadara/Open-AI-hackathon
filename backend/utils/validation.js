const isCoordinate = (value, limit) => Number.isFinite(value) && Math.abs(value) <= limit;

const sendInvalidInput = (res, field, message) => {
  res.status(400).json({ error: { code: 'INVALID_INPUT', field, message } });
};

module.exports = { isCoordinate, sendInvalidInput };
