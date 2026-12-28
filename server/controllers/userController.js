const User = require('../models/user');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.getPublicProfile = async (req, res) => {
  try {
    const handle = req.params.nickname.replace(/^@/, '').toLowerCase();
    const user = await User.findOne({ nickname: handle })
      .populate('followers', 'fullName nickname avatarUrl department collegeName')
      .populate('following', 'fullName nickname avatarUrl department collegeName');

    if (!user) {
      return res.status(404).json({ message: 'Campus profile not found.' });
    }

    res.status(200).json({ profile: user.toPublicProfile() });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load profile', error: err.message });
  }
};

exports.searchPeers = async (req, res) => {
  try {
    const q = (req.query.q || '').trim();
    const filter = {
      verificationStatus: 'approved',
      _id: { $ne: req.user._id },
    };

    if (q) {
      filter.$or = [
        { fullName: { $regex: q, $options: 'i' } },
        { nickname: { $regex: q, $options: 'i' } },
        { department: { $regex: q, $options: 'i' } },
        { registerNumber: { $regex: q, $options: 'i' } },
      ];
    }

    const users = await User.find(filter).limit(20);
    res.status(200).json({ users: users.map((u) => u.toPublicProfile()) });
  } catch (err) {
    res.status(500).json({ message: 'Peer search failed', error: err.message });
  }
};

exports.getSuggestedPeers = async (req, res) => {
  try {
    const users = await User.find({
      verificationStatus: 'approved',
      _id: { $ne: req.user._id, $nin: req.user.following || [] },
    })
      .sort({ createdAt: -1 })
      .limit(5);

    res.status(200).json({ users: users.map((u) => u.toPublicProfile()) });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load suggested peers', error: err.message });
  }
};

exports.toggleFollow = async (req, res) => {
  try {
    const targetId = req.params.id;
    if (targetId === req.user._id.toString()) {
      return res.status(400).json({ message: 'You cannot follow yourself.' });
    }

    const [currentUser, targetUser] = await Promise.all([
      User.findById(req.user._id),
      User.findById(targetId),
    ]);

    if (!targetUser) {
      return res.status(404).json({ message: 'User not found.' });
    }

    const isFollowing = currentUser.following.some((id) => id.toString() === targetId);
    if (isFollowing) {
      currentUser.following = currentUser.following.filter((id) => id.toString() !== targetId);
      targetUser.followers = targetUser.followers.filter((id) => id.toString() !== currentUser._id.toString());
    } else {
      currentUser.following.push(targetUser._id);
      targetUser.followers.push(currentUser._id);

      const io = req.app.get('io');
      await createAndEmitNotification(io, {
        recipient: targetUser._id,
        type: 'social',
        title: 'New Campus Follower',
        message: `@${currentUser.nickname} (${currentUser.fullName} • ${currentUser.department}) started following you.`,
        actionUrl: `/profile/${currentUser.nickname}`,
        actor: currentUser._id,
      });
    }

    await Promise.all([currentUser.save(), targetUser.save()]);

    res.status(200).json({
      following: !isFollowing,
      followersCount: targetUser.followers.length,
    });
  } catch (err) {
    res.status(500).json({ message: 'Follow action failed', error: err.message });
  }
};

exports.updateAccountSettings = async (req, res) => {
  try {
    const user = await User.findById(req.user._id);
    const { bio, fullName, batch, phoneNumber, themePreferences } = req.body;

    if (typeof bio === 'string') user.bio = bio.slice(0, 300);
    if (typeof fullName === 'string' && fullName.trim()) user.fullName = fullName.trim();
    if (typeof batch === 'string' && batch.trim()) user.batch = batch.trim();
    if (typeof phoneNumber === 'string' && phoneNumber.trim()) {
      const cleanPhoneNumber = phoneNumber.trim();
      if (!/^\+91\d{10}$/.test(cleanPhoneNumber)) {
        return res.status(400).json({ message: 'Phone number must be +91 followed by exactly 10 digits.' });
      }
      user.phoneNumber = cleanPhoneNumber;
    }

    if (themePreferences && typeof themePreferences === 'object') {
      user.themePreferences = {
        ...user.themePreferences.toObject(),
        ...themePreferences,
      };
    }

    if (req.file) {
      user.avatarUrl = await uploadBufferToStorage(req.file, 'dkanetwork/avatars');
    }

    await user.save();
    res.status(200).json({
      message: 'Account settings updated.',
      user: user.toPrivateAccount(),
    });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update settings', error: err.message });
  }
};
