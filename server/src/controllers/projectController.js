const { Project, User, Role, ProjectStatus, Task } = require("../models");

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
  try {
    const { name, category, projectLeadId, status } = req.body;

    // Validate required fields
    if (!name || !projectLeadId) {
      return res.status(400).json({
        success: false,
        message: "Name and project lead are required"
      });
    }

    // Generate unique project key from name
    const key = await generateUniqueProjectKey(name);
    if (!key) {
      return res.status(400).json({
        success: false,
        message: "Unable to generate project key from name"
      });
    }

    // Verify project lead exists
    const projectLead = await User.findByPk(projectLeadId);
    if (!projectLead) {
      return res.status(404).json({
        success: false,
        message: "Project lead not found"
      });
    }

    // Create project
    const project = await Project.create({
      key,
      name,
      category: category || null,
      projectLeadId,
      status: status || 'Active',
    });

    // Create default statuses for this project
    const defaultStatuses = getDefaultStatuses();
    for (const statusData of defaultStatuses) {
      await ProjectStatus.create({
        ...statusData,
        projectId: project.id
      });
    }

    // Fetch project with project lead details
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

    res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: projectWithLead
    });
  } catch (error) {
    console.error("Create project error:", error);

    res.status(500).json({
      success: false,
      message: "Failed to create project",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all projects
exports.getAllProjects = async (req, res) => {
  try {
    const offset = Number.parseInt(req.query.offset) || 0;
    const limit = Number.parseInt(req.query.limit) || 10;
    const page = Math.floor(offset / limit) + 1;

    const { count, rows: projects } = await Project.findAndCountAll({
      limit,
      offset,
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

    res.json({
      success: true,
      data: projects,
      pagination: {
        page,
        limit,
        offset,
        total: count,
        pages: Math.ceil(count / limit),
      },
    });
  } catch (error) {
    console.error("Get all projects error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch projects",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get project by ID
exports.getProjectById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required"
      });
    }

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
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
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

    res.json({
      success: true,
      data: project
    });
  } catch (error) {
    console.error("Get project by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch project",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// // Generate a unique key from status name
// const generateUniqueStatusKey = async (name, projectId) => {
//   // Generate base key from name (lowercase, replace spaces with hyphens, remove special chars)
//   let baseKey = name.toLowerCase().trim().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, "");
  
//   // If base key is empty, use a default
//   if (!baseKey) {
//     baseKey = "status";
//   }

//   // Check if key exists and generate unique variant if needed
//   let key = baseKey;
//   let counter = 1;
//   const maxAttempts = 1000;
  
//   while (counter <= maxAttempts) {
//     const existingStatus = await ProjectStatus.findOne({
//       where: { projectId, key }
//     });
    
//     if (!existingStatus) {
//       return key;
//     }
    
//     // Key exists, try with counter suffix
//     key = `${baseKey}-${counter}`;
//     counter++;
//   }
  
//   // Fallback to timestamp-based key if max attempts reached
//   return `${baseKey}-${Date.now()}`;
// };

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
  try {
    const { id, statusId } = req.params;

    if (!id || !statusId) {
      return res.status(400).json({
        success: false,
        message: "Project ID and status ID are required"
      });
    }

    const project = await Project.findByPk(id);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const statusToDelete = await ProjectStatus.findOne({
      where: { id: statusId, projectId: id }
    });

    if (!statusToDelete) {
      return res.status(404).json({
        success: false,
        message: "Status not found"
      });
    }

    // Check if it's a default status or not deletable
    if (!statusToDelete.isDeletable || statusToDelete.isDefault) {
      return res.status(400).json({
        success: false,
        message: "Cannot delete default statuses"
      });
    }

    // Get the default status (first default status) to reassign tasks
    const defaultStatus = await ProjectStatus.findOne({
      where: { projectId: id, isDefault: true },
      order: [['order', 'ASC']]
    });

    if (!defaultStatus) {
      return res.status(400).json({
        success: false,
        message: "No default status found. Cannot delete status."
      });
    }

    // Update all tasks with this status to the default status
    await Task.update(
      { statusId: defaultStatus.id },
      { where: { projectId: id, statusId: statusId } }
    );

    // Delete the status
    await statusToDelete.destroy();

    res.json({
      success: true,
      message: "Custom status deleted successfully"
    });
  } catch (error) {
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


