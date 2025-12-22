const express = require("express");
const router = express.Router();
const multer = require("multer");
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const { uploadMultiple } = require("../middleware/upload");
const {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask
} = require("../controllers/taskController");
const { getCommentsByTask } = require("../controllers/commentController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Create task with file upload support
router.post("/tasks/createTask", (req, res, next) => {
  // Debug logging
  console.log("Before multer - Content-Type:", req.headers["content-type"]);
  console.log("Before multer - req.body:", req.body);
  
  // uploadMultiple is now a middleware function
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
    // Debug logging after multer
    console.log("After multer - req.body:", req.body);
    console.log("After multer - req.files:", req.files);
    next();
  });
}, createTask);

// Get tasks by project
router.get("/tasks/project/:projectId", getTasksByProject);

// Get all comments for a task (must come before /tasks/:id to avoid route conflict)
router.get("/tasks/:taskId/comments", getCommentsByTask);

// Get task by ID (must be last)
router.get("/tasks/:id", getTaskById);

// Update task (handles both full and partial updates)
router.put("/tasks/:id", updateTask);

// Delete task
router.delete("/tasks/:id", deleteTask);

module.exports = router;

