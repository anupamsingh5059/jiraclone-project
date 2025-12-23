const { User, Role } = require("../models");
const { parsePagination, sendPaginatedResponse } = require("../utils/pagination");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler } = require("../utils/resourceHelpers");

// Get all users (with pagination)
exports.getAllUsers = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);

  const { count, rows: users } = await User.findAndCountAll({
    limit: pagination.limit,
    offset: pagination.offset,
    attributes: { exclude: ["password"] },
    include: [{
      model: Role,
      attributes: ["id", "name"]
    }],
    order: [["createdAt", "DESC"]]
  });

  sendPaginatedResponse(res, users, count, pagination, "Users fetched successfully");
});

  
// Get single user by ID
exports.getUserById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const user = await User.findByPk(id, {
    include: [{
      model: Role,
      attributes: ["id", "name"]
    }],
    attributes: { exclude: ["password"] }
  });

  if (!user) {
    return sendNotFound(res, "User");
  }

  sendSuccess(res, user, "User fetched successfully");
});

// Update user
exports.updateUser = asyncHandler(async (req, res) => {
  const userId = req.params.id;
  const { email, fullname, roleName } = req.body;

  // Find the user
  const user = await User.findByPk(userId);
  if (!user) {
    return sendNotFound(res, "User");
  }

  // If roleName provided -> fetch roleId
  let newRoleId = user.roleId; // keep old if not changed
  if (roleName) {
    const role = await Role.findOne({ where: { name: roleName } });
    if (!role) {
      return sendError(res, `Invalid role name: ${roleName}`, 400);
    }
    newRoleId = role.id;
  }

  // Update user
  await user.update({
    email: email ?? user.email,
    fullname: fullname ?? user.fullname,
    roleId: newRoleId
  });

  // Fetch updated user with role
  const updatedUser = await User.findByPk(userId, {
    include: [{
      model: Role,
      attributes: ["id", "name"]
    }],
    attributes: { exclude: ["password"] }
  });

  sendSuccess(res, updatedUser, "User updated successfully");
});


// Delete user
exports.deleteUser = asyncHandler(async (req, res) => {
  const { id } = req.params;

  // Prevent self-deletion
  if (id === req.currentUser.id) {
    return sendError(res, "You cannot delete your own account", 403);
  }

  const user = await User.findByPk(id, {
    include: [{ model: Role }]
  });

  if (!user) {
    return sendNotFound(res, "User");
  }

  // Prevent deleting other admins (unless current user is admin)
  if (user.Role.name === "admin" && req.currentUser.role !== "admin") {
    return sendError(res, "Only admins can delete other admins", 403);
  }

  // Delete user
  await user.destroy();

  sendSuccess(res, null, "User deleted successfully");
});

// Get all roles
exports.getAllRoles = asyncHandler(async (req, res) => {
  const roles = await Role.findAll({
    attributes: ["id", "name"],
    order: [["id", "ASC"]]
  });

  sendSuccess(res, roles, "Roles fetched successfully");
});

