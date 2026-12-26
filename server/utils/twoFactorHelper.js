const speakeasy = require('speakeasy');
const QRCode = require('qrcode');

/**
 * Generates a new TOTP secret and QR code Data URL for Google Authenticator pairing.
 */
async function generateTwoFactorSecret(label) {
  const secret = speakeasy.generateSecret({
    name: `DKANetwork (${label})`,
    issuer: 'Dr. Kalaignar Academic Network',
    length: 20,
  });

  const qrCodeUrl = await QRCode.toDataURL(secret.otpauth_url);
  return {
    base32: secret.base32,
    otpauthUrl: secret.otpauth_url,
    qrCodeUrl,
  };
}

/**
 * Verifies a 6-digit TOTP code against the user's stored base32 secret.
 */
function verifyTwoFactorToken(secretBase32, token) {
  if (!secretBase32 || !token) return false;
  return speakeasy.totp.verify({
    secret: secretBase32,
    encoding: 'base32',
    token: String(token).trim(),
    window: 1,
  });
}

module.exports = { generateTwoFactorSecret, verifyTwoFactorToken };
