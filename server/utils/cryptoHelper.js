const crypto = require('crypto');

const getEncryptionKey = () => {
  const raw = process.env.MESSAGE_ENCRYPTION_KEY || 'dkac_dev_aes256_key_change_in_production';
  return crypto.createHash('sha256').update(raw).digest();
};

/**
 * Encrypts plaintext message content using AES-256-GCM before database persistence.
 */
function encryptText(plaintext) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', getEncryptionKey(), iv);
  let ciphertext = cipher.update(String(plaintext), 'utf8', 'hex');
  ciphertext += cipher.final('hex');
  const authTag = cipher.getAuthTag().toString('hex');
  return {
    ciphertext,
    iv: iv.toString('hex'),
    authTag,
  };
}

/**
 * Decrypts AES-256-GCM ciphertext back into plaintext for authorized chat participants.
 */
function decryptText(ciphertext, ivHex, authTagHex) {
  if (!ciphertext || !ivHex || !authTagHex) return '';
  try {
    const decipher = crypto.createDecipheriv(
      'aes-256-gcm',
      getEncryptionKey(),
      Buffer.from(ivHex, 'hex')
    );
    decipher.setAuthTag(Buffer.from(authTagHex, 'hex'));
    let plaintext = decipher.update(ciphertext, 'hex', 'utf8');
    plaintext += decipher.final('utf8');
    return plaintext;
  } catch {
    return '[Encrypted message could not be decrypted]';
  }
}

module.exports = { encryptText, decryptText };
