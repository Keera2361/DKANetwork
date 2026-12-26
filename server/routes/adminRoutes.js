const express = require('express');
const adminController = require('../controllers/adminController');
const { protect } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');

const router = express.Router();

router.use(protect, requireRole('admin'));

router.get('/users', adminController.getPendingUsers);
router.get('/stats', adminController.getStats);
router.patch('/verify/:id', adminController.verifyUser);

module.exports = router;
