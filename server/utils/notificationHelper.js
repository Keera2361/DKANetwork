const Notification = require('../models/Notification');

/**
 * Persists a notification and emits it in real time via Socket.io if available.
 */
async function createAndEmitNotification(io, { recipient, type, title, message, actionUrl = '', actor = null }) {
  const notification = await Notification.create({
    recipient,
    type,
    title,
    message,
    actionUrl,
    actor,
  });

  const populated = await notification.populate('actor', 'fullName nickname avatarUrl department collegeName');

  if (io) {
    io.to(`user:${recipient.toString()}`).emit('notification:new', populated);
  }

  return populated;
}

module.exports = { createAndEmitNotification };
