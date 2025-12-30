exports.templateMap = {
  SIGNUP: {
    template: "signup.hbs",
    subject: () => "Welcome to Jira Clone 🎉",
  },

  TASK_CREATED: {
    template: "task-created.hbs",
    subject: (d) => `New Task Created: ${d.taskSummary || 'Untitled'}`,
  },

  TASK_ASSIGNED: {
    template: "task-assigned.hbs",
    subject: (d) => `Task Assigned: ${d.taskSummary || 'Untitled'}`,
  },

  TASK_STATUS_CHANGED: {
    template: "task-status.hbs",
    subject: (d) => `Status Updated: ${d.taskSummary || 'Untitled'}`,
  },

  COMMENT_ADDED: {
    template: "comment-added.hbs",
    subject: (d) => `New Comment on: ${d.taskSummary || 'Task'}`,
  },

  PROJECT_ADDED: {
    template: "project-added.hbs",
    subject: (d) => `Added to Project: ${d.projectName || 'Project'}`,
  },

  TEAM_ADDED: {
    template: "team-added.hbs",
    subject: (d) => `Added to Team: ${d.teamName || 'Team'}`,
  },
};
