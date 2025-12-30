const db = require('../../models');
const { queueEmail } = require('./emailService');

function generateTitle(eventType, metadata) {
  const titles = {
    task_created: `New Task: ${metadata.summary || 'Untitled'}`,
    task_assigned: `Task Assigned: ${metadata.summary || 'Untitled'}`,
    task_status_changed: `Status Updated: ${metadata.summary || 'Untitled'}`,
    comment_added: `New Comment on: ${metadata.summary || 'Task'}`,
    project_added: `Added to Project: ${metadata.projectName || 'Project'}`,
    team_added: `Added to Team: ${metadata.teamName || 'Team'}`,
  };
  return titles[eventType] || 'New Notification';
}

function generateBody(eventType, metadata) {
  const bodies = {
    task_created: `${metadata.actorName || 'Someone'} created a new task`,
    task_assigned: `${metadata.actorName || 'Someone'} assigned you to a task`,
    task_status_changed: `${metadata.actorName || 'Someone'} updated the task status`,
    comment_added: `${metadata.actorName || 'Someone'} commented on a task`,
    project_added: `${metadata.actorName || 'Someone'} added you to a project`,
    team_added: `${metadata.actorName || 'Someone'} added you to a team`,
  };
  return bodies[eventType] || 'You have a new notification';
}

function mapEventToEmailType(eventType) {
  const mapping = {
    task_created: 'TASK_CREATED',
    task_assigned: 'TASK_ASSIGNED',
    task_status_changed: 'TASK_STATUS_CHANGED',
    comment_added: 'COMMENT_ADDED',
    project_added: 'PROJECT_ADDED',
    team_added: 'TEAM_ADDED',
  };
  return mapping[eventType] || null;
}

async function createNotifications(eventType, {
  taskId = null,
  actorId,
  recipients,
  metadata = {},
  sendEmail = true
}) {
  console.log(`[Notification Service] ===== Creating Notifications =====`);
  console.log(`[Notification Service] Event Type: ${eventType}`);
  console.log(`[Notification Service] Task ID: ${taskId || 'N/A'}`);
  console.log(`[Notification Service] Actor ID: ${actorId || 'N/A'}`);
  console.log(`[Notification Service] Recipients Count: ${recipients?.length || 0}`);
  console.log(`[Notification Service] Task URL: ${metadata.taskUrl || 'N/A'}`);
  
  if (!recipients?.length) {
    console.log(`[Notification Service] ⚠️  No recipients provided - skipping notification creation`);
    return;
  }

  const records = recipients.map(user => ({
    type: eventType,
    recipient_id: user.id,
    actor_id: actorId,
    task_id: taskId,
    title: generateTitle(eventType, metadata),
    body: generateBody(eventType, metadata),
    link: eventType === 'task_assigned' && taskId ? `/browser/${taskId}` : null,
    metadata: { ...metadata, taskId },
    read: false
  }));

  await db.Notification.bulkCreate(records);

  if (sendEmail) {
    for (const user of recipients) {
      if (!user.email) {
        console.log(`[Notification Service] Skipping user ${user.id} - no email address`);
        continue;
      }

      const emailType = mapEventToEmailType(eventType);
      if (!emailType) {
        console.log(`[Notification Service] No email type mapping for event: ${eventType}`);
        continue;
      }

      try {
        console.log(`[Notification Service] ===== Queuing Email =====`);
        console.log(`[Notification Service] Recipient: ${user.email} (${user.fullname})`);
        console.log(`[Notification Service] Email Type: ${emailType}`);
        console.log(`[Notification Service] Task URL: ${metadata.taskUrl || 'N/A'}`);
        console.log(`[Notification Service] Task Summary: ${metadata.summary || 'N/A'}`);
        
        const emailData = {
          actorName: metadata.actorName || 'Someone',
          recipientName: user.fullname,
          taskSummary: metadata.summary,
          taskKey: metadata.taskKey,
          projectKey: metadata.projectKey,
          projectName: metadata.projectName,
          teamName: metadata.teamName,
          commentSnippet: metadata.commentSnippet || '',
          oldStatus: metadata.oldStatus,
          newStatus: metadata.newStatus,
          taskUrl: metadata.taskUrl,
          projectUrl: metadata.projectUrl,
          teamUrl: metadata.teamUrl,
        };
        
        console.log(`[Notification Service] Email data prepared:`, JSON.stringify(emailData, null, 2));
        
        const result = await queueEmail({
          to: user.email,
          type: emailType,
          data: emailData
        });
        
        console.log(`[Notification Service] ✅ Email queued successfully for ${user.email}`);
        console.log(`[Notification Service] Queue result:`, result);
        console.log(`[Notification Service] ===== Email Queued =====`);
      } catch (error) {
        console.error(`[Notification Service] ❌ Failed to queue email for ${user.email}:`, error);
        console.error(`[Notification Service] Error details:`, error.message, error.stack);
      }
    }
  }
}

module.exports = { createNotifications };