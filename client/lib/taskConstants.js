export const TASK_PRIORITIES = {
  high: { label: "High", color: "destructive", value: "high" },
  medium: { label: "Medium", color: "warning", value: "medium" },
  low: { label: "Low", color: "info", value: "low" },
};

export const TASK_STATUSES = {
  todo: { id: "todo", title: "To Do", color: "#6B7280", className: "bg-gray-100 text-gray-800" },
  inprogress: {
    id: "inprogress",
    title: "In Progress",
    color: "#3B82F6",
    className: "bg-blue-100 text-blue-800",
  },
  inreview: {
    id: "inreview",
    title: "In Review",
    color: "#F59E0B",
    className: "bg-yellow-100 text-yellow-800",
  },
  done: { id: "done", title: "Done", color: "#10B981", className: "bg-green-100 text-green-800" },
};

export const TASK_WORK_TYPES = {
  task: { label: "Task", icon: "📋", value: "task" },
  bug: { label: "Bug", icon: "🐛", value: "bug" },
  story: { label: "Story", icon: "📖", value: "story" },
  epic: { label: "Epic", icon: "🎯", value: "epic" },
};

export const getStatusColumns = (customColumns = null) => {
  if (customColumns) return customColumns;
  return Object.values(TASK_STATUSES);
};

export const getPriorityConfig = (priority) => {
  return TASK_PRIORITIES[priority] || TASK_PRIORITIES.medium;
};

export const getStatusConfig = (status) => {
  return TASK_STATUSES[status] || TASK_STATUSES.todo;
};

export const getWorkTypeConfig = (workType) => {
  return TASK_WORK_TYPES[workType] || TASK_WORK_TYPES.task;
};

