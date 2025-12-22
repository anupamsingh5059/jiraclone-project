"use client";

import { useState, useEffect } from "react";
import { Send, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import TextEditor from "@/components/common/TextEditor";

/**
 * Reusable comment editor component for both create and edit modes
 */
const CommentEditor = ({
  initialValue = "",
  onSubmit,
  onCancel,
  users = [],
  placeholder = "Write a comment…",
  submitLabel = "Comment",
  isLoading = false,
  minHeight = 150,
}) => {
  const [content, setContent] = useState(initialValue);

  // Sync content when initialValue changes (e.g., when editing different comments)
  useEffect(() => {
    setContent(initialValue);
  }, [initialValue]);

  const handleSubmit = async () => {
    if (!content.trim()) return;
    await onSubmit(content);
    if (!initialValue) {
      // Only clear if creating new comment (not editing)
      setContent("");
    }
  };

  const handleCancel = () => {
    setContent(initialValue);
    onCancel?.();
  };

  return (
    <div className="space-y-3 border rounded-lg p-4 bg-muted/30">
      <TextEditor
        value={content}
        onChange={setContent}
        users={users}
        placeholder={placeholder}
        minHeight={minHeight}
      />
      <div className="flex justify-end gap-2">
        {onCancel && (
          <Button variant="ghost" onClick={handleCancel} disabled={isLoading}>
            <X className="h-4 w-4 mr-2" />
            Cancel
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={isLoading || !content.trim()}>
          <Send className="h-4 w-4 mr-2" />
          {submitLabel}
        </Button>
      </div>
    </div>
  );
};

export default CommentEditor;

