import { useState, useRef, useEffect } from "react";

/**
 * Reusable hook for editable text fields (title, description, etc.)
 * @param {string} initialValue - Initial text value
 * @param {Function} onSave - Callback when saving (receives new value)
 * @param {Object} options - Additional options
 * @returns {Object} - State and handlers for editable text
 */
export const useEditableText = (initialValue = "", onSave, options = {}) => {
  const { 
    autoSave = false, // Save on blur
    trimOnSave = true,
    validate = null, // Optional validation function
  } = options;

  const [isEditing, setIsEditing] = useState(false);
  const [value, setValue] = useState(initialValue);
  const inputRef = useRef(null);

  // Update value when initialValue changes (when task changes)
  useEffect(() => {
    if (!isEditing) {
      setValue(initialValue || "");
    }
  }, [initialValue, isEditing]);

  const handleStartEdit = () => {
    setValue(initialValue || "");
    setIsEditing(true);
    // Focus input when editing starts
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        if (inputRef.current.select) {
          inputRef.current.select();
        }
      }
    }, 0);
  };

  const handleSave = () => {
    const newValue = trimOnSave ? value.trim() : value;
    
    // Validate if validation function provided
    if (validate && !validate(newValue)) {
      return;
    }

    // Only save if value changed
    if (newValue !== initialValue && onSave) {
      onSave(newValue);
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setValue(initialValue || "");
    setIsEditing(false);
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  const handleBlur = () => {
    if (autoSave) {
      handleSave();
    } else {
      handleCancel();
    }
  };

  return {
    isEditing,
    value,
    setValue,
    inputRef,
    handleStartEdit,
    handleSave,
    handleCancel,
    handleKeyDown,
    handleBlur,
  };
};

