const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  createProject,
  getAllProjects,
  getProjectById
} = require("../controllers/projectController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Get all projects (authenticated users can view)
router.get("/projects/getAllProjects", getAllProjects);

// Get project by ID (authenticated users can view)
router.get("/projects/:id", getProjectById);

// Create project (admin or manager only)
router.post("/projects/createProject", createProject);

module.exports = router;

