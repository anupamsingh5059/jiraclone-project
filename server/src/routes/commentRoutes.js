const express = require("express");
const router = express.Router();
const multer = require("multer");
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const { uploadMultiple } = require("../middleware/upload");
const {
  createComment,
  updateComment,
  deleteComment,
  toggleLikeComment
} = require("../controllers/commentController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Create comment with file upload support
router.post("/comments", (req, res, next) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError || err.code) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            success: false,
            message: "File too large. Maximum size is 50MB",
          });
        }
        if (err.code === "LIMIT_FILE_COUNT") {
          return res.status(400).json({
            success: false,
            message: "Too many files. Maximum is 10 files",
          });
        }
      }
      return res.status(400).json({
        success: false,
        message: err.message || "File upload error",
      });
    }
    next();
  });
}, createComment);

// Update comment with file upload support
router.put("/comments/:id", (req, res, next) => {
  uploadMultiple(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError || err.code) {
        if (err.code === "LIMIT_FILE_SIZE") {
          return res.status(400).json({
            success: false,
            message: "File too large. Maximum size is 50MB",
          });
        }
        if (err.code === "LIMIT_FILE_COUNT") {
          return res.status(400).json({
            success: false,
            message: "Too many files. Maximum is 10 files",
          });
        }
      }
      return res.status(400).json({
        success: false,
        message: err.message || "File upload error",
      });
    }
    next();
  });
}, updateComment);

// Delete comment
router.delete("/comments/:id", deleteComment);

// Toggle like on comment
router.post("/comments/:id/like", toggleLikeComment);

module.exports = router;

