// Use after requireAuth, which sets req.user.
const requireRole = (...allowedRoles) => (req, res, next) => {
  if (!allowedRoles.includes(req.user.role)) {
    return res.status(403).json({
      error: { code: 'FORBIDDEN', message: 'Your account role cannot perform this action.' },
    });
  }

  next();
};

module.exports = requireRole;
