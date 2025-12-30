const { Task, Project, User, ProjectStatus } = require("../models");
const { sendError, sendNotFound, sendSuccess } = require("../utils/responseHelpers");
const { asyncHandler, findResourceOr404 } = require("../utils/resourceHelpers");
const { processUploadedFiles, extractFilesFromRequest } = require("../utils/uploadUtils");
const { queueEmail } = require("../services/notifications/emailService");
const { createNotifications } = require("../services/notifications/notificationService");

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


    // Collect recipients for notifications
    const recipients = [];

    // 1. Assignee (if any and not the creator)
    if (task.assigneeId && task.assigneeId !== createdById) {
      const assignee = await User.findByPk(task.assigneeId, { attributes: ['id', 'email', 'fullname'] });
      if (assignee) recipients.push(assignee);
    }

    // 2. Send notifications if there are recipients (in-app only, no email)
    if (recipients.length > 0) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      await createNotifications('task_created', {
        taskId: task.id,
        actorId: createdById,
        recipients,
        metadata: {
          summary: task.summary,
          taskKey: `${project.key}-${task.id}`,
          projectKey: project.key,
          projectName: project.name,
          actorName: req.currentUser?.fullname || req.currentUser?.email || 'Someone',
          taskUrl: `${frontendUrl}/browser/${task.id}`,
        },
        sendEmail: false
      });
    }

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

    // Store old values for notifications
    const oldStatusId = task.statusId;
    const oldStatusName = task.status?.name;
    const oldAssigneeId = task.assigneeId;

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

    // Normalize assigneeId - convert "unassigned" string to null
    if (updateData.assigneeId === "unassigned" || updateData.assigneeId === "") {
      updateData.assigneeId = null;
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

    // Handle notifications for status change and assignment
    const recipients = [];
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
    const currentUser = req.currentUser;

    // Notify about status change
    if (updateData.statusId && oldStatusId !== updateData.statusId) {
      if (updatedTask.assignee && updatedTask.assignee.id !== currentUser?.id) {
        recipients.push(updatedTask.assignee);
      } else if (updatedTask.createdBy && updatedTask.createdBy.id !== currentUser?.id) {
        recipients.push(updatedTask.createdBy);
      }

      if (recipients.length > 0) {
        await createNotifications('task_status_changed', {
          taskId: updatedTask.id,
          actorId: currentUser?.id,
          recipients,
          metadata: {
            summary: updatedTask.summary,
            taskKey: `${updatedTask.project?.key}-${updatedTask.id}`,
            projectKey: updatedTask.project?.key,
            projectName: updatedTask.project?.name,
            oldStatus: oldStatusName,
            newStatus: updatedTask.status?.name,
            actorName: currentUser?.fullname || currentUser?.email || 'Someone',
            taskUrl: `${frontendUrl}/browser/${updatedTask.id}`,
          }
        });
      }
    }

    // Notify about assignment change
    // Check both the normalized updateData and the actual updated task assigneeId
    const newAssigneeId = updateData.assigneeId !== undefined ? updateData.assigneeId : updatedTask.assigneeId;
    const normalizedOldAssigneeId = oldAssigneeId || null;
    const normalizedNewAssigneeId = newAssigneeId || null;
    
    console.log(`[Task Controller] ===== Assignment Change Check =====`);
    console.log(`[Task Controller] Old Assignee ID: ${normalizedOldAssigneeId || 'null'}`);
    console.log(`[Task Controller] New Assignee ID: ${normalizedNewAssigneeId || 'null'}`);
    console.log(`[Task Controller] Current User ID: ${currentUser?.id || 'null'}`);
    console.log(`[Task Controller] Task ID: ${updatedTask.id}`);
    console.log(`[Task Controller] Task Summary: ${updatedTask.summary}`);
    console.log(`[Task Controller] Task URL: ${frontendUrl}/browser/${updatedTask.id}`);
    
    if (normalizedOldAssigneeId !== normalizedNewAssigneeId) {
      console.log(`[Task Controller] ✅ Assignee changed - processing notifications for both old and new assignees`);
      
      const taskUrl = `${frontendUrl}/browser/${updatedTask.id}`;
      const metadata = {
        summary: updatedTask.summary,
        taskKey: `${updatedTask.project?.key}-${updatedTask.id}`,
        projectKey: updatedTask.project?.key,
        projectName: updatedTask.project?.name,
        actorName: currentUser?.fullname || currentUser?.email || 'Someone',
        taskUrl: taskUrl,
      };

      // Notify old assignee (if they exist and are different from current user and new assignee)
      if (normalizedOldAssigneeId && normalizedOldAssigneeId !== currentUser?.id && normalizedOldAssigneeId !== normalizedNewAssigneeId) {
        console.log(`[Task Controller] 📧 Preparing notification for OLD assignee: ${normalizedOldAssigneeId}`);
        try {
          const oldAssignee = await User.findByPk(normalizedOldAssigneeId, {
            attributes: ['id', 'email', 'fullname']
          });
          if (oldAssignee) {
            console.log(`[Task Controller] ✅ Found old assignee: ${oldAssignee.email} (${oldAssignee.fullname})`);
            await createNotifications('task_assigned', {
              taskId: updatedTask.id,
              actorId: currentUser?.id,
              recipients: [oldAssignee],
              metadata: {
                ...metadata,
                isReassignment: true,
                message: `You have been unassigned from this task and it has been reassigned to another user.`,
              }
            });
            console.log(`[Task Controller] ✅ Notification sent to old assignee: ${oldAssignee.email}`);
          } else {
            console.log(`[Task Controller] ⚠️  Old assignee not found: ${normalizedOldAssigneeId}`);
          }
        } catch (error) {
          console.error(`[Task Controller] ❌ Failed to notify old assignee:`, error);
        }
      } else {
        console.log(`[Task Controller] ⏭️  Skipping old assignee notification (oldAssigneeId: ${normalizedOldAssigneeId}, isCurrentUser: ${normalizedOldAssigneeId === currentUser?.id}, isNewAssignee: ${normalizedOldAssigneeId === normalizedNewAssigneeId})`);
      }

      // Notify new assignee (always notify, even if assigning to yourself)
      if (normalizedNewAssigneeId) {
        console.log(`[Task Controller] 📧 Preparing notification for NEW assignee: ${normalizedNewAssigneeId}`);
        try {
          const newAssignee = await User.findByPk(normalizedNewAssigneeId, {
            attributes: ['id', 'email', 'fullname']
          });
          if (newAssignee) {
            console.log(`[Task Controller] ✅ Found new assignee: ${newAssignee.email} (${newAssignee.fullname})`);
            const isSelfAssignment = normalizedNewAssigneeId === currentUser?.id;
            if (isSelfAssignment) {
              console.log(`[Task Controller] ℹ️  Self-assignment detected - will still send notification`);
            }
            await createNotifications('task_assigned', {
              taskId: updatedTask.id,
              actorId: currentUser?.id,
              recipients: [newAssignee],
              metadata: {
                ...metadata,
                isReassignment: !!normalizedOldAssigneeId,
                isSelfAssignment: isSelfAssignment,
                message: normalizedOldAssigneeId 
                  ? (isSelfAssignment ? `You have reassigned this task to yourself.` : `This task has been reassigned to you.`)
                  : (isSelfAssignment ? `You have assigned this task to yourself.` : `You have been assigned to this task.`),
              }
            });
            console.log(`[Task Controller] ✅ Notification sent to new assignee: ${newAssignee.email}`);
          } else {
            console.log(`[Task Controller] ⚠️  New assignee not found: ${normalizedNewAssigneeId}`);
          }
        } catch (error) {
          console.error(`[Task Controller] ❌ Failed to notify new assignee:`, error);
        }
      } else {
        console.log(`[Task Controller] ⏭️  Skipping new assignee notification (newAssigneeId is null)`);
      }
      
      console.log(`[Task Controller] ===== Assignment Change Complete =====`);
    } else {
      console.log(`[Task Controller] ⏭️  Assignee did not change - skipping notification`);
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

