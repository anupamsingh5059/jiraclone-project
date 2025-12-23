const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  createTaskValidator,
  updateTaskValidator,
  idParamValidator,
  taskIdParamValidator,
  projectIdParamValidator,
  validate
} = require("../middleware/validators");
const {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask
} = require("../controllers/taskController");
const { getCommentsByTask } = require("../controllers/commentController");
const multer = require("multer");

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }
});

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Create task with file upload support
// Using upload.any() to accept all file fields (controller will handle filtering)
router.post(
  "/tasks/createTask", upload.any(), createTaskValidator, validate, createTask
);

// Get tasks by project
router.get(
  "/tasks/project/:projectId",
  projectIdParamValidator,
  validate,
  getTasksByProject
);

// Get all comments for a task (must come before /tasks/:id to avoid route conflict)
router.get(
  "/tasks/:taskId/comments",
  taskIdParamValidator,
  validate,
  getCommentsByTask
);

// Get task by ID (must be last)
router.get(
  "/tasks/:id",
  idParamValidator,
  validate,
  getTaskById
);

// Update task (handles both full and partial updates)
router.put(
  "/tasks/:id",
  idParamValidator,
  updateTaskValidator,
  validate,
  updateTask
);

// Delete task
router.delete(
  "/tasks/:id",
  idParamValidator,
  validate,
  deleteTask
);

module.exports = router;

