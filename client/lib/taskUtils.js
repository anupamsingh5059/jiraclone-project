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

export const formatTaskKey = (projectKey, taskId, idLength = 8) => {
  const key = projectKey || "PROJ";
  const id = taskId ? taskId.slice(0, idLength).toUpperCase() : "TASK";
  return `${key}-${id}`;
};

export const formatStatusLabel = (status) => {
  if (!status) return "To Do";
  
  const statusMap = {
    inprogress: "In Progress",
    ondev: "On Dev",
    todo: "To Do",
    done: "Done",
  };

  return statusMap[status] || status.charAt(0).toUpperCase() + status.slice(1);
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

