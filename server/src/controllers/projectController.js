const { Project, User, Role, ProjectStatus, Task, Team, ProjectUser, ProjectTeam, sequelize } = require("../models");
const { parsePagination, sendPaginatedResponse } = require("../utils/pagination");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler } = require("../utils/resourceHelpers");
const { createNotifications } = require("../services/notifications/notificationService");

// Default statuses that should be created for all projects
const getDefaultStatuses = () => [
  { 
    name: "To Do", 
    key: "todo",
    order: 0,
    isDefault: true,
    isDeletable: false
  },
  {
    name: "In Progress",
    key: "inprogress",
    order: 1,
    isDefault: true,
    isDeletable: false
  },
  {
    name: "On Dev",
    key: "ondev",
    order: 2,
    isDefault: true,
    isDeletable: false
  },
  { 
    name: "Done", 
    key: "done",
    order: 3,
    isDefault: true,
    isDeletable: false
  },
];

const generateUniqueProjectKey = async (name) => {
  if (!name || typeof name !== 'string') return '';

  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length === 0) return '';

  // Build base: first letters of up to 3 words → max 3 chars
  let base = words
    .slice(0, 3)
    .map(w => w[0].toUpperCase())
    .join('');

  if (!base) base = words[0][0].toUpperCase();

  const exists = async (key) => !!(await Project.findOne({ where: { key } }));

  if (!(await exists(base))) {
    return base;
  }

  // Determine prefix based on original base length
  const prefix = base.length >= 3 ? base.slice(0, 2) : base;

  // 2. Try numbered variants (1 to 99)
  for (let i = 1; i <= 99; i++) {
    let candidate;

    if (base.length === 1) {
      // A → A01 to A99 (always 3 chars)
      candidate = base + i.toString().padStart(2, '0');
    } else if (base.length === 2) {
      // AB → AB1 to AB9 (only up to 9 to keep ≤3 chars)
      if (i > 9) break;
      candidate = base + i;
    } else {
      // ABC → AB1 to AB9
      if (i > 9) break;
      candidate = prefix + i;
    }

    if (!(await exists(candidate))) {
      return candidate;
    }
  }
  // If somehow all 99+ attempts fail (extremely rare), return empty
  return '';
};

// Create a new project
exports.createProject = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { name, category, projectLeadId, status, userIds = [], teamIds = [] } = req.body;

    // Validate required fields
    if (!name || !projectLeadId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Name and project lead are required"
      });
    }

    // Generate unique project key from name
    const key = await generateUniqueProjectKey(name);
    if (!key) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Unable to generate project key from name"
      });
    }

    // Verify project lead exists
    const projectLead = await User.findByPk(projectLeadId, { transaction });
    if (!projectLead) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Project lead not found"
      });
    }

    // Validate and fetch teams if provided
    let teams = [];
    if (teamIds.length > 0) {
      teams = await Team.findAll({
        where: { id: teamIds },
        include: [{
          model: User,
          as: 'members',
          attributes: ['id'],
          through: { attributes: [] }
        }],
        transaction
      });

      if (teams.length !== teamIds.length) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "One or more team IDs are invalid"
        });
      }
    }

    // Validate user IDs if provided
    if (userIds.length > 0) {
      const users = await User.findAll({
        where: { id: userIds },
        attributes: ['id'],
        transaction
      });

      if (users.length !== userIds.length) {
        await transaction.rollback();
        return res.status(400).json({
          success: false,
          message: "One or more user IDs are invalid"
        });
      }
    }

    // Create project within transaction
    const project = await Project.create({
      key,
      name,
      category: category || null,
      projectLeadId,
      status: status || 'Active',
      members: []
    }, { transaction });

    // Create default statuses for this project within transaction
    const defaultStatuses = getDefaultStatuses();
    for (const statusData of defaultStatuses) {
      await ProjectStatus.create({
        ...statusData,
        projectId: project.id
      }, { transaction });
    }

    // Collect all unique user IDs (from teams + direct user selection)
    const allUserIds = new Set(userIds);

    // Add team members to the user set
    teams.forEach(team => {
      if (team.members) {
        team.members.forEach(member => {
          allUserIds.add(member.id);
        });
      }
    });

    // Add teams to project
    if (teamIds.length > 0) {
      await ProjectTeam.bulkCreate(
        teamIds.map(teamId => ({
          projectId: project.id,
          teamId
        })),
        { transaction }
      );
    }

    // Add users to project (deduplicated)
    if (allUserIds.size > 0) {
      await ProjectUser.bulkCreate(
        Array.from(allUserIds).map(userId => ({
          projectId: project.id,
          userId
        })),
        { transaction }
      );
    }

    // Commit transaction
    await transaction.commit();

    // Fetch project with all relations (outside transaction)
    const projectWithRelations = await Project.findByPk(project.id, {
      include: [
        {
          model: User,
          as: 'projectLead',
          attributes: ['id', 'email', 'fullname'],
          include: [{
            model: Role,
            attributes: ['id', 'name']
          }]
        },
        {
          model: User,
          as: 'members',
          attributes: ['id', 'email', 'fullname'],
          through: { attributes: [] },
          include: [{
            model: Role,
            attributes: ['id', 'name']
          }]
        },
        {
          model: Team,
          as: 'teams',
          attributes: ['id', 'name'],
          through: { attributes: [] }
        }
      ]
    });

    // Send notifications to all added members (excluding project lead who created it)
    const actorId = req.currentUser?.id || projectLeadId;
    const membersToNotify = projectWithRelations.members?.filter(
      member => member.id !== actorId
    ) || [];

    if (membersToNotify.length > 0) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
      await createNotifications('project_added', {
        actorId,
        recipients: membersToNotify,
        metadata: {
          projectName: project.name,
          projectKey: project.key,
          actorName: req.currentUser?.fullname || req.currentUser?.email || 'Someone',
          projectUrl: `${frontendUrl}/projects/${project.key}/boards/${project.id}`,
        }
      });
    }

    sendSuccess(res, projectWithRelations, "Project created successfully", 201);
  } catch (error) {
    // Rollback transaction on error
    await transaction.rollback();
    console.error("Create project error:", error);
    sendError(res, "Failed to create project", 500, error);
  }
};

// Get all projects
exports.getAllProjects = asyncHandler(async (req, res) => {
  const pagination = parsePagination(req.query);

  const { count, rows: projects } = await Project.findAndCountAll({
    limit: pagination.limit,
    offset: pagination.offset,
    include: [
      {
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'email', 'fullname'],
        through: { attributes: [] },
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      },
      {
        model: Team,
        as: 'teams',
        attributes: ['id', 'name'],
        through: { attributes: [] }
      }
    ],
    order: [["createdAt", "DESC"]]
  });

  sendPaginatedResponse(res, projects, count, pagination, "Projects fetched successfully");
});

// Get project by ID
exports.getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const project = await Project.findByPk(id, {
    include: [
      {
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{ model: Role, attributes: ['id', 'name'] }]
      },
      {
        model: User,
        as: 'members',
        attributes: ['id', 'email', 'fullname'],
        through: { attributes: [] },
        include: [{ model: Role, attributes: ['id', 'name'] }]
      },
      {
        model: Team,
        as: 'teams',
        attributes: ['id', 'name'],
        through: { attributes: [] },
        include: [{
          model: User,
          as: 'members',
          attributes: ['id', 'email', 'fullname'],
          through: { attributes: [] },
          include: [{ model: Role, attributes: ['id', 'name'] }]
        }]
      }
    ]
  });

  if (!project) {
    return sendNotFound(res, "Project");
  }

  // helper to convert sequelize instance to plain object
  const toPlain = (instance) => {
    if (!instance) return null;
    return typeof instance.get === 'function' ? instance.get({ plain: true }) : instance;
  };

  // Build teams array with their members
  const teamsResponse = (project.teams || []).map(t => {
    const plain = toPlain(t);
    return {
      id: plain.id,
      name: plain.name,
      members: (plain.members || []).map(m => ({
        id: m.id,
        email: m.email,
        fullname: m.fullname,
        roles: (m.Roles || []).map(r => ({ id: r.id, name: r.name }))
      }))
    };
  });

  // Collect team member ids
  const teamMemberIds = new Set();
  teamsResponse.forEach(t => t.members.forEach(m => teamMemberIds.add(m.id)));

  // Members array -> only explicitly added users (not those coming from teams)
  const directMembers = (project.members || [])
    .filter(m => !teamMemberIds.has(m.id))
    .map(m => {
      const plain = toPlain(m);
      return {
        id: plain.id,
        email: plain.email,
        fullname: plain.fullname,
        roles: (plain.Roles || []).map(r => ({ id: r.id, name: r.name }))
      };
    });

  // Build deduplicated assignedMembers (include project lead)
  const assignedMap = new Map();
  const leadPlain = toPlain(project.projectLead);
  if (leadPlain) assignedMap.set(leadPlain.id, { ...leadPlain, isProjectLead: true });

  // add team members
  teamsResponse.forEach(t => {
    t.members.forEach(m => {
      const existing = assignedMap.get(m.id);
      assignedMap.set(m.id, { ...m, isProjectLead: existing ? existing.isProjectLead : false, fromTeam: true });
    });
  });

  // add direct members
  directMembers.forEach(m => {
    const existing = assignedMap.get(m.id);
    assignedMap.set(m.id, { ...m, isProjectLead: existing ? existing.isProjectLead : false, fromTeam: existing ? existing.fromTeam : false, explicitlyAdded: true });
  });

  const assignedMembers = Array.from(assignedMap.values());

  // Return project plus computed arrays
  sendSuccess(res, {
    project: project,     
    teams: teamsResponse,
    members: directMembers, 
    assignedMembers
  }, "Project fetched successfully");
});


// Add custom status to project
exports.addCustomStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { name } = req.body;

    if (!id || !name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Project ID and name are required"
      });
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Get the highest order value and add 1
    const maxOrderStatus = await ProjectStatus.findOne({
      where: { projectId: id },
      order: [['order', 'DESC']]
    });
    const order = maxOrderStatus ? maxOrderStatus.order + 1 : 0;

    const newStatus = await ProjectStatus.create({
      projectId: id,
      name,
      order,
      isDefault: false,
      isDeletable: true
    });

    res.json({
      success: true,
      message: "Custom status added successfully",
      data: newStatus
    });
  } catch (error) {
    console.error("Add custom status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to add custom status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all project statuses
exports.getProjectStatuses = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required"
      });
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // Get all statuses for this project, ordered by order field
    const statuses = await ProjectStatus.findAll({
      where: { projectId: id },
      order: [['order', 'ASC']]
    });

    res.json({
      success: true,
      data: statuses
    });
  } catch (error) {
    console.error("Get project statuses error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch project statuses",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Update custom status
exports.updateCustomStatus = async (req, res) => {
  try {
    const { id, statusId } = req.params;
    const { name } = req.body;

    if (!id || !statusId) {
      return res.status(400).json({
        success: false,
        message: "Project ID and status ID are required"
      });
    }

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        message: "Status name is required"
      });
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const statusToUpdate = await ProjectStatus.findOne({
      where: { id: statusId, projectId: id }
    });

    if (!statusToUpdate) {
      return res.status(404).json({
        success: false,
        message: "Status not found"
      });
    }

    // Update the status name
    await statusToUpdate.update({
      name: name.trim()
    });

    // Reload the status to ensure we have the latest data
    await statusToUpdate.reload();

    res.json({
      success: true,
      message: "Status updated successfully",
      data: statusToUpdate
    });
  } catch (error) {
    console.error("Update custom status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Delete custom status from project
exports.deleteCustomStatus = async (req, res) => {
  const transaction = await sequelize.transaction();
  
  try {
    const { id, statusId } = req.params;

    if (!id || !statusId) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Project ID and status ID are required"
      });
    }

    const project = await Project.findByPk(id, { transaction });
    if (!project) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const statusToDelete = await ProjectStatus.findOne({
      where: { id: statusId, projectId: id },
      transaction
    });

    if (!statusToDelete) {
      await transaction.rollback();
      return res.status(404).json({
        success: false,
        message: "Status not found"
      });
    }

    // Check if it's a default status or not deletable
    if (!statusToDelete.isDeletable || statusToDelete.isDefault) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "Cannot delete default statuses"
      });
    }

    // Get the default status (first default status) to reassign tasks
    const defaultStatus = await ProjectStatus.findOne({
      where: { projectId: id, isDefault: true },
      order: [['order', 'ASC']],
      transaction
    });

    if (!defaultStatus) {
      await transaction.rollback();
      return res.status(400).json({
        success: false,
        message: "No default status found. Cannot delete status."
      });
    }

    // Update all tasks with this status to the default status (within transaction)
    await Task.update(
      { statusId: defaultStatus.id },
      { where: { projectId: id, statusId: statusId }, transaction }
    );

    // Delete the status (within transaction)
    await statusToDelete.destroy({ transaction });

    // Commit transaction
    await transaction.commit();

    res.json({
      success: true,
      message: "Custom status deleted successfully"
    });
  } catch (error) {
    // Rollback transaction on error
    await transaction.rollback();
    console.error("Delete custom status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete custom status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Move status left or right (update order)
exports.moveStatus = async (req, res) => {
  try {
    console.log("Move status endpoint hit", req.params, req.body);
    const { id, statusId } = req.params;
    const { direction } = req.body; // 'left' or 'right'

    if (!id || !statusId) {
      return res.status(400).json({
        success: false,
        message: "Project ID and status ID are required"
      });
    }

    if (!direction || !['left', 'right'].includes(direction)) {
      return res.status(400).json({
        success: false,
        message: "Direction must be 'left' or 'right'"
      });
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const currentStatus = await ProjectStatus.findOne({
      where: { id: statusId, projectId: id }
    });

    if (!currentStatus) {
      return res.status(404).json({
        success: false,
        message: "Status not found"
      });
    }

    const currentOrder = currentStatus.order;
    const targetOrder = direction === 'right' ? currentOrder + 1 : currentOrder - 1;

    // Find the status at the target position
    const targetStatus = await ProjectStatus.findOne({
      where: { 
        projectId: id,
        order: targetOrder
      }
    });

    if (!targetStatus) {
      return res.status(400).json({
        success: false,
        message: `Cannot move status ${direction}. No status found at target position.`
      });
    }

    // Swap the orders
    await currentStatus.update({ order: targetOrder });
    await targetStatus.update({ order: currentOrder });

    // Get all statuses sorted by order
    const allStatuses = await ProjectStatus.findAll({
      where: { projectId: id },
      order: [['order', 'ASC']]
    });

    res.json({
      success: true,
      message: `Status moved ${direction} successfully`,
      data: allStatuses
    });
  } catch (error) {
    console.error("Move status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to move status",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Add members to a project
exports.addProjectMembers = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { userIds } = req.body;

  if (!userIds || !Array.isArray(userIds) || userIds.length === 0) {
    return sendError(res, "User IDs array is required", 400);
  }

  const project = await Project.findByPk(id);
  if (!project) {
    return sendNotFound(res, "Project");
  }

  const users = await User.findAll({
    where: { id: userIds }
  });

  if (users.length !== userIds.length) {
    return sendError(res, "One or more user IDs are invalid", 400);
  }

  // Check for existing memberships in ProjectUser
  const existingMemberships = await ProjectUser.findAll({
    where: {
      projectId: id,
      userId: userIds
    }
  });

  const existingUserIds = existingMemberships.map(m => m.userId);
  const newUserIds = userIds.filter(userId => !existingUserIds.includes(userId));

  if (newUserIds.length === 0) {
    return sendError(res, "All users are already members of this project", 400);
  }

  // Add new members
  await ProjectUser.bulkCreate(
    newUserIds.map(userId => ({
      projectId: id,
      userId
    }))
  );

  // Fetch updated project including members (alias 'members' per models/index.js)
  const updatedProject = await Project.findByPk(id, {
    include: [
      {
        model: User,
        as: "members",
        attributes: ["id", "fullname", "email"],
        through: { attributes: [] }
      },
      {
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname']
      }
    ]
  });

  // Send notifications to newly added members
  const newMembers = await User.findAll({
    where: { id: newUserIds },
    attributes: ['id', 'email', 'fullname']
  });

  if (newMembers.length > 0) {
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3001';
    const actorId = req.currentUser?.id;
    
    console.log(`[Project Members] Sending notifications to ${newMembers.length} new members`);
    console.log(`[Project Members] Members:`, newMembers.map(m => ({ id: m.id, email: m.email, fullname: m.fullname })));
    
    try {
      await createNotifications('project_added', {
        actorId,
        recipients: newMembers,
        metadata: {
          projectName: updatedProject.name,
          projectKey: updatedProject.key,
          actorName: req.currentUser?.fullname || req.currentUser?.email || 'Someone',
          projectUrl: `${frontendUrl}/projects/${updatedProject.key}/boards/${updatedProject.id}`,
        }
      });
      console.log(`[Project Members] Notifications queued successfully`);
    } catch (error) {
      console.error(`[Project Members] Failed to send notifications:`, error);
    }
  }

  sendSuccess(res, updatedProject, "Users added to project successfully");
});


