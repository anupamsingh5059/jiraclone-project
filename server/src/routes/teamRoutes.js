const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  idParamValidator,
  paginationValidator,
  validate
} = require("../middleware/validators");
const {
  getAllTeams,
  getTeamById,
  createTeam,
  updateTeam,
  deleteTeam,
  addUsersToTeam,
  removeUsersFromTeam
} = require("../controllers/teamController");

// All routes require authentication
router.use(authenticateJWT);
router.use(requireJWT);

// Get all teams (with pagination)
router.get("/teams", paginationValidator, validate, getAllTeams);

// Get single team by ID
router.get("/teams/:id", idParamValidator, validate, getTeamById);

// Create team
router.post("/teams", createTeam);

// Update team
router.put("/teams/:id", idParamValidator, validate, updateTeam);

// Delete team
router.delete("/teams/:id", idParamValidator, validate, deleteTeam);

// Add users to team
router.post("/teams/:id/users", idParamValidator, validate, addUsersToTeam);

// Remove users from team
router.delete("/teams/:id/users", idParamValidator, validate, removeUsersFromTeam);

module.exports = router;

