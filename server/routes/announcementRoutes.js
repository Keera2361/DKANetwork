const express = require('express');
const announcementController = require('../controllers/announcementController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, requireVerified);

router.get('/', announcementController.getAnnouncements);
router.post('/', requireRole('faculty', 'admin'), upload.single('attachment'), announcementController.createAnnouncement);

module.exports = router;
