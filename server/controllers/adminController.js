const User = require('../models/user');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.getPendingUsers = async (req, res) => {
  try {
    const status = req.query.status || 'pending';
    const users = await User.find({ verificationStatus: status, role: { $ne: 'admin' } })
      .select('-passwordHash -passwordSalt -twoFactorSecret')
      .sort({ createdAt: -1 });
    res.status(200).json({ users });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load verification queue', error: err.message });
  }
};

exports.verifyUser = async (req, res) => {
  try {
    const { id } = req.params;
    const { status, rejectionReason = '' } = req.body;

    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ message: 'Status must be approved or rejected.' });
    }

    const user = await User.findById(id);
    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    user.verificationStatus = status;
    user.rejectionReason = status === 'rejected' ? rejectionReason : '';
    await user.save();

    const io = req.app.get('io');
    await createAndEmitNotification(io, {
      recipient: user._id,
      type: 'admin',
      title: status === 'approved' ? 'Admin Verification Complete' : 'Verification Update',
      message:
        status === 'approved'
          ? 'Your Student ID Card verification is complete. Full campus network access granted by Administrator.'
          : `Your ID verification was declined: ${rejectionReason || 'Please re-upload a clear ID card photo.'}`,
      actionUrl: status === 'approved' ? '/' : '/settings',
      actor: req.user._id,
    });

    res.status(200).json({
      message: `Account ${status}.`,
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Verification update failed', error: err.message });
  }
};

exports.getStats = async (req, res) => {
  try {
    const [pending, approved, rejected, faculty] = await Promise.all([
      User.countDocuments({ verificationStatus: 'pending', role: { $ne: 'admin' } }),
      User.countDocuments({ verificationStatus: 'approved', role: { $ne: 'admin' } }),
      User.countDocuments({ verificationStatus: 'rejected', role: { $ne: 'admin' } }),
      User.countDocuments({ role: 'faculty', verificationStatus: 'approved' }),
    ]);
    res.status(200).json({ stats: { pending, approved, rejected, faculty } });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load stats', error: err.message });
  }
};
