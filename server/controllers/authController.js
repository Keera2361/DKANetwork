const User = require('../models/user');
const { hashPassword, verifyPassword } = require('../utils/passwordHelper');
const { generateTwoFactorSecret, verifyTwoFactorToken } = require('../utils/twoFactorHelper');
const { signToken } = require('../middleware/authMiddleware');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.signup = async (req, res) => {
  try {
    const {
      fullName,
      nickname,
      email,
      password,
      collegeName,
      department,
      registerNumber,
      batch,
      phoneNumber,
      role,
    } = req.body;

    if (!fullName || !nickname || !email || !password || !department || !registerNumber || !phoneNumber) {
      return res.status(400).json({ message: 'All institutional registration fields are required.' });
    }

    const cleanRegisterNumber = String(registerNumber).trim();
    const cleanPhoneNumber = String(phoneNumber).trim();
    if (!/^\d{17}$/.test(cleanRegisterNumber)) {
      return res.status(400).json({ message: 'Register number must contain exactly 17 digits.' });
    }
    if (!/^\+91\d{10}$/.test(cleanPhoneNumber)) {
      return res.status(400).json({ message: 'Phone number must be +91 followed by exactly 10 digits.' });
    }

    if (!req.file) {
      return res.status(400).json({ message: 'A photograph of your physical Student/Faculty ID Card is mandatory.' });
    }

    const cleanNickname = nickname.replace(/^@/, '').toLowerCase().trim();
    const existing = await User.findOne({
      $or: [{ email: email.toLowerCase().trim() }, { nickname: cleanNickname }],
    });
    if (existing) {
      return res.status(400).json({ message: 'An account with this email or @nickname already exists.' });
    }

    const idCardUrl = await uploadBufferToStorage(req.file, 'dkanetwork/id-cards');
    const { hash, salt } = await hashPassword(password);

    // Only allow student or faculty self-registration; admin is provisioned separately
    const safeRole = role === 'faculty' ? 'faculty' : 'student';

    const user = await User.create({
      fullName: fullName.trim(),
      nickname: cleanNickname,
      email: email.toLowerCase().trim(),
      passwordHash: hash,
      passwordSalt: salt,
      role: safeRole,
      collegeName: (collegeName || 'Dr. Kalaignar Government Arts College, Kulithalai').trim(),
      department: department.trim(),
      registerNumber: cleanRegisterNumber,
      batch: (batch || '2026').trim(),
      phoneNumber: cleanPhoneNumber,
      idCardUrl,
      verificationStatus: 'pending',
    });

    const token = signToken({ userId: user._id, role: user.role, is2FAVerified: true });

    res.status(201).json({
      message: 'Registration submitted! Your account is pending Administrator ID verification.',
      token,
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Registration failed', error: err.message });
  }
};

exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: (email || '').toLowerCase().trim() });
    if (!user) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    const isMatch = await verifyPassword(password, user.passwordHash, user.passwordSalt);
    if (!isMatch) {
      return res.status(400).json({ message: 'Invalid email or password.' });
    }

    if (user.twoFactorEnabled) {
      const tempToken = signToken(
        { userId: user._id, role: user.role, pending2FA: true },
        '10m'
      );
      return res.status(200).json({
        requires2FA: true,
        tempToken,
        message: 'Enter your 6-digit Google Authenticator code to complete sign-in.',
      });
    }

    const token = signToken({ userId: user._id, role: user.role, is2FAVerified: true });
    res.status(200).json({
      requires2FA: false,
      token,
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Login failed', error: err.message });
  }
};

exports.verifyLogin2FA = async (req, res) => {
  try {
    const { token: totpCode } = req.body;
    const user = await User.findById(req.user._id);
    if (!user || !user.twoFactorEnabled) {
      return res.status(400).json({ message: '2FA is not enabled for this account.' });
    }

    const valid = verifyTwoFactorToken(user.twoFactorSecret, totpCode);
    if (!valid) {
      return res.status(400).json({ message: 'Invalid or expired Google Authenticator code.' });
    }

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: user._id,
      type: 'security',
      title: '2FA Verification Successful',
      message: `New session authenticated via Google Authenticator (TOTP) from ${req.headers['user-agent']?.slice(0, 60) || 'Web Browser'}.`,
      actionUrl: '/settings',
    });

    const sessionToken = signToken({ userId: user._id, role: user.role, is2FAVerified: true });
    res.status(200).json({
      token: sessionToken,
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: '2FA verification failed', error: err.message });
  }
};

exports.setup2FA = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const { base32, qrCodeUrl } = await generateTwoFactorSecret(`@${user.nickname}`);
    user.twoFactorSecret = base32;
    await user.save();

    res.status(200).json({
      qrCodeUrl,
      manualKey: base32,
      message: 'Scan the QR code with Google Authenticator and verify a 6-digit code to enable 2FA.',
    });
  } catch (err) {
    res.status(500).json({ message: 'Could not initialize 2FA setup', error: err.message });
  }
};

exports.enable2FA = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    if (!user.twoFactorSecret) {
      return res.status(400).json({ message: 'Initialize 2FA setup first.' });
    }
    const valid = verifyTwoFactorToken(user.twoFactorSecret, code);
    if (!valid) {
      return res.status(400).json({ message: 'Invalid 6-digit verification code.' });
    }
    user.twoFactorEnabled = true;
    await user.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: user._id,
      type: 'security',
      title: 'Google Authenticator 2FA Enabled',
      message: 'Two-factor authentication is now active on your DKANetwork account.',
      actionUrl: '/settings',
    });

    res.status(200).json({
      message: 'Google Authenticator 2FA enabled successfully.',
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to enable 2FA', error: err.message });
  }
};

exports.verifyLogout2FA = async (req, res) => {
  try {
    const { code } = req.body;
    const user = await User.findById(req.user._id);
    if (user.twoFactorEnabled) {
      const valid = verifyTwoFactorToken(user.twoFactorSecret, code);
      if (!valid) {
        return res.status(400).json({ message: 'Invalid 2FA code for secure sign-out.' });
      }
    }
    res.status(200).json({ message: 'Session signed out securely.' });
  } catch (err) {
    res.status(500).json({ message: 'Sign-out failed', error: err.message });
  }
};

exports.getMe = async (req, res) => {
  const user = await User.findById(req.user._id);
  res.status(200).json({ user: user.toPrivateAccount() });
};
