const handleError = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
  } else if (error.type === 'entity.parse.failed') {
    res.status(400).json({ error: { code: 'INVALID_INPUT', message: 'Request body must be valid JSON.' } });
  } else if (error.type === 'entity.too.large') {
    res.status(413).json({ error: { code: 'PAYLOAD_TOO_LARGE', message: 'Request body is too large.' } });
  } else {
    console.error('Request failed:', error.code || error.name);
    res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'Something went wrong.' } });
  }
};

module.exports = handleError;
