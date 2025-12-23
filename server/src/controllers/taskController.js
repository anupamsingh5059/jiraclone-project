const { Task, Project, User, ProjectStatus } = require("../models");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler, findResourceOr404 } = require("../utils/resourceHelpers");
const fs = require("fs");
const path = require("path");

// Create a new task
exports.createTask = async (req, res) => {
  try {
    const { projectId, workType, statusId, status, summary, description, dueDate, assigneeId, priority } = req.body;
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

    // Handle status: accept either statusId or status name
    let finalStatusId = statusId;
    if (!finalStatusId && status) {
      // If status name is provided, find the statusId by name
      const statusByName = await ProjectStatus.findOne({
        where: { projectId, name: status }
      });
      if (statusByName) {
        finalStatusId = statusByName.id;
      } else {
        return res.status(404).json({
          success: false,
          message: `Status "${status}" not found for this project`
        });
      }
    }
    
    // If statusId still not provided, get the first default status for this project
    if (!finalStatusId) {
      const defaultStatus = await ProjectStatus.findOne({
        where: { projectId, isDefault: true },
        order: [['order', 'ASC']]
      });
      if (!defaultStatus) {
        return res.status(400).json({
          success: false,
          message: "No default status found for this project. Please provide a statusId or status name."
        });
      }
      finalStatusId = defaultStatus.id;
    } else {
      // Verify statusId exists and belongs to this project
      const statusRecord = await ProjectStatus.findOne({
        where: { id: finalStatusId, projectId }
      });
      if (!statusRecord) {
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
    const attachments = [];

    // Handle both array format (upload.array/upload.any) and object format (upload.fields)
    let files = [];
    if (req.files) {
      if (Array.isArray(req.files)) {
        files = req.files;
      } else if (req.files.attachments) {
        files = Array.isArray(req.files.attachments) ? req.files.attachments : [req.files.attachments];
      }
    }

    console.log("Files received:", files.length);
    console.log("Files details:", files.map(f => ({ name: f.originalname, size: f.size, mimetype: f.mimetype })));

    if (files.length > 0) {
      if (!fs.existsSync("uploads")) {
        fs.mkdirSync("uploads");
      }

      for (const file of files) {
        const ext = path.extname(file.originalname);
        const fileName = `${Date.now()}-${Math.random()
          .toString(36)
          .slice(2)}${ext}`;

        fs.writeFileSync(
          path.join("uploads", fileName),
          file.buffer
        );

        // Generate full URL using request protocol and host (same as upload endpoint)
        const fileUrl = `${req.protocol}://${req.get("host")}/uploads/${fileName}`;

        attachments.push({
          url: fileUrl,
          path: `/uploads/${fileName}`, // Relative path
          originalName: file.originalname,
          filename: fileName,
          mimetype: file.mimetype,
          size: file.size,
          uploadedAt: new Date().toISOString()
        });
      }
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
          attributes: ['id', 'name', 'order']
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

    sendSuccess(res, taskWithRelations, "Task created successfully", 201);
  } catch (error) {
    console.error("Create task error:", error);
    sendError(res, "Failed to create task", 500, error);
  }
};

// Get all tasks for a project
exports.getTasksByProject = asyncHandler(async (req, res) => {
  const { projectId } = req.params;

  // Verify project exists
  const project = await findResourceOr404(res, Project, projectId, {}, "Project");
  if (!project) return; // Response already sent

  const tasks = await Task.findAll({
    where: { projectId },
    include: [
      {
        model: ProjectStatus,
        as: 'status',
        attributes: ['id', 'name', 'order']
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

  sendSuccess(res, tasks, "Tasks fetched successfully");
});

// Get task by ID
exports.getTaskById = asyncHandler(async (req, res) => {
  const { id } = req.params;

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
        attributes: ['id', 'name', 'order']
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
    return sendNotFound(res, "Task");
  }

  // Ensure attachments have full URLs if they only have relative paths
  if (task.attachments && Array.isArray(task.attachments)) {
    task.attachments = task.attachments.map(attachment => {
      // If URL is relative, convert to full URL
      if (attachment.url && attachment.url.startsWith('/')) {
        attachment.url = `${req.protocol}://${req.get("host")}${attachment.url}`;
      }
      // If only path exists, create full URL
      if (!attachment.url && attachment.path) {
        attachment.url = `${req.protocol}://${req.get("host")}${attachment.path}`;
      }
      return attachment;
    });
  }

  sendSuccess(res, task, "Task fetched successfully");
});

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
          attributes: ['id', 'name', 'order']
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

    sendSuccess(res, updatedTask, "Task updated successfully");
  } catch (error) {
    console.error("Update task error:", error);
    sendError(res, "Failed to update task", 500, error);
  }
};

// Delete task
exports.deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;

  const task = await findResourceOr404(res, Task, id, {}, "Task");
  if (!task) return; // Response already sent

  await task.destroy();

  sendSuccess(res, null, "Task deleted successfully");
});

