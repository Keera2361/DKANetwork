const Conversation = require('../models/Conversation');
const Message = require('../models/Message');
const { encryptText, decryptText } = require('../utils/cryptoHelper');
const { uploadBufferToStorage } = require('../middleware/uploadMiddleware');

exports.getConversations = async (req, res) => {
  try {
    const conversations = await Conversation.find({
      participants: req.user._id,
    })
      .populate('participants', 'fullName nickname role collegeName department avatarUrl verificationStatus')
      .sort({ lastMessageAt: -1 });

    // Attach decrypted last message preview
    const enriched = await Promise.all(
      conversations.map(async (conv) => {
        const lastMsg = await Message.findOne({ conversationId: conv._id }).sort({ createdAt: -1 });
        return {
          ...conv.toObject(),
          lastMessagePreview: lastMsg
            ? decryptText(lastMsg.ciphertext, lastMsg.iv, lastMsg.authTag)
            : 'Start an encrypted conversation',
          lastMessageTime: lastMsg?.createdAt || conv.updatedAt,
        };
      })
    );

    res.status(200).json({ conversations: enriched });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load conversations', error: err.message });
  }
};

exports.createOrGetConversation = async (req, res) => {
  try {
    const { participantId, participantIds = [], type = 'direct', name = '', departmentTag = '' } = req.body;

    if (type === 'direct' && participantId) {
      let existing = await Conversation.findOne({
        type: 'direct',
        participants: { $all: [req.user._id, participantId], $size: 2 },
      }).populate('participants', 'fullName nickname role collegeName department avatarUrl verificationStatus');

      if (!existing) {
        existing = await Conversation.create({
          type: 'direct',
          participants: [req.user._id, participantId],
          createdBy: req.user._id,
        });
        existing = await existing.populate(
          'participants',
          'fullName nickname role collegeName department avatarUrl verificationStatus'
        );
      }
      return res.status(200).json({ conversation: existing });
    }

    const uniqueParticipants = Array.from(
      new Set([req.user._id.toString(), ...participantIds])
    );

    const group = await Conversation.create({
      type: 'group',
      name: name.trim() || 'Academic Study Group',
      departmentTag: departmentTag || req.user.department,
      participants: uniqueParticipants,
      createdBy: req.user._id,
    });

    const populated = await group.populate(
      'participants',
      'fullName nickname role collegeName department avatarUrl verificationStatus'
    );
    res.status(201).json({ conversation: populated });
  } catch (err) {
    res.status(500).json({ message: 'Failed to create conversation', error: err.message });
  }
};

exports.getMessages = async (req, res) => {
  try {
    const conversation = await Conversation.findById(req.params.conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    const isMember = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: 'Not authorized for this conversation.' });
    }

    const messages = await Message.find({ conversationId: conversation._id })
      .populate('sender', 'fullName nickname avatarUrl department role')
      .sort({ createdAt: 1 });

    const decrypted = messages.map((m) => ({
      _id: m._id,
      conversationId: m.conversationId,
      sender: m.sender,
      text: decryptText(m.ciphertext, m.iv, m.authTag),
      attachmentUrl: m.attachmentUrl,
      attachmentName: m.attachmentName,
      readBy: m.readBy,
      createdAt: m.createdAt,
    }));

    res.status(200).json({ messages: decrypted });
  } catch (err) {
    res.status(500).json({ message: 'Failed to load messages', error: err.message });
  }
};

exports.sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { text = '' } = req.body;

    const conversation = await Conversation.findById(conversationId);
    if (!conversation) {
      return res.status(404).json({ message: 'Conversation not found.' });
    }
    const isMember = conversation.participants.some(
      (p) => p.toString() === req.user._id.toString()
    );
    if (!isMember) {
      return res.status(403).json({ message: 'Not authorized for this conversation.' });
    }

    const attachmentUrl = req.file ? await uploadBufferToStorage(req.file, 'dkanetwork/chat') : '';
    const attachmentName = req.file?.originalname || '';
    const plainContent = text.trim() || (attachmentName ? `Shared file: ${attachmentName}` : '');

    if (!plainContent) {
      return res.status(400).json({ message: 'Message cannot be empty.' });
    }

    const { ciphertext, iv, authTag } = encryptText(plainContent);

    const saved = await Message.create({
      conversationId,
      sender: req.user._id,
      ciphertext,
      iv,
      authTag,
      attachmentUrl,
      attachmentName,
      readBy: [req.user._id],
    });

    conversation.lastMessageAt = new Date();
    await conversation.save();

    const populated = await saved.populate('sender', 'fullName nickname avatarUrl department role');

    const payload = {
      _id: populated._id,
      conversationId: populated.conversationId,
      sender: populated.sender,
      text: plainContent,
      attachmentUrl: populated.attachmentUrl,
      attachmentName: populated.attachmentName,
      readBy: populated.readBy,
      createdAt: populated.createdAt,
    };

    const io = req.app.get('io');
    if (io) {
      io.to(`conv:${conversationId}`).emit('chat:message', payload);
    }

    res.status(201).json({ message: payload });
  } catch (err) {
    res.status(500).json({ message: 'Failed to send message', error: err.message });
  }
};
