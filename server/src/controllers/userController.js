const { Op } = require("sequelize");
const { User, Role, Task, Comments, Team, Project, Notification, ProjectUser, TeamUser } = require("../models");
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
  let newRoleId = user.roleId; 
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
  const { sequelize } = require("../models");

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

  // Check if user is a project lead - prevent deletion if they lead projects
  const projectCount = await Project.count({ where: { projectLeadId: id } });
  if (projectCount > 0) {
    return sendError(
      res,
      `Cannot delete user. User is leading ${projectCount} project(s). Please reassign project leadership first.`,
      400
    );
  }

  // Use a transaction to ensure atomicity
  const transaction = await sequelize.transaction();

  try {
    // 1. Delete all notifications where user is recipient or actor
    await Notification.destroy({
      where: {
        [Op.or]: [
          { recipient_id: id },
          { actor_id: id }
        ]
      },
      transaction
    });

    // 2. Remove user from all projects (ProjectUser)
    await ProjectUser.destroy({
      where: { userId: id },
      transaction
    });

    // 3. Remove user from all teams (TeamUser)
    await TeamUser.destroy({
      where: { userId: id },
      transaction
    });

    // 4. Set assigneeId to NULL for tasks assigned to this user
    await Task.update(
      { assigneeId: null },
      { where: { assigneeId: id }, transaction }
    );

    // 5. Reassign tasks created by this user to the current admin (deleting user)
    // createdById is NOT NULL, so we must reassign rather than set to NULL
    await Task.update(
      { createdById: req.currentUser.id },
      { where: { createdById: id }, transaction }
    );

    // 6. Reassign comments created by this user to the current admin
    // userId is NOT NULL, so we must reassign rather than set to NULL
    await Comments.update(
      { userId: req.currentUser.id },
      { where: { userId: id }, transaction }
    );

    // 7. Reassign teams created by this user to the current admin
    // createdById is NOT NULL, so we must reassign rather than set to NULL
    await Team.update(
      { createdById: req.currentUser.id },
      { where: { createdById: id }, transaction }
    );

    // 8. Delete the user
    await user.destroy({ transaction });

    // Commit the transaction
    await transaction.commit();

    sendSuccess(res, null, "User deleted successfully. All related records have been cleaned up.");
  } catch (error) {
    // Rollback the transaction on error
    await transaction.rollback();
    console.error("Error deleting user:", error);
    
    // If there's still a constraint error, provide a helpful message
    if (error.name === "SequelizeForeignKeyConstraintError") {
      return sendError(
        res,
        "Cannot delete user due to database constraints. Please ensure all related records are removed first.",
        400
      );
    }
    throw error;
  }
});

// Get all roles
exports.getAllRoles = asyncHandler(async (req, res) => {
  const roles = await Role.findAll({
    attributes: ["id", "name"],
    order: [["id", "ASC"]]
  });

  sendSuccess(res, roles, "Roles fetched successfully");
});

