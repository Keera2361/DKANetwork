const express = require('express');
const userController = require('../controllers/userController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.get('/profile/:nickname', protect, requireVerified, userController.getPublicProfile);
router.get('/search', protect, requireVerified, userController.searchPeers);
router.get('/suggested', protect, requireVerified, userController.getSuggestedPeers);
router.post('/follow/:id', protect, requireVerified, userController.toggleFollow);
router.patch('/settings', protect, upload.single('avatar'), userController.updateAccountSettings);

module.exports = router;
