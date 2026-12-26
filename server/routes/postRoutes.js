const express = require('express');
const postController = require('../controllers/postController');
const { protect, requireVerified } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.use(protect, requireVerified);

router.get('/', postController.getFeed);
router.post('/', upload.single('media'), postController.createPost);
router.post('/:id/like', postController.toggleLike);
router.post('/:id/bookmark', postController.toggleBookmark);
router.post('/:id/comment', postController.addComment);

module.exports = router;
