export const getInitials = (name) => {
  if (!name) return "?";
  return name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
};

export const formatDate = (dateString, options = {}) => {
  if (!dateString) return options.emptyText || "Not set";

  const date = new Date(dateString);
  if (Number.isNaN(date.getTime())) return options.emptyText || "Invalid date";

  const defaultOptions = {
    year: "numeric",
    month: "short",
    day: "numeric",
    ...options,
  };

  return date.toLocaleDateString("en-US", defaultOptions);
};


export const isTaskOverdue = (dueDate) => {
  if (!dueDate) return false;
  const due = new Date(dueDate);
  const now = new Date();
  return due < now && due.toDateString() !== now.toDateString();
};

export const getTaskDisplayName = (task) => {
  if (!task) return "";
  return task.summary || task.title || "Untitled Task";
};

// Priority configuration
export const TASK_PRIORITIES = {
  high: { label: "High", color: "destructive", value: "high", className: "bg-red-500/10 text-red-700 border-red-200 dark:bg-red-500/20 dark:text-red-400 dark:border-red-800" },
  medium: { label: "Medium", color: "warning", value: "medium", className: "bg-amber-500/10 text-amber-700 border-amber-200 dark:bg-amber-500/20 dark:text-amber-400 dark:border-amber-800" },
  low: { label: "Low", color: "info", value: "low", className: "bg-blue-500/10 text-blue-700 border-blue-200 dark:bg-blue-500/20 dark:text-blue-400 dark:border-blue-800" },
};

// Work type configuration
const TASK_WORK_TYPES = {
  task: { label: "Task", icon: "📋", value: "task" },
  bug: { label: "Bug", icon: "🐛", value: "bug" },
  story: { label: "Story", icon: "📖", value: "story" },
  epic: { label: "Epic", icon: "🎯", value: "epic" },
};

export const getPriorityConfig = (priority) => {
  return TASK_PRIORITIES[priority] || TASK_PRIORITIES.medium;
};

export const getPriorityOptions = () => {
  return Object.values(TASK_PRIORITIES);
};


export const getWorkTypeConfig = (workType) => {
  return TASK_WORK_TYPES[workType] || TASK_WORK_TYPES.task;
};

export const stripHtml = (html) => {
  if (!html) return "";
  const tmp = document.createElement("DIV");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
};

export const getTextPreview = (html, maxLength = 100) => {
  const text = stripHtml(html);
  if (text.length <= maxLength) return text;
  return text.substring(0, maxLength) + "...";
};

