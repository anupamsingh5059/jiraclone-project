const { Task, Project, User, ProjectStatus } = require("../models");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler, findResourceOr404 } = require("../utils/resourceHelpers");
const { processUploadedFiles, extractFilesFromRequest } = require("../utils/uploadUtils");
const { queueEmail } = require("../services/email/emailService");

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

    // Process uploaded files using the reusable utility
    const files = extractFilesFromRequest(req);
    let attachments = [];

    if (files.length > 0) {
      console.log("Files received:", files.length);
      console.log("Files details:", files.map(f => ({ name: f.originalname, size: f.size, mimetype: f.mimetype })));

      // Get project key for file naming
      const projectKey = project.key || "";

      // Process files - no image validation for task attachments (allow all file types)
      attachments = await processUploadedFiles(files, {
        req,
        projectKey,
        validateImagesOnly: false, // Allow all file types for task attachments
      });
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

    // Send email notification (non-blocking)
    try {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const recipient = taskWithRelations.assignee || taskWithRelations.createdBy;
      const isAssignee = !!taskWithRelations.assignee;
      
      if (recipient && recipient.email) {
        await queueEmail({
          to: recipient.email,
          type: "TASK_CREATED",
          data: {
            taskSummary: taskWithRelations.summary,
            taskDescription: taskWithRelations.description,
            projectName: taskWithRelations.project?.name,
            projectKey: taskWithRelations.project?.key,
            priority: taskWithRelations.priority,
            statusName: taskWithRelations.status?.name,
            dueDate: taskWithRelations.dueDate,
            createdByName: taskWithRelations.createdBy?.fullname,
            recipientName: recipient.fullname,
            isAssignee,
            taskUrl: `${frontendUrl}/projects/${taskWithRelations.project?.key}/boards/${taskWithRelations.id}`,
          },
        });
      }
    } catch (emailError) {
      console.error("Failed to send task created email:", emailError);
      // Don't fail task creation if email fails
    }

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

    const task = await Task.findByPk(id, {
      include: [
        {
          model: ProjectStatus,
          as: 'status',
          attributes: ['id', 'name', 'order']
        }
      ]
    });
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    // Store old status for email notification
    const oldStatusId = task.statusId;
    const oldStatusName = task.status?.name;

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

    // Send email notification if status changed (non-blocking)
    if (updateData.statusId && oldStatusId !== updateData.statusId) {
      try {
        const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
        const recipient = updatedTask.assignee || updatedTask.createdBy;
        const isAssignee = !!updatedTask.assignee;
        const currentUser = req.currentUser;
        
        if (recipient && recipient.email) {
          await queueEmail({
            to: recipient.email,
            type: "TASK_STATUS_CHANGED",
            data: {
              taskSummary: updatedTask.summary,
              projectName: updatedTask.project?.name,
              projectKey: updatedTask.project?.key,
              oldStatusName,
              newStatusName: updatedTask.status?.name,
              updatedByName: currentUser?.fullname || currentUser?.email || "System",
              recipientName: recipient.fullname,
              isAssignee,
              taskUrl: `${frontendUrl}/browser/${updatedTask.id}`,
            },
          });
        }
      } catch (emailError) {
        console.error("Failed to send status changed email:", emailError);
        // Don't fail task update if email fails
      }
    }

    sendSuccess(res, updatedTask, "Task updated successfully");
  } catch (error) {
    console.error("Update task error:", error);
    sendError(res, "Failed to update task", 500, error);
  }
};

// Delete task
exports.deleteTask = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { sequelize } = require("../models");

  // Fetch task with relations before deletion for email notification
  const task = await Task.findByPk(id, {
    include: [
      {
        model: Project,
        as: 'project',
        attributes: ['id', 'name', 'key']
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

  // Use a transaction to ensure atomicity
  const transaction = await sequelize.transaction();

  try {
    // Delete all comments for this task
    // First, set parentCommentId to NULL for all comments to break the self-referential constraint
    await sequelize.query(
      `UPDATE comments SET "parentCommentId" = NULL WHERE "taskId" = :taskId`,
      {
        replacements: { taskId: id },
        type: sequelize.QueryTypes.UPDATE,
        transaction
      }
    );

    // Now delete all comments for this task
    await sequelize.query(
      `DELETE FROM comments WHERE "taskId" = :taskId`,
      {
        replacements: { taskId: id },
        type: sequelize.QueryTypes.DELETE,
        transaction
      }
    );

    // Store task data for email notification before deletion
    const taskData = {
      summary: task.summary,
      projectName: task.project?.name,
      projectKey: task.project?.key,
      assignee: task.assignee,
      createdBy: task.createdBy,
    };

    // Now delete the task
    await task.destroy({ transaction });

    // Commit the transaction
    await transaction.commit();

    // Send email notification (non-blocking)
    try {
      const recipient = taskData.assignee || taskData.createdBy;
      const wasAssignedToYou = !!taskData.assignee;
      const currentUser = req.currentUser;
      
      if (recipient && recipient.email) {
        await queueEmail({
          to: recipient.email,
          type: "TASK_DELETED",
          data: {
            taskSummary: taskData.summary,
            projectName: taskData.projectName,
            projectKey: taskData.projectKey,
            deletedByName: currentUser?.fullname || currentUser?.email || "System",
            recipientName: recipient.fullname,
            wasAssignedToYou,
          },
        });
      }
    } catch (emailError) {
      console.error("Failed to send task deleted email:", emailError);
      // Don't fail task deletion if email fails
    }

    sendSuccess(res, null, "Task deleted successfully");
  } catch (error) {
    // Rollback the transaction on error
    await transaction.rollback();
    console.error("Error deleting task:", error);
    throw error;
  }
});

