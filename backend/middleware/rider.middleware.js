// Use after the rider ID is validated. It stops riders from acting for each other.
const requireSameRider = (req, res, next) => {
  if (req.params.id.toLowerCase() !== req.user.id) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'You can only use your own rider account.' },
    });
  }

  next();
};

module.exports = requireSameRider;
