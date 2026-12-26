const express = require('express');
const assignmentController = require('../controllers/assignmentController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { requireRole } = require('../middleware/roleMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, requireVerified);

router.get('/', assignmentController.getAssignments);
router.post('/', requireRole('faculty', 'admin'), assignmentController.createAssignment);
router.post('/:id/submit', upload.single('deliverable'), assignmentController.submitDeliverable);
router.patch('/:id/submissions/:submissionId/review', requireRole('faculty', 'admin'), assignmentController.reviewSubmission);

module.exports = router;
