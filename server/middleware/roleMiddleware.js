/**
 * Restricts route access to specified institutional roles.
 */
function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ message: 'Authentication required' });
    }
    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        message: `Access restricted to: ${allowedRoles.join(', ')}`,
      });
    }
    next();
  };
}

module.exports = { requireRole };
