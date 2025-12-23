const express = require("express");
const router = express.Router();
const { authenticateJWT, requireJWT } = require("../middleware/auth");
const {
  idParamValidator,
  updateUserValidator,
  paginationValidator,
  validate
} = require("../middleware/validators");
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

// Get all roles
router.get("/roles", getAllRoles);

// Get all users (with pagination and filtering)
router.get("/users", paginationValidator, validate, getAllUsers);

// Get single user by ID
router.get("/users/:id", idParamValidator, validate, getUserById);

// Update user
router.put("/users/:id", idParamValidator, updateUserValidator, validate, updateUser);

// Delete user
router.delete("/users/:id", idParamValidator, validate, deleteUser);

module.exports = router;

