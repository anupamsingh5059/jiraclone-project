const express = require('express');
const router = express.Router();
const { authenticateJWT, requireJWT } = require('../middleware/auth');
const { notificationLimiter } = require('../middleware/rateLimiter');
const notificationController = require('../controllers/notificationController');

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Apply lenient rate limiting for notifications (allows frequent polling)
// This must be after auth middleware but before routes
router.use(notificationLimiter);

// Notification routes
router.get('/notifications', notificationController.listNotifications);
router.post('/notifications/:id/read', notificationController.markRead);

console.log('Notification routes registered');

module.exports = router;