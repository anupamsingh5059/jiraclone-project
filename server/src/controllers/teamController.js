const { Team, User, TeamUser, Role } = require("../models");
const { parsePagination, sendPaginatedResponse } = require("../utils/pagination");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler } = require("../utils/resourceHelpers");
const { createNotifications } = require("../services/notifications/notificationService");

// Get all teams (with pagination)
exports.getAllTeams = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);

  const { count, rows: teams } = await Team.findAndCountAll({
    limit: pagination.limit,
    offset: pagination.offset,
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ],
    order: [["createdAt", "DESC"]]
  });

  sendPaginatedResponse(res, teams, count, pagination, "Teams fetched successfully");
});

// Get single team by ID
exports.getTeamById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const team = await Team.findByPk(id, {
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ]
  });

  if (!team) {
    return sendNotFound(res, "Team");
  }

  sendSuccess(res, team, "Team fetched successfully");
});

// Create team
exports.createTeam = asyncHandler(async (req, res) => {
  const { name, userIds = [] } = req.body;
  const createdById = req.currentUser.id;

  if (!name || !name.trim()) {
    return sendError(res, "Team name is required", 400);
  }

  // Create team
  const team = await Team.create({
    name: name.trim(),
    createdById
  });

  // Add members if provided
  if (userIds.length > 0) {
    // Validate that all user IDs exist
    const users = await User.findAll({
      where: { id: userIds }
    });

    if (users.length !== userIds.length) {
      return sendError(res, "One or more user IDs are invalid", 400);
    }

    // Add members to team
    await TeamUser.bulkCreate(
      userIds.map(userId => ({
        teamId: team.id,
        userId
      }))
    );
  }

  // Fetch team with relations
  const teamWithRelations = await Team.findByPk(team.id, {
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ]
  });

  // Send notifications to all added members (excluding creator)
  const membersToNotify = teamWithRelations.members?.filter(
    member => member.id !== createdById
  ) || [];

  if (membersToNotify.length > 0) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    await createNotifications('team_added', {
      actorId: createdById,
      recipients: membersToNotify,
      metadata: {
        teamName: team.name,
        actorName: req.currentUser?.fullname || req.currentUser?.email || 'Someone',
        teamUrl: `${frontendUrl}/teams`,
      }
    });
  }

  sendSuccess(res, teamWithRelations, "Team created successfully", 201);
});

// Update team
exports.updateTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  const team = await Team.findByPk(id);
  if (!team) {
    return sendNotFound(res, "Team");
  }

  // Update team
  await team.update({
    name: name?.trim() || team.name,
  });

  // Fetch updated team with relations
  const updatedTeam = await Team.findByPk(id, {
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ]
  });

  sendSuccess(res, updatedTeam, "Team updated successfully");
});

// Delete team
exports.deleteTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const team = await Team.findByPk(id);
  if (!team) {
    return sendNotFound(res, "Team");
  }

  // Delete all team-user relationships first
  await TeamUser.destroy({ where: { teamId: id } });

  // Delete team
  await team.destroy();

  sendSuccess(res, null, "Team deleted successfully");
});

// Add users to team
exports.addUsersToTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { userIds } = req.body;

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return sendError(res, "User IDs array is required", 400);
  }

  const team = await Team.findByPk(id);
  if (!team) {
    return sendNotFound(res, "Team");
  }

  // Validate that all user IDs exist
  const users = await User.findAll({
    where: { id: userIds }
  });

  if (users.length !== userIds.length) {
    return sendError(res, "One or more user IDs are invalid", 400);
  }

  // Check for existing memberships
  const existingMemberships = await TeamUser.findAll({
    where: {
      teamId: id,
      userId: userIds
    }
  });

  const existingUserIds = existingMemberships.map(m => m.userId);
  const newUserIds = userIds.filter(userId => !existingUserIds.includes(userId));

  if (newUserIds.length === 0) {
    return sendError(res, "All users are already members of this team", 400);
  }

  // Add new members
  await TeamUser.bulkCreate(
    newUserIds.map(userId => ({
      teamId: id,
      userId
    }))
  );

  // Fetch updated team with relations
  const updatedTeam = await Team.findByPk(id, {
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ]
  });

  // Send notifications to newly added members (excluding the actor who added them)
  const newMembers = await User.findAll({
    where: { id: newUserIds },
    attributes: ['id', 'email', 'fullname']
  });

  const actorId = req.currentUser?.id;
  // Filter out the actor - don't notify someone when they add themselves
  const membersToNotify = newMembers.filter(member => member.id !== actorId);

  if (membersToNotify.length > 0) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    console.log(`[Team Members] Sending notifications to ${membersToNotify.length} new members for team ${updatedTeam.name}`);
    await createNotifications('team_added', {
      actorId,
      recipients: membersToNotify,
      metadata: {
        teamName: updatedTeam.name,
        actorName: req.currentUser?.fullname || req.currentUser?.email || 'Someone',
        teamUrl: `${frontendUrl}/teams`,
      }
    });
  } else if (newMembers.length > 0) {
    console.log(`[Team Members] Skipping notification - user added themselves to team ${updatedTeam.name}`);
  }

  sendSuccess(res, updatedTeam, "Users added to team successfully");
});

// Remove users from team
exports.removeUsersFromTeam = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { userIds } = req.body;

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return sendError(res, "User IDs array is required", 400);
  }

  const team = await Team.findByPk(id);
  if (!team) {
    return sendNotFound(res, "Team");
  }

  // Remove members
  await TeamUser.destroy({
    where: {
      teamId: id,
      userId: userIds
    }
  });

  // Fetch updated team with relations
  const updatedTeam = await Team.findByPk(id, {
    include: [
      {
        model: User,
        as: 'createdBy',
        attributes: ['id', 'fullname', 'email'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'fullname', 'email'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }
    ]
  });

  sendSuccess(res, updatedTeam, "Users removed from team successfully");
});

