const jwt = require('jsonwebtoken');
const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const User = require('../models/user');
const { encryptText } = require('../utils/cryptoHelper');
const { getJwtSecret } = require('../middleware/authMiddleware');

function setupChatSocket(io) {
  io.use((socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));
      const decoded = jwt.verify(token, getJwtSecret());
      socket.userId = decoded.userId;
      next();
    } catch {
      next(new Error('Invalid token'));
    }
  });

  io.on('connection', (socket) => {
    socket.join(`user:${socket.userId}`);

    socket.on('chat:join', async (conversationId) => {
      const conv = await Conversation.findById(conversationId);
      if (conv && conv.participants.some((p) => p.toString() === socket.userId)) {
        socket.join(`conv:${conversationId}`);
      }
    });

    socket.on('chat:send', async ({ conversationId, text }) => {
      try {
        if (!text || !text.trim()) return;
        const conv = await Conversation.findById(conversationId);
        if (!conv || !conv.participants.some((p) => p.toString() === socket.userId)) return;

        const { ciphertext, iv, authTag } = encryptText(text.trim());
        const saved = await Message.create({
          conversationId,
          sender: socket.userId,
          ciphertext,
          iv,
          authTag,
          readBy: [socket.userId],
        });

        conv.lastMessageAt = new Date();
        await conv.save();

        const sender = await User.findById(socket.userId).select('fullName nickname avatarUrl department role');

        io.to(`conv:${conversationId}`).emit('chat:message', {
          _id: saved._id,
          conversationId,
          sender,
          text: text.trim(),
          attachmentUrl: '',
          attachmentName: '',
          readBy: saved.readBy,
          createdAt: saved.createdAt,
        });
      } catch (err) {
        socket.emit('chat:error', { message: 'Failed to send encrypted message' });
      }
    });
  });
}

module.exports = { setupChatSocket };
