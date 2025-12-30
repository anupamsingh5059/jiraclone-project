const { Comments, User, Task, Project } = require("../models");
const { createNotifications } = require("../services/notifications/notificationService");

// Create a new comment
exports.createComment = async (req, res) => {
  try {
    const { taskId, content, parentCommentId, reference } = req.body;
    const userId = req.currentUser?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    if (!taskId) {
      return res.status(400).json({
        success: false,
        message: "Task ID is required"
      });
    }

    // Verify task exists with relations
    const task = await Task.findByPk(taskId, {
      include: [
        {
          model: User,
          as: 'assignee',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: User,
          as: 'createdBy',
          attributes: ['id', 'email', 'fullname'],
          required: false
        },
        {
          model: Project,
          as: 'project',
          attributes: ['id', 'key', 'name'],
          required: false
        }
      ]
    });

    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    // If replying to a comment, verify parent comment exists and belongs to same task
    if (parentCommentId) {
      const parentComment = await Comments.findByPk(parentCommentId);
      if (!parentComment) {
        return res.status(404).json({
          success: false,
          message: "Parent comment not found"
        });
      }
      if (parentComment.taskId !== taskId) {
        return res.status(400).json({
          success: false,
          message: "Parent comment does not belong to this task"
        });
      }
    }

    // Validate reference array (user IDs)
    let referenceArray = [];
    if (reference && Array.isArray(reference)) {
      // Verify all referenced users exist
      const users = await User.findAll({
        where: { id: reference },
        attributes: ['id']
      });
      referenceArray = users.map(u => u.id);
    }

    // Create comment
    const comment = await Comments.create({
      projectId: task.projectId,
      taskId,
      userId,
      parentCommentId: parentCommentId || null,
      content: content || null,
      reference: referenceArray,
      likes: []
    });

    // Collect recipients for notifications
    const recipients = new Set();

    // 1. Always notify current assignee (if exists & not the commenter)
    if (task.assignee && task.assignee.id !== userId) {
      recipients.add(task.assignee);
    }

    // 2. Notify creator/reporter (if not commenter)
    if (task.createdBy && task.createdBy.id !== userId) {
      recipients.add(task.createdBy);
    }

    // 3. Mentioned users (@) – from reference array
    if (referenceArray.length > 0) {
      const mentioned = await User.findAll({
        where: { id: referenceArray },
        attributes: ['id', 'email', 'fullname']
      });
      mentioned.forEach(u => {
        if (u.id !== userId) {
          recipients.add(u);
        }
      });
    }

    // 4. If replying to a comment, notify the parent comment author
    if (parentCommentId) {
      const parentComment = await Comments.findByPk(parentCommentId, {
        include: [{
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'fullname']
        }]
      });
      if (parentComment && parentComment.user && parentComment.user.id !== userId) {
        recipients.add(parentComment.user);
      }
    }

    // Send notifications
    if (recipients.size > 0) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      await createNotifications('comment_added', {
        taskId,
        actorId: userId,
        recipients: Array.from(recipients),
        metadata: {
          summary: task.summary,
          commentSnippet: content ? (content.slice(0, 120) + (content.length > 120 ? '...' : '')) : '',
          actorName: req.currentUser.fullname || req.currentUser.email,
          projectKey: task.project?.key,
          taskUrl: `${frontendUrl}/browser/${taskId}`,
        }
      });
    }

    // Fetch comment with user details
    const commentWithUser = await Comments.findByPk(comment.id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    res.status(201).json({
      success: true,
      message: "Comment created successfully",
      data: commentWithUser
    });
  } catch (error) {
    console.error("Create comment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to create comment",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Get all comments for a task (with nested replies)
exports.getCommentsByTask = async (req, res) => {
  try {
    const { taskId } = req.params;

    if (!taskId) {
      return res.status(400).json({
        success: false,
        message: "Task ID is required"
      });
    }

    // Verify task exists
    const task = await Task.findByPk(taskId);
    if (!task) {
      return res.status(404).json({
        success: false,
        message: "Task not found"
      });
    }

    // Get all comments for this task
    const comments = await Comments.findAll({
      where: { 
        taskId
      },
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'fullname']
        }
      ],
      order: [['createdAt', 'ASC']]
    });

    // Organize comments into parent-child structure
    const commentMap = new Map();
    const rootComments = [];

    // First pass: create map of all comments
    comments.forEach(comment => {
      commentMap.set(comment.id, {
        ...comment.toJSON(),
        replies: []
      });
    });

    // Second pass: organize into tree structure
    comments.forEach(comment => {
      const commentData = commentMap.get(comment.id);
      if (comment.parentCommentId) {
        const parent = commentMap.get(comment.parentCommentId);
        if (parent) {
          parent.replies.push(commentData);
        }
      } else {
        rootComments.push(commentData);
      }
    });

    res.json({
      success: true,
      data: rootComments
    });
  } catch (error) {
    console.error("Get comments by task error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch comments",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Update a comment
exports.updateComment = async (req, res) => {
  try {
    const { id } = req.params;
    const { content, reference } = req.body;
    const userId = req.currentUser?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Comment ID is required"
      });
    }

    const comment = await Comments.findByPk(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    // Check if user owns the comment
    if (comment.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "You can only edit your own comments"
      });
    }
    // Validate reference array
    let referenceArray = comment.reference || [];
    if (reference && Array.isArray(reference)) {
      const users = await User.findAll({
        where: { id: reference },
        attributes: ['id']
      });
      referenceArray = users.map(u => u.id);
    }

    // Update comment
    await comment.update({
      content: content !== undefined ? content : comment.content,
      reference: referenceArray
    });

    // Fetch updated comment with user details
    const updatedComment = await Comments.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    res.json({
      success: true,
      message: "Comment updated successfully",
      data: updatedComment
    });
  } catch (error) {
    console.error("Update comment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update comment",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Delete a comment (hard delete from database)
exports.deleteComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.currentUser?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Comment ID is required"
      });
    }

    const comment = await Comments.findByPk(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    // Check if user owns the comment or is admin
    // For now, only allow owner to delete
    if (comment.userId !== userId) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own comments"
      });
    }

    // Hard delete from database
    await comment.destroy();

    res.json({
      success: true,
      message: "Comment deleted successfully"
    });
  } catch (error) {
    console.error("Delete comment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to delete comment",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

// Like/Unlike a comment
exports.toggleLikeComment = async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.currentUser?.id;

    if (!userId) {
      return res.status(401).json({
        success: false,
        message: "User not authenticated"
      });
    }

    if (!id) {
      return res.status(400).json({
        success: false,
        message: "Comment ID is required"
      });
    }

    const comment = await Comments.findByPk(id);
    if (!comment) {
      return res.status(404).json({
        success: false,
        message: "Comment not found"
      });
    }

    const likes = comment.likes || [];
    const isLiked = likes.includes(userId);

    let updatedLikes;
    if (isLiked) {
      // Unlike
      updatedLikes = likes.filter(likeId => likeId !== userId);
    } else {
      // Like
      updatedLikes = [...likes, userId];
    }

    await comment.update({ likes: updatedLikes });

    // Fetch updated comment
    const updatedComment = await Comments.findByPk(id, {
      include: [
        {
          model: User,
          as: 'user',
          attributes: ['id', 'email', 'fullname']
        }
      ]
    });

    res.json({
      success: true,
      message: isLiked ? "Comment unliked" : "Comment liked",
      data: updatedComment
    });
  } catch (error) {
    console.error("Toggle like comment error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to toggle like",
      error: process.env.NODE_ENV === "development" ? error.message : undefined
    });
  }
};

