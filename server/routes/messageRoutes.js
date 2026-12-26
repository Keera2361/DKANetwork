const express = require('express');
const messageController = require('../controllers/messageController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, requireVerified);

router.get('/conversations', messageController.getConversations);
router.post('/conversations', messageController.createOrGetConversation);
router.get('/:conversationId', messageController.getMessages);
router.post('/:conversationId', upload.single('attachment'), messageController.sendMessage);

module.exports = router;
