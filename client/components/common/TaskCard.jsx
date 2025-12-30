"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import { 
  GripVertical, 
  Calendar, 
  Image as ImageIcon,
  File,
  MoreVertical,
  CheckCircle2,
  MessageCircle,
  Edit2,
  Check,
  X
} from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { Button } from "@/components/ui/Button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger, DropdownMenuSub, DropdownMenuSubTrigger, DropdownMenuSubContent } from "@/components/ui/DropdownMenu";
import { Progress } from "@/components/ui/Progress";
import { cn } from "@/lib/utils";
import AssigneeSelector from "./AssigneeSelector";
import { useDispatch } from "react-redux";
import { updateTask, deleteTask } from "@/redux/slices/taskSlice";
import { format } from "date-fns";
import { useEditableText } from "@/hooks/useEditableText";
import { useEditableDueDate } from "@/hooks/useEditableDueDate";
import { Input } from "@/components/ui/Input";
import { getPriorityConfig } from "@/lib/taskUtils";
import DeleteDialog from "@/components/admin/DeleteDialog";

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
  onSummaryChange,
  onDueDateChange,
  projectStatuses = [],
  onTaskDelete,
  projectId,
}) => {
  const dispatch = useDispatch();
  const priorityConfig = getPriorityConfig(task?.priority);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  // Editable title/summary
  const titleEditHook = useEditableText(
    task?.title || task?.summary || "",
    (newValue) => {
      if (onSummaryChange && task?.id) {
        onSummaryChange(task.id, newValue);
      } else if (task?.id) {
        dispatch(updateTask({ id: task.id, data: { summary: newValue } }));
      }
    },
    { autoSave: false }
  );

  // Editable due date
  const dueDateEditHook = useEditableDueDate(
    task?.dueDate,
    (newDueDate) => {
      if (onDueDateChange && task?.id) {
        onDueDateChange(task.id, newDueDate);
      } else if (task?.id) {
        dispatch(updateTask({ id: task.id, data: { dueDate: newDueDate } }));
      }
    }
  );

  // Extract values to avoid ref access issues during render
  const {
    isEditing: isEditingTitle,
    value: titleValue,
    setValue: setTitleValue,
    inputRef: titleInputRef,
    handleStartEdit: handleStartEditTitle,
    handleSave: handleSaveTitle,
    handleCancel: handleCancelTitle,
    handleKeyDown: handleKeyDownTitle,
    handleBlur: handleBlurTitle,
  } = titleEditHook;

  const {
    isEditing: isEditingDueDate,
    dueDate: dueDateValue,
    setDueDate: setDueDateValue,
    handleStartEdit: handleStartEditDueDate,
    handleSave: handleSaveDueDate,
    handleCancel: handleCancelDueDate,
  } = dueDateEditHook;
  
  // Check if task has attachments
  const hasAttachments = task?.attachments && task.attachments.length > 0;
  const attachmentCount = hasAttachments ? task.attachments.length : 0;
  
  // Calculate due date status
  const getDueDateStatus = () => {
    if (!task?.dueDate) return null;
    const dueDate = new Date(task.dueDate);
    const today = new Date();
    const diffDays = Math.ceil((dueDate - today) / (1000 * 60 * 60 * 24));
    
    if (diffDays < 0) return { text: "Overdue", color: "text-red-600 dark:text-red-400" };
    if (diffDays === 0) return { text: "Today", color: "text-amber-600 dark:text-amber-400" };
    if (diffDays <= 2) return { text: "Soon", color: "text-orange-600 dark:text-orange-400" };
    return null;
  };

  const dueDateStatus = getDueDateStatus();

  const handleDeleteClick = (e) => {
    e.stopPropagation();
    setIsDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!task?.id) return;
    
    setIsDeleting(true);
    const result = await dispatch(deleteTask(task.id));
    
    if (result.type === "tasks/deleteTask/fulfilled") {
      setIsDeleteDialogOpen(false);
      if (onTaskDelete) {
        onTaskDelete(task.id);
      }
    } else {
      console.error("Failed to delete task:", result.error);
      alert(result.error || "Failed to delete task. Please try again.");
    }
    setIsDeleting(false);
  };

  return (
    <TooltipProvider>
      <div
        role={onClick ? "button" : undefined}
        draggable={draggable}
        onClick={onClick}
        onDragStart={onDragStart}
        onDragEnd={onDragEnd}
        className={cn(
          "w-full text-left border-none bg-transparent p-0 cursor-grab active:cursor-grabbing focus:outline-none transition-all duration-200",
          isDragging && "opacity-50 scale-95 rotate-1",
          className
        )}
        tabIndex={onClick ? 0 : undefined}
        aria-label={onClick ? `Task: ${task?.title || task?.summary}. ${task?.description || ""}. Priority: ${task?.priority}. Assignee: ${task?.assignee || "Unassigned"}. Due date: ${task?.dueDate ? new Date(task.dueDate).toLocaleDateString() : "Not set"}` : undefined}
        onKeyDown={onClick ? (e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            onClick?.(e);
          }
        } : undefined}
        onTouchStart={onClick ? (e) => {
          onClick(e);
        } : undefined}
      >
        <Card
          className={cn(
            "hover:shadow-lg transition-all duration-200 border-l-4",
            "group"
          )}
        >
          <CardContent className="p-0">
            <div className="p-4">
              {/* Header with drag handle and menu */}
              <div className="flex items-start justify-between gap-3 mb-3">
                <div className="flex items-center gap-2 flex-1 min-w-0">
                  <GripVertical
                    size={16}
                    className="text-muted-foreground shrink-0"
                  />
                  
                  {showPriority && task?.priority && (
                    <Badge 
                      variant="outline" 
                      className={cn(
                        "px-2 py-1 text-xs font-medium border",
                        priorityConfig.className
                      )}
                    >
                      {priorityConfig.label || task.priority}
                    </Badge>
                  )}

                  {task?.progress !== undefined && task?.progress > 0 && (
                    <div className="flex items-center gap-2">
                      <Progress 
                        value={task.progress} 
                        className="w-16 h-2"
                      />
                      <span className="text-xs text-muted-foreground">
                        {task.progress}%
                      </span>
                    </div>
                  )}
                </div>

                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <MoreVertical size={16} />
                    </Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>Move work items</DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        <DropdownMenuItem>up</DropdownMenuItem>
                        <DropdownMenuItem>down</DropdownMenuItem>
                        <DropdownMenuItem>to the top</DropdownMenuItem>
                        <DropdownMenuItem>to the bottom</DropdownMenuItem>
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuSub>
                      <DropdownMenuSubTrigger>Change status</DropdownMenuSubTrigger>
                      <DropdownMenuSubContent>
                        {projectStatuses.map((status) => (
                          <DropdownMenuItem 
                            key={status.id} 
                            value={status.id}
                            onClick={async (e) => {
                              e.stopPropagation();
                              if (task?.id) {
                                await dispatch(updateTask({ 
                                  id: task.id, 
                                  data: { statusId: status.id } 
                                }));
                              }
                            }}
                          >
                            {status.name}
                          </DropdownMenuItem>
                        ))}
                      </DropdownMenuSubContent>
                    </DropdownMenuSub>
                    <DropdownMenuItem 
                      className="text-red-600 focus:text-red-600"
                      onClick={handleDeleteClick}
                    >
                      Delete item
                    </DropdownMenuItem>
                    <DropdownMenuItem>Copy link</DropdownMenuItem>
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>

              {/* Task title and description */}
              <div className="mb-4">
                {/* Editable Title */}
                <div className="mb-2">
                  {isEditingTitle ? (
                    <div className="flex items-start gap-2">
                      <Input
                        ref={titleInputRef}
                        value={titleValue}
                        onChange={(e) => setTitleValue(e.target.value)}
                        onBlur={handleBlurTitle}
                        onKeyDown={handleKeyDownTitle}
                        className="text-base font-semibold h-auto py-1"
                        placeholder="Enter task title..."
                        onClick={(e) => e.stopPropagation()}
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-7 w-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleSaveTitle();
                          }}
                        >
                          <Check className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-7 w-7"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleCancelTitle();
                          }}
                        >
                          <X className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div
                      className="group flex items-start gap-2"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleStartEditTitle();
                      }}
                    >
                      <h4 className="font-semibold text-base line-clamp-2 leading-snug flex-1 cursor-text hover:bg-muted/50 rounded px-1 -mx-1 py-0.5 transition-colors">
                        {task?.title || task?.summary || "Untitled Task"}
                      </h4>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity shrink-0"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleStartEditTitle();
                        }}
                        title="Edit title"
                      >
                        <Edit2 className="h-3 w-3" />
                      </Button>
                    </div>
                  )}
                </div>
              </div>

              {/* Tags/Labels */}
              {task?.labels && task.labels.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-4">
                  {task.labels.slice(0, 3).map((label, index) => (
                    <Badge 
                      key={index} 
                      variant="outline"
                      className="text-xs font-normal px-2 py-1 bg-secondary/50"
                    >
                      {label}
                    </Badge>
                  ))}
                  {task.labels.length > 3 && (
                    <Badge variant="secondary" className="text-xs px-2 py-1">
                      +{task.labels.length - 3}
                    </Badge>
                  )}
                </div>
              )}

              {/* Footer with metadata */}
              <div className="flex items-center justify-between gap-2 pt-3 border-t">
                <div className="flex items-center gap-3">
                  {/* Assignee */}
                  {showAssignee && (
                    <div className="flex items-center gap-2">
                      <AssigneeSelector
                        value={task?.assigneeId || task?.assignee?.id || task?.assignee}
                        onChange={async (newAssigneeId) => {
                          if (task?.id) {
                            const result = await dispatch(updateTask({ 
                              id: task.id, 
                              data: { assigneeId: newAssigneeId || null } 
                            }));
                            if (result.type === "tasks/updateTask/fulfilled") {
                              if (onAssigneeChange) {
                                onAssigneeChange(task.id, newAssigneeId);
                              }
                            }
                          }
                        }}
                        triggerClassName="h-7 w-7"
                        mode="select"
                        showAvatar={true}
                      />
                    </div>
                  )}

                  {/* Editable Due Date */}
                  {showDueDate && (
                    <div onClick={(e) => e.stopPropagation()}>
                      {isEditingDueDate ? (
                        <div className="flex items-center gap-1">
                          <Input
                            type="date"
                            value={dueDateValue}
                            onChange={(e) => setDueDateValue(e.target.value)}
                            className="text-xs h-7 w-auto"
                            autoFocus
                          />
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-7 w-7"
                            onClick={handleSaveDueDate}
                          >
                            <Check className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-7 w-7"
                            onClick={handleCancelDueDate}
                          >
                            <X className="h-3 w-3" />
                          </Button>
                        </div>
                      ) : (
                        <Tooltip>
                          <TooltipTrigger asChild>
                            <div
                              className={cn(
                                "flex items-center gap-1.5 text-xs px-2 py-1 rounded-md group cursor-pointer hover:bg-muted/70 transition-colors",
                                dueDateStatus?.color || "text-muted-foreground",
                                task?.dueDate ? "bg-muted/50" : "bg-muted/30"
                              )}
                              onClick={handleStartEditDueDate}
                            >
                              <Calendar size={12} />
                              {task?.dueDate ? (
                                <>
                                  <span>
                                    {format(new Date(task.dueDate), 'MMM d')}
                                  </span>
                                  {dueDateStatus && (
                                    <span className="font-medium">
                                      • {dueDateStatus.text}
                                    </span>
                                  )}
                                </>
                              ) : (
                                <span className="italic">Set due date</span>
                              )}
                              <Edit2 className="h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity ml-1" />
                            </div>
                          </TooltipTrigger>
                          <TooltipContent>
                            <p>
                              {task?.dueDate 
                                ? `Due ${format(new Date(task.dueDate), 'PP')}`
                                : "Click to set due date"
                              }
                            </p>
                          </TooltipContent>
                        </Tooltip>
                      )}
                    </div>
                  )}

                  {/* Attachments badge */}
                  {hasAttachments && (
                    <Badge variant="outline" className="gap-1 px-2 py-1 text-xs">
                      <File size={12} />
                      {attachmentCount}
                    </Badge>
                  )}

                  {/* Comments count */}
                  {task?.commentsCount > 0 && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground">
                      <MessageCircle size={12} />
                      <span>{task.commentsCount}</span>
                    </div>
                  )}
                </div>

                {/* Status indicator */}
                {task?.status === 'done' && (
                  <CheckCircle2 
                    size={16} 
                    className="text-emerald-600 dark:text-emerald-400"
                  />
                )}
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Delete Confirmation Dialog */}
      <DeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={(open) => {
          setIsDeleteDialogOpen(open);
          if (!open) {
            setIsDeleting(false);
          }
        }}
        title="Delete Task"
        description={`Are you sure you want to delete "${task?.title || task?.summary || 'this task'}"? This action cannot be undone.`}
        itemName={task?.title || task?.summary || "Task"}
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />
    </TooltipProvider>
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
        avatar: PropTypes.string,
      }),
    ]),
    assigneeId: PropTypes.string,
    dueDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    status: PropTypes.string,
    attachments: PropTypes.arrayOf(PropTypes.object),
    labels: PropTypes.arrayOf(PropTypes.string),
    progress: PropTypes.number,
    commentsCount: PropTypes.number,
  }),
  onDragStart: PropTypes.func,
  onDragEnd: PropTypes.func,
  onClick: PropTypes.func,
  onAssigneeChange: PropTypes.func,
  onSummaryChange: PropTypes.func,
  onDescriptionChange: PropTypes.func,
  onDueDateChange: PropTypes.func,
  className: PropTypes.string,
  showAssignee: PropTypes.bool,
  showDueDate: PropTypes.bool,
  showPriority: PropTypes.bool,
  draggable: PropTypes.bool,
  isDragging: PropTypes.bool,
  projectStatuses: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]).isRequired,
      name: PropTypes.string.isRequired,
    })
  ),
  onTaskDelete: PropTypes.func,
  projectId: PropTypes.string,
};

export default TaskCard;