const Announcement = require('../models/Announcement');
const User = require('../models/user');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');
const { createAndEmitNotification } = require('../utils/notificationHelper');

exports.getAnnouncements = async (req, res) => {
  try {
    const { department } = req.query;
    const query = {};
    if (department && department !== 'All Departments') {
      query.department = { $in: [department, 'All Departments'] };
    }

    const announcements = await Announcement.find(query)
      .populate('author', 'fullName nickname role department collegeName avatarUrl')
      .sort({ isPinned: -1, createdAt: -1 })
      .limit(50);

    res.status(200).json({ announcements });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load notice board', error: err.message });
  }
};

exports.createAnnouncement = async (req, res) => {
  try {
    const { title, body, department = 'All Departments', isUrgent = false, isPinned = false, eventDate = '', venue = '' } = req.body;
    if (!title || !body) {
      return res.status(400).json({ message: 'Title and circular body are required.' });
    }

    const attachmentUrl = req.file ? await uploadBufferToStorage(req.file, 'dkanetwork/notices') : '';

    const announcement = await Announcement.create({
      author: req.user._id,
      title: title.trim(),
      body: body.trim(),
      department: department.trim(),
      isUrgent: isUrgent === true || isUrgent === 'true',
      isPinned: isPinned === true || isPinned === 'true',
      eventDate,
      venue,
      attachmentUrl,
    });

    const populated = await announcement.populate('author', 'fullName nickname role department collegeName avatarUrl');

    // Notify students in the target department
    const io = req.app.get('io');
    const recipientQuery =
      department === 'All Departments'
        ? { verificationStatus: 'approved', _id: { $ne: req.user._id } }
        : { verificationStatus: 'approved', department, _id: { $ne: req.user._id } };

    const targets = await User.find(recipientQuery).select('_id').limit(100);
    await Promise.all(
      targets.map((t) =>
        createAndEmitNotification(io, {
          recipient: t._id,
          type: 'circular',
          title: `DEPARTMENT CIRCULAR • ${department}`,
          message: `${req.user.fullName} published: "${title.trim()}"`,
          actionUrl: '/notices',
          actor: req.user._id,
        })
      )
    );

    res.status(201).json({ announcement: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to publish announcement', error: err.message });
  }
};
