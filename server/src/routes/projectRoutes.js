const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  createProjectValidator,
  idParamValidator,
  statusIdParamValidator,
  paginationValidator,
  validate
} = require("../middleware/validators");
const {
  createProject,
  getAllProjects,
  getProjectById,
  getProjectStatuses,
  addCustomStatus,
  updateCustomStatus,
  deleteCustomStatus,
  moveStatus,
  addProjectMembers,
} = require("../controllers/projectController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Get all projects (authenticated users can view)
router.get("/projects/getAllProjects", paginationValidator, validate, getAllProjects);

// Get all project statuses (must come before /projects/:id)
router.get("/projects/:id/statuses", idParamValidator, validate, getProjectStatuses);

// Add custom status to project (must come before /projects/:id)
router.post("/projects/:id/statuses", idParamValidator, validate, addCustomStatus);

// Update custom status from project (must come before /projects/:id)
router.put("/projects/:id/statuses/:statusId", idParamValidator, statusIdParamValidator, validate, updateCustomStatus);

// Delete custom status from project (must come before /projects/:id)
router.delete("/projects/:id/statuses/:statusId", idParamValidator, statusIdParamValidator, validate, deleteCustomStatus);

// Move status left or right (must come before /projects/:id)
router.post("/projects/:id/statuses/:statusId/move", idParamValidator, statusIdParamValidator, validate, moveStatus);

// Add members to project (must come before /projects/:id)
router.post("/projects/:id/members", idParamValidator, validate, addProjectMembers);

// Get project by ID (authenticated users can view) - must be last
router.get("/projects/:id", idParamValidator, validate, getProjectById);

// Create project (admin or manager only)
router.post("/projects/createProject", createProjectValidator, validate, createProject);

module.exports = router;

