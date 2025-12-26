// Email template renderer
const renderEmailTemplate = (type, data) => {
  let subject = "";
  let html = "";

  switch (type) {
    case "SIGNUP":
      subject = "Welcome to Jira Clone!";
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Welcome to Jira Clone!</h1>
            </div>
            <div class="content">
              <p>Hi ${data.fullname || "there"},</p>
              <p>Thank you for signing up! Your account has been successfully created.</p>
              <p>You can now start managing your projects and tasks with ease.</p>
              <p>If you have any questions, feel free to reach out to our support team.</p>
              <p>Best regards,<br>The Jira Clone Team</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      break;

    case "TASK_CREATED":
      subject = `New Task Created: ${data.taskSummary || "Task"}`;
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .task-info { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #667eea; }
            .task-info p { margin: 5px 0; }
            .label { font-weight: bold; color: #555; }
            .button { display: inline-block; padding: 12px 30px; background: #667eea; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>New Task Created</h1>
            </div>
            <div class="content">
              <p>Hi ${data.recipientName || "there"},</p>
              <p>A new task has been created${data.isAssignee ? " and assigned to you" : ""}.</p>
              <div class="task-info">
                <p><span class="label">Task:</span> ${data.taskSummary || "N/A"}</p>
                <p><span class="label">Project:</span> ${data.projectName || "N/A"} (${data.projectKey || "N/A"})</p>
                ${data.taskDescription ? `<p><span class="label">Description:</span> ${data.taskDescription}</p>` : ""}
                <p><span class="label">Priority:</span> ${data.priority || "Medium"}</p>
                <p><span class="label">Status:</span> ${data.statusName || "N/A"}</p>
                ${data.dueDate ? `<p><span class="label">Due Date:</span> ${new Date(data.dueDate).toLocaleDateString()}</p>` : ""}
                <p><span class="label">Created by:</span> ${data.createdByName || "N/A"}</p>
              </div>
              ${data.taskUrl ? `<a href="${data.taskUrl}" class="button">View Task</a>` : ""}
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      break;

    case "TASK_DELETED":
      subject = `Task Deleted: ${data.taskSummary || "Task"}`;
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #e74c3c 0%, #c0392b 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .task-info { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #e74c3c; }
            .task-info p { margin: 5px 0; }
            .label { font-weight: bold; color: #555; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Task Deleted</h1>
            </div>
            <div class="content">
              <p>Hi ${data.recipientName || "there"},</p>
              <p>A task${data.wasAssignedToYou ? " that was assigned to you" : ""} has been deleted.</p>
              <div class="task-info">
                <p><span class="label">Task:</span> ${data.taskSummary || "N/A"}</p>
                <p><span class="label">Project:</span> ${data.projectName || "N/A"} (${data.projectKey || "N/A"})</p>
                <p><span class="label">Deleted by:</span> ${data.deletedByName || "N/A"}</p>
              </div>
              <p>If you have any questions about this deletion, please contact your project administrator.</p>
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      break;

    case "TASK_STATUS_CHANGED":
      subject = `Task Status Updated: ${data.taskSummary || "Task"}`;
      html = `
        <!DOCTYPE html>
        <html>
        <head>
          <meta charset="utf-8">
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: linear-gradient(135deg, #3498db 0%, #2980b9 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }
            .content { background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }
            .task-info { background: white; padding: 20px; border-radius: 5px; margin: 20px 0; border-left: 4px solid #3498db; }
            .task-info p { margin: 5px 0; }
            .label { font-weight: bold; color: #555; }
            .status-change { background: #e8f4f8; padding: 15px; border-radius: 5px; margin: 15px 0; text-align: center; }
            .status-change .old-status { color: #7f8c8d; text-decoration: line-through; }
            .status-change .new-status { color: #2980b9; font-weight: bold; font-size: 1.1em; }
            .button { display: inline-block; padding: 12px 30px; background: #3498db; color: white; text-decoration: none; border-radius: 5px; margin-top: 20px; }
            .footer { text-align: center; margin-top: 20px; color: #666; font-size: 12px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>Task Status Updated</h1>
            </div>
            <div class="content">
              <p>Hi ${data.recipientName || "there"},</p>
              <p>The status of a task${data.isAssignee ? " assigned to you" : ""} has been updated.</p>
              <div class="task-info">
                <p><span class="label">Task:</span> ${data.taskSummary || "N/A"}</p>
                <p><span class="label">Project:</span> ${data.projectName || "N/A"} (${data.projectKey || "N/A"})</p>
                <div class="status-change">
                  <p>Status changed from:</p>
                  <p class="old-status">${data.oldStatusName || "N/A"}</p>
                  <p>to:</p>
                  <p class="new-status">${data.newStatusName || "N/A"}</p>
                </div>
                <p><span class="label">Updated by:</span> ${data.updatedByName || "N/A"}</p>
              </div>
              ${data.taskUrl ? `<a href="${data.taskUrl}" class="button">View Task</a>` : ""}
            </div>
            <div class="footer">
              <p>This is an automated email. Please do not reply.</p>
            </div>
          </div>
        </body>
        </html>
      `;
      break;

    default:
      subject = "Notification from Jira Clone";
      html = `<p>You have a new notification.</p>`;
  }

  return { subject, html };
};

module.exports = { renderEmailTemplate };

