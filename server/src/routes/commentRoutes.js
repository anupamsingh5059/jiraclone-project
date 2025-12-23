const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const { createCommentValidator, idParamValidator, validate } = require("../middleware/validators");
const { createComment, updateComment, deleteComment, toggleLikeComment } = require("../controllers/commentController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Create comment with file upload support
router.post( "/comments", createCommentValidator, validate, createComment );

// Update comment with file upload support
router.put( "/comments/:id", idParamValidator, validate, updateComment );

// Delete comment
router.delete( "/comments/:id", idParamValidator, validate, deleteComment );

// Toggle like on comment
router.post( "/comments/:id/like", idParamValidator, validate, toggleLikeComment );

module.exports = router;

