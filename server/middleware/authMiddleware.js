const jwt = require('jsonwebtoken');
const User = require('../models/user');

const getJwtSecret = () => process.env.JWT_SECRET || 'dkac_dev_jwt_secret_change_in_prod';

function signToken(payload, expiresIn = '7d') {
  return jwt.sign(payload, getJwtSecret(), { expiresIn });
}

/**
 * Verifies JWT Bearer token and attaches sanitized user document to req.user.
 */
async function protect(req, res, next) {
  const authHeader = req.headers.authorization || '';
  const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;

  if (!token) {
    return res.status(401).json({ message: 'Authentication required' });
  }

  try {
    const decoded = jwt.verify(token, getJwtSecret());
    const user = await User.findById(decoded.userId).select('-passwordHash -passwordSalt -twoFactorSecret');
    if (!user) {
      return res.status(401).json({ message: 'Account not found' });
    }
    req.user = user;
    req.auth = decoded;
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Invalid or expired session token' });
  }
}

/**
 * Blocks accounts that have not been approved by an administrator yet.
 */
function requireVerified(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ message: 'Authentication required' });
  }
  if (req.user.role !== 'admin' && req.user.verificationStatus !== 'approved') {
    return res.status(403).json({
      message: `Account is currently ${req.user.verificationStatus}. Admin verification is required.`,
      verificationStatus: req.user.verificationStatus,
    });
  }
  next();
}

module.exports = { signToken, protect, requireVerified, getJwtSecret };
