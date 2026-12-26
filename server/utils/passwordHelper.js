const crypto = require('crypto');
const bcrypt = require('bcrypt');

const getPepper = () => process.env.PASSWORD_PEPPER || 'dkac_dev_pepper_change_in_prod';

/**
 * Hashes a plaintext password using a unique per-user salt and server-side pepper.
 */
async function hashPassword(plainPassword) {
  const salt = crypto.randomBytes(16).toString('hex');
  const combined = `${plainPassword}:${salt}:${getPepper()}`;
  const hash = await bcrypt.hash(combined, 12);
  return { hash, salt };
}

/**
 * Verifies a plaintext password against a stored hash and per-user salt.
 */
async function verifyPassword(plainPassword, storedHash, storedSalt) {
  const combined = `${plainPassword}:${storedSalt}:${getPepper()}`;
  return bcrypt.compare(combined, storedHash);
}

module.exports = { hashPassword, verifyPassword };
