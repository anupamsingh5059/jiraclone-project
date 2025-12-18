const { Task, Project, User, ProjectStatus } = require("../models");

// Create a new task
exports.createTask = async (req, res) => {
  try {
    const { projectId, workType, statusId, summary, description, dueDate, assigneeId, priority } = req.body;
console.log("req.body", req.body);
    // Validate required fields
    if (!projectId || !summary) {
      return res.status(400).json({
        success: false,
        message: "Project ID and summary are required"
      });
    }

    // Get the current user from the request (set by auth middleware)
    const createdById = req.currentUser?.id;
    if (!createdById) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    // Verify project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    // If statusId not provided, get the first default status for this project
    let finalStatusId = statusId;
    if (!finalStatusId) {
      const defaultStatus = await ProjectStatus.findOne({
        where: { projectId, isDefault: true },
        order: [['order', 'ASC']]
      });
      if (!defaultStatus) {
        return res.status(400).json({
          success: false,
          message: "No default status found for this project. Please provide a statusId."
        });
      }
      finalStatusId = defaultStatus.id;
    } else {
      // Verify statusId exists and belongs to this project
      const status = await ProjectStatus.findOne({
        where: { id: finalStatusId, projectId }
      });
      if (!status) {
        return res.status(404).json({
          success: false,
          message: "Status not found or does not belong to this project"
        });
      }
    }

    // Verify assignee exists if provided
    if (assigneeId && assigneeId !== "unassigned") {
      const assignee = await User.findByPk(assigneeId);
      if (!assignee) {
        return res.status(404).json({
          success: false,
          message: "Assignee not found"
        });
      }
    }

    // Process uploaded files
    let attachments = [];
    if (req.files && req.files.length > 0) {
      attachments = req.files.map((file) => ({
        filename: file.filename,
        originalName: file.originalname,
        path: `/uploads/${file.filename}`,
        mimetype: file.mimetype,
        size: file.size,
        uploadedAt: new Date().toISOString(),
      }));
    }

    // Create task
    const task = await Task.create({
      projectId,
      statusId: finalStatusId,
      workType: workType || 'task',
      summary,
      description: description || null,
      dueDate: dueDate || null,
      assigneeId: assigneeId && assigneeId !== "unassigned" ? assigneeId : null,
      priority: priority || 'medium',
      createdById,
      attachments: attachments.length > 0 ? attachments : []
    });

    // Fetch task with related data
    const taskWithRelations = await Task.findByPk(task.id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'key']
        },
        {
          model: ProjectStatus,
          as: 'status',
          attributes: ['id', 'name', 'key', 'order']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: User,
          as: 'createdBy',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: "Task created successfully",
      data: taskWithRelations
    });
  } catch (error) {
    console.error("Create task error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create task",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all tasks for a project
exports.getTasksByProject = async (req, res) => {
  try {
    const { projectId } = req.params;

    if (!projectId) {
      return res.status(400).json({
        success: false,
        message: "Project ID is required"
      });
    }

    // Verify project exists
    const project = await Project.findByPk(projectId);
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    const tasks = await Task.findAll({ where: { projectId },
      include: [
        {
          model: ProjectStatus,
          as: 'status',
          attributes: ['id', 'name', 'key', 'order']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: User,
          as: 'createdBy',
          attributes: ['id', 'email', 'fullname']
        }
      ],
      order: [["createdAt", "DESC"]]
    });

    res.json({
      success: true,
      data: tasks
    });
  } catch (error) {
    console.error("Get tasks by project error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch tasks",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get task by ID
exports.getTaskById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Task ID is required"
      });
    }

    const task = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'key']
        },
        {
          model: ProjectStatus,
          as: 'status',
          attributes: ['id', 'name', 'key', 'order']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: User,
          as: 'createdBy',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    res.json({
      success: true,
      data: task
    });
  } catch (error) {
    console.error("Get task by ID error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch task",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Update task
exports.updateTask = async (req, res) => {
  try {
    const { id } = req.params;
    const updateData = req.body;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Task ID is required"
      });
    }

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    // If statusId is being updated, verify it exists and belongs to the project
    if (updateData.statusId) {
      const status = await ProjectStatus.findOne({
        where: { id: updateData.statusId, projectId: task.projectId }
      });
      if (!status) {
        return res.status(404).json({
          success: false,
          message: "Status not found or does not belong to this project"
        });
      }
    }

    // Update task
    await task.update(updateData);

    // Fetch updated task with relations
    const updatedTask = await Task.findByPk(id, {
      include: [
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'name', 'key']
        },
        {
          model: ProjectStatus,
          as: 'status',
          attributes: ['id', 'name', 'key', 'order']
        },
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: User,
          as: 'createdBy',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    res.json({
      success: true,
      message: "Task updated successfully",
      data: updatedTask
    });
  } catch (error) {
    console.error("Update task error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update task",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Delete task
exports.deleteTask = async (req, res) => {
  try {
    const { id } = req.params;

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Task ID is required"
      });
    }

    const task = await Task.findByPk(id);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    await task.destroy();

    res.json({
      success: true,
      message: "Task deleted successfully"
    });
  } catch (error) {
    console.error("Delete task error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete task",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

