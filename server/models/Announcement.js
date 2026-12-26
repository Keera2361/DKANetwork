const mongoose = require('mongoose');

const announcementSchema = new mongoose.Schema(
  {
    author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    title: { type: String, required: true, trim: true, maxlength: 200 },
    body: { type: String, required: true, trim: true, maxlength: 4000 },
    department: { type: String, required: true, default: 'All Departments' },
    isUrgent: { type: Boolean, default: false },
    isPinned: { type: Boolean, default: false },
    eventDate: { type: String, default: '' },
    venue: { type: String, default: '' },
    attachmentUrl: { type: String, default: '' },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Announcement', announcementSchema);
