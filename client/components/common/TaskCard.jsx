"use client";

import PropTypes from "prop-types";
import { useState, useRef, useEffect } from "react";
import { GripVertical, User, Calendar, Paperclip } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import AssigneeSelector from "./AssigneeSelector";

// Priority configuration
const TASK_PRIORITIES = {
  high: { label: "High", color: "destructive", value: "high" },
  medium: { label: "Medium", color: "warning", value: "medium" },
  low: { label: "Low", color: "info", value: "low" },
};

const getPriorityConfig = (priority) => {
  return TASK_PRIORITIES[priority] || TASK_PRIORITIES.medium;
};
import { useDispatch } from "react-redux";
import { updateTask } from "@/redux/slices/taskSlice";

const TaskCard = ({
  task,
  onDragStart,
  onDragEnd,
  onClick,
  className,
  showAssignee = true,
  showDueDate = true,
  showPriority = true,
  draggable = true,
  isDragging = false,
  onAssigneeChange,
}) => {
  const dispatch = useDispatch();
  const [isEditingAssignee, setIsEditingAssignee] = useState(false);
  const assigneeRef = useRef(null);
  const priorityConfig = getPriorityConfig(task?.priority);
  
  // Check if task has attachments
  const hasAttachments = task?.attachments && task.attachments.length > 0;
  const firstAttachment = hasAttachments ? task.attachments[0] : null;
  const attachmentUrl = firstAttachment 
    ? `${process.env.NEXT_PUBLIC_API_URL}${firstAttachment.path}`
    : null;
  
  // Check if attachment is an image
  const isImage = firstAttachment?.mimetype?.startsWith('image/');

  // Handle click outside to close assignee selector
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (assigneeRef.current && !assigneeRef.current.contains(event.target)) {
        setIsEditingAssignee(false);
      }
    };

    if (isEditingAssignee) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => {
        document.removeEventListener("mousedown", handleClickOutside);
      };
    }
  }, [isEditingAssignee]);

  return (
    <div
      draggable={draggable}
      onClick={onClick}
      onDragStart={onDragStart}
      onDragEnd={onDragEnd}
      className={cn(
        "w-full text-left border-none bg-transparent p-0 cursor-grab active:cursor-grabbing focus:outline-none hover:opacity-90",
        isDragging && "opacity-50",
        className
      )}
      tabIndex={onClick ? 0 : undefined}
      aria-label={`Task: ${task?.title || task?.summary}. ${task?.description || ""}. Priority: ${task?.priority}. Assignee: ${task?.assignee || "Unassigned"}. Due date: ${task?.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Not set"}`}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onClick?.(e);
        }
      }}
      onTouchStart={(e) => {
        if (onClick) {
          onClick(e);
        }
      }}
    >
      <Card
        className={cn(
          "hover:shadow-lg transition-all duration-200",
          "select-none"
        )}
      >
        <CardContent className="p-4">
          <div className="flex items-start gap-2 mb-3">
            <GripVertical
              size={16}
              className="text-muted-foreground mt-1 shrink-0"
            />
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-2 mb-1">
                <h4 className="font-semibold text-sm line-clamp-2 flex-1">
                  {task?.title || task?.summary || "Untitled Task"}
                </h4>
              </div>
              {hasAttachments && attachmentUrl && (
                <div className="flex items-center gap-1 text-muted-foreground mb-2">
                  <a
                    href={attachmentUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => e.stopPropagation()}
                    className="flex items-center gap-1 hover:text-foreground transition-colors"
                    title={firstAttachment?.originalName || "View attachment"}
                  >
                    {isImage ? (
                      <img
                        src={attachmentUrl}
                        alt={firstAttachment?.originalName || "Attachment"}
                        className="w-full h-auto object-cover rounded border border-border"
                      />
                    ) : (
                      <Paperclip size={12} />
                    )}
                  </a>
                </div>
              )}
            </div>
          </div>

          {showPriority && (
            <div className="flex items-center justify-between mb-3">
              <Badge
                variant={priorityConfig.color || "secondary"}
                className="text-xs"
              >
                {priorityConfig.label || task?.priority}
              </Badge>
            </div>
          )}

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            {showAssignee && (
              <div 
                ref={assigneeRef}
                className="flex items-center gap-1 min-w-0 flex-1"
              >
                {isEditingAssignee ? (
                  <div className="w-full">
                    <AssigneeSelector
                      value={task?.assigneeId || task?.assignee?.id}
                      onChange={async (newAssigneeId) => {
                        if (task?.id) {
                          await dispatch(updateTask({ 
                            id: task.id, 
                            data: { assigneeId: newAssigneeId } 
                          }));
                          if (onAssigneeChange) {
                            onAssigneeChange(task.id, newAssigneeId);
                          }
                        }
                        setIsEditingAssignee(false);
                      }}
                      triggerClassName="h-6 text-xs"
                      showAvatar={false}
                    />
                  </div>
                ) : (
                  <button
                    type="button"
                    className="flex items-center gap-1 cursor-pointer hover:text-foreground transition-colors text-left"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsEditingAssignee(true);
                    }}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                        e.stopPropagation();
                        setIsEditingAssignee(true);
                      }
                    }}
                  >
                    <User size={12} />
                    <span className="truncate max-w-[100px]">
                      {task?.assignee?.fullname || task?.assignee || "Unassigned"}
                    </span>
                  </button>
                )}
              </div>
            )}
            {showDueDate && task?.dueDate && (
              <div className="flex items-center gap-1 shrink-0">
                <Calendar size={12} />
                <span>{new Date(task.dueDate).toLocaleDateString()}</span>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

TaskCard.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string,
    title: PropTypes.string,
    summary: PropTypes.string,
    description: PropTypes.string,
    priority: PropTypes.string,
    assignee: PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        id: PropTypes.string,
        fullname: PropTypes.string,
        email: PropTypes.string,
      }),
    ]),
    assigneeId: PropTypes.string,
    dueDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    status: PropTypes.string,
    attachments: PropTypes.arrayOf(PropTypes.object),
  }),
  onDragStart: PropTypes.func,
  onDragEnd: PropTypes.func,
  onClick: PropTypes.func,
  onAssigneeChange: PropTypes.func,
  className: PropTypes.string,
  showAssignee: PropTypes.bool,
  showDueDate: PropTypes.bool,
  showPriority: PropTypes.bool,
  draggable: PropTypes.bool,
  isDragging: PropTypes.bool,
};

export default TaskCard;

