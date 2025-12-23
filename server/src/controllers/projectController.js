const { Project, User, Role, ProjectStatus, Task, sequelize } = require("../models");
const { parsePagination, sendPaginatedResponse } = require("../utils/pagination");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler } = require("../utils/resourceHelpers");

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
    const { name, category, projectLeadId, status } = req.body;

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

    // Create project within transaction
    const project = await Project.create({
      key,
      name,
      category: category || null,
      projectLeadId,
      status: status || 'Active',
    }, { transaction });

    // Create default statuses for this project within transaction
    const defaultStatuses = getDefaultStatuses();
    for (const statusData of defaultStatuses) {
      await ProjectStatus.create({
        ...statusData,
        projectId: project.id
      }, { transaction });
    }

    // Commit transaction
    await transaction.commit();

    // Fetch project with project lead details (outside transaction)
    const projectWithLead = await Project.findByPk(project.id, {
      include: [{
        model: User,
        as: 'projectLead',
        attributes: ['id', 'email', 'fullname'],
        include: [{
          model: Role,
          attributes: ['id', 'name']
        }]
      }]
    });

    sendSuccess(res, projectWithLead, "Project created successfully", 201);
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
    include: [{
      model: User,
      as: 'projectLead',
      attributes: ['id', 'email', 'fullname'],
      include: [{
        model: Role,
        attributes: ['id', 'name']
      }]
    }],
    order: [["createdAt", "DESC"]]
  });

  sendPaginatedResponse(res, projects, count, pagination, "Projects fetched successfully");
});

// Get project by ID
exports.getProjectById = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const project = await Project.findByPk(id, {
    include: [{
      model: User,
      as: 'projectLead',
      attributes: ['id', 'email', 'fullname'],
      include: [{
        model: Role,
        attributes: ['id', 'name']
      }]
    }]
  });

  if (!project) {
    return sendNotFound(res, "Project");
  }

  // Ensure project has default statuses (for backward compatibility with existing projects)
  const existingStatuses = await ProjectStatus.findAll({
    where: { projectId: project.id }
  });
  
  if (existingStatuses.length === 0) {
    // Initialize with default statuses for existing projects without statuses
    const defaultStatuses = getDefaultStatuses();
    for (const statusData of defaultStatuses) {
      await ProjectStatus.create({
        ...statusData,
        projectId: project.id
      });
    }
  }

  sendSuccess(res, project, "Project fetched successfully");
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


