const express = require('express');
const authController = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { upload } = require('../middleware/uploadMiddleware');

const router = express.Router();

router.post('/signup', upload.single('idCard'), authController.signup);
router.post('/login', authController.login);
router.post('/2fa/verify-login', protect, authController.verifyLogin2FA);
router.post('/2fa/setup', protect, authController.setup2FA);
router.post('/2fa/enable', protect, authController.enable2FA);
router.post('/2fa/verify-logout', protect, authController.verifyLogout2FA);
router.get('/me', protect, authController.getMe);

module.exports = router;
