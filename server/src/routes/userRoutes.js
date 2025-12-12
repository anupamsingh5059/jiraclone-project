const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const { requireAdminOrManager } = require("../middleware/roleAuth");
const {
  getAllUsers,
  getUserById,
  updateUser,
  deleteUser,
  getAllRoles
} = require("../controllers/userController");

// All routes require authentication and admin/manager role
router.use(authenticateJWT);
router.use(requireJWT);
router.use(requireAdminOrManager);

// Get all roles
router.get("/roles", getAllRoles);

// Get all users (with pagination and filtering)
router.get("/users", getAllUsers);

// Get single user by ID
router.get("/users/:id", getUserById);

// Update user
router.put("/users/:id", updateUser )

// Delete user
router.delete("/users/:id", deleteUser);

module.exports = router;

