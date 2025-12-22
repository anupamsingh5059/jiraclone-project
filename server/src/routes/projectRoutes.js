const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  createProject,
  getAllProjects,
  getProjectById,
  getProjectStatuses,
  addCustomStatus,
  updateCustomStatus,
  deleteCustomStatus,
  moveStatus,
} = require("../controllers/projectController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Get all projects (authenticated users can view)
router.get("/projects/getAllProjects", getAllProjects);

// Get all project statuses (must come before /projects/:id)
router.get("/projects/:id/statuses", getProjectStatuses);

// Add custom status to project (must come before /projects/:id)
router.post("/projects/:id/statuses", addCustomStatus);

// Update custom status from project (must come before /projects/:id)
router.put("/projects/:id/statuses/:statusId", updateCustomStatus);

// Delete custom status from project (must come before /projects/:id)
router.delete("/projects/:id/statuses/:statusId", deleteCustomStatus);

// Move status left or right (must come before /projects/:id)
router.post("/projects/:id/statuses/:statusId/move", moveStatus);

// Get project by ID (authenticated users can view) - must be last
router.get("/projects/:id", getProjectById);

// Create project (admin or manager only)
router.post("/projects/createProject", createProject);

module.exports = router;

