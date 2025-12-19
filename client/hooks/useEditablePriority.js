import { useState, useEffect } from "react";

/**
 * Reusable hook for editable priority fields
 * @param {string} initialPriority - Initial priority value ('low', 'medium', 'high')
 * @param {Function} onSave - Callback when saving (receives new priority value)
 * @returns {Object} - State and handlers for editable priority
 */
export const useEditablePriority = (initialPriority, onSave) => {
  const [priority, setPriority] = useState(initialPriority || "medium");

  // Update priority when initialPriority changes (when task changes)
  useEffect(() => {
    setPriority(initialPriority || "medium");
  }, [initialPriority]);

  const handlePriorityChange = (newPriority) => {
    setPriority(newPriority);
    if (onSave && newPriority !== initialPriority) {
      onSave(newPriority);
    }
  };

  return {
    priority,
    setPriority,
    handlePriorityChange,
  };
};

