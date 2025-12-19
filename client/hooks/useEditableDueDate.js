import { useState, useEffect } from "react";

/**
 * Reusable hook for editable due date fields
 * @param {string|Date} initialDueDate - Initial due date value
 * @param {Function} onSave - Callback when saving (receives ISO string or null)
 * @returns {Object} - State and handlers for editable due date
 */
export const useEditableDueDate = (initialDueDate, onSave) => {
  const [isEditing, setIsEditing] = useState(false);
  
  // Get dueDate value in YYYY-MM-DD format for input[type="date"]
  const getDueDateValue = () => {
    if (!initialDueDate) return "";
    try {
      const date = new Date(initialDueDate);
      if (!Number.isNaN(date.getTime())) {
        return date.toISOString().split("T")[0];
      }
    } catch {
      // Invalid date, return empty string
    }
    return "";
  };

  const [dueDate, setDueDate] = useState(() => getDueDateValue());

  // Update dueDate when initialDueDate changes (when task changes)
  useEffect(() => {
    if (!isEditing) {
      setDueDate(getDueDateValue());
    }
  }, [initialDueDate, isEditing]);

  const handleStartEdit = () => {
    setDueDate(getDueDateValue());
    setIsEditing(true);
  };

  const handleSave = () => {
    if (onSave) {
      const newDueDate = dueDate ? new Date(dueDate).toISOString() : null;
      onSave(newDueDate);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setDueDate(getDueDateValue());
    setIsEditing(false);
  };

  return {
    isEditing,
    dueDate,
    setDueDate,
    handleStartEdit,
    handleSave,
    handleCancel,
  };
};

