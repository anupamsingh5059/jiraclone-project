"use client";

import PropTypes from "prop-types";
import { useState, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  Lock,
  Eye,
  Share2,
  MoreHorizontal,
  Maximize2,
  Minimize2,
  X,
  Edit2,
  Check,
  Link2,
} from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { getWorkTypeConfig } from "@/lib/taskUtils";
import PrioritySelector from "./PrioritySelector";

const TaskHeader = ({
  task,
  isMaximized,
  onToggleMaximize,
  onClose,
  onSummaryChange,
  onPriorityChange,
}) => {
  const router = useRouter();
  const [isEditing, setIsEditing] = useState(false);
  const [summary, setSummary] = useState(() => task.summary || "");
  const inputRef = useRef(null);

  const workTypeConfig = getWorkTypeConfig(task.workType);

  // Focus input when editing starts
  const handleStartEdit = () => {
    setSummary(task.summary || "");
    setIsEditing(true);
    // Use setTimeout to ensure DOM is ready
    setTimeout(() => {
      if (inputRef.current) {
        inputRef.current.focus();
        inputRef.current.select();
      }
    }, 0);
  };

  const handleSave = () => {
    if (summary.trim() && summary !== task.summary && onSummaryChange) {
      onSummaryChange(task.id, summary.trim());
    }
    setIsEditing(false);
  };

  const handleCancel = () => {
    setSummary(task.summary || "");
    setIsEditing(false);
  };

  const currentSummary = isEditing ? summary : (task.summary || "");

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSave();
    } else if (e.key === "Escape") {
      handleCancel();
    }
  };

  return (
    <div className="sticky top-0 z-20 bg-background border-b shadow-sm">
      <div className="px-5 py-4">
     
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div onClick={(e) => e.stopPropagation()} onKeyDown={(e) => e.stopPropagation()}>
              <PrioritySelector
                currentPriority={task?.priority || "medium"}
                onPriorityChange={async (newPriority) => {
                  if (onPriorityChange && task?.id) {
                    await onPriorityChange(task.id, newPriority);
                  }
                }}
              />
            </div>
            <span className="text-xs px-2 py-0.5 rounded bg-muted">
              {workTypeConfig.icon} {workTypeConfig.label || task.workType}
            </span>
          </div>
          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-8 w-8 hover:bg-muted"
              onClick={onToggleMaximize}
              title={isMaximized ? "Minimize" : "Maximize"}
            >
              {isMaximized ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </Button>
            <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
              <Lock className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-8 w-8 hover:bg-muted relative"
            >
              <Eye className="h-4 w-4" />
              <span className="absolute -top-1 -right-1 h-4 w-4 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
                1
              </span>
            </Button>
            <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
              <Share2 className="h-4 w-4" />
            </Button>
            <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
              <MoreHorizontal className="h-4 w-4" />
            </Button>
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-8 w-8 hover:bg-muted"
              onClick={onClose}
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
        </div>

        {/* Title */}
        <div className="flex items-start gap-2 mb-4 pr-8">
          {isEditing ? (
            <div className="flex-1 flex items-center gap-2">
              <Input
                ref={inputRef}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                onBlur={handleSave}
                onKeyDown={handleKeyDown}
                className="text-lg font-semibold h-auto py-1"
                placeholder="Enter task title..."
              />
              <Button
                variant="ghost"
                size="icon-sm"
                className="h-7 w-7 shrink-0"
                onClick={handleSave}
              >
                <Check className="h-4 w-4" />
              </Button>
              <Button
                variant="ghost"
                size="icon-sm"
                className="h-7 w-7 shrink-0"
                onClick={handleCancel}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <div
              className="flex-1 text-lg font-semibold leading-tight cursor-text hover:bg-muted/50 rounded px-2 py-1 -mx-2 -my-1 transition-colors group"
              onClick={handleStartEdit}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleStartEdit();
                }
              }}
            >
              {currentSummary || "Untitled Task"}
            </div>
          )}
          {!isEditing && (
            <Button
              variant="ghost"
              size="icon-sm"
              className="h-7 w-7 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity"
              onClick={handleStartEdit}
              title="Edit title"
            >
              <Edit2 className="h-4 w-4" />
            </Button>
          )}
          <Button
            variant="ghost"
            size="icon-sm"
            className="h-8 w-8 hover:bg-muted"
            onClick={(e) => {
              console.log('task id here', task);
              e.stopPropagation();
              if (task?.id) {
                router.push(`/browser/${task.id}`);
              }
            }}
            title="Open in new page"
          >
            <Link2 className="h-4 w-4" />
          </Button>
        </div>
      </div>
    </div>
  );
};

TaskHeader.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string,
    summary: PropTypes.string,
    priority: PropTypes.string,
    workType: PropTypes.string,
    project: PropTypes.shape({
      key: PropTypes.string,
    }),
  }).isRequired,
  isMaximized: PropTypes.bool.isRequired,
  onToggleMaximize: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  onSummaryChange: PropTypes.func,
  onPriorityChange: PropTypes.func,
};

export default TaskHeader;

