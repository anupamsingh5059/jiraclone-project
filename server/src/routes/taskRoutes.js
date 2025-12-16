const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  createTask,
  getTasksByProject,
  getTaskById,
  updateTask,
  deleteTask
} = require("../controllers/taskController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Create task
router.post("/tasks/createTask", createTask);

// Get tasks by project
router.get("/tasks/project/:projectId", getTasksByProject);

// Get task by ID
router.get("/tasks/:id", getTaskById);

// Update task
router.put("/tasks/:id", updateTask);
router.patch("/tasks/:id", updateTask);

// Delete task
router.delete("/tasks/:id", deleteTask);

module.exports = router;

