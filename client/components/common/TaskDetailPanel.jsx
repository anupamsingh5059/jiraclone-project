"use client";

import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { FileText, Paperclip, CheckSquare2, Link2, Plus, Edit2, Check, X, Download, Eye, File } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { Button } from "@/components/ui/Button";
import { Separator } from "@/components/ui/Separator";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";
import TaskHeader from "./TaskHeader";
import TaskStatusSelector from "./TaskStatusSelector";
import CollapsibleSection from "./CollapsibleSection";
import TaskDetailsCard from "./TaskDetailsCard";
import TaskActivitySection from "./TaskActivitySection";

// TaskContent component - moved outside to avoid recreation on each render
const TaskContent = ({
  task,
  isMaximized,
  onToggleMaximize,
  onClose,
  onStatusChange,
  onAssigneeChange,
  onSummaryChange,
  onDescriptionChange,
  onDueDateChange,
  onPriorityChange,
  projectStatuses,
}) => {
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(true);
  const [isAttachmentsExpanded, setIsAttachmentsExpanded] = useState(true);
  const [isSubtasksExpanded, setIsSubtasksExpanded] = useState(false);
  const [isLinkedItemsExpanded, setIsLinkedItemsExpanded] = useState(true);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [description, setDescription] = useState(() => task.description || "");

  const handleStatusChange = (newStatus) => {
    if (onStatusChange) {
      onStatusChange(task.id, newStatus);
    }
  };

  const handleDescriptionSave = () => {
    if (onDescriptionChange && description !== task.description) {
      onDescriptionChange(task.id, description);
    }
    setIsEditingDescription(false);
  };

  const handleDescriptionCancel = () => {
    setDescription(task.description || "");
    setIsEditingDescription(false);
  };

  const handleStartEditDescription = () => {
    setDescription(task.description || "");
    setIsEditingDescription(true);
  };

  return (
    <>
      <TaskHeader
        task={task}
        isMaximized={isMaximized}
        onToggleMaximize={onToggleMaximize}
        onClose={onClose}
        onSummaryChange={onSummaryChange}
        onPriorityChange={onPriorityChange}
      />

      <div className="px-5 py-4">
        <div className="mb-4">
          <TaskStatusSelector
            currentStatus={task.status}
            statuses={projectStatuses}
            onStatusChange={handleStatusChange}
          />
            </div>

        <div className="space-y-6 overflow-y-auto">
          {/* Description Section */}
          <CollapsibleSection
            title="Description"
            icon={FileText}
            isExpanded={isDescriptionExpanded}
            onToggle={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
            actionButton={
              isEditingDescription ? (
            <div className="flex items-center gap-1">
              <Button 
                variant="ghost" 
                size="icon-sm" 
                    className="h-7 w-7 hover:bg-muted"
                    onClick={handleDescriptionSave}
                    title="Save"
                  >
                    <Check className="h-3.5 w-3.5" />
              </Button>
              <Button 
                variant="ghost" 
                size="icon-sm" 
                    className="h-7 w-7 hover:bg-muted"
                    onClick={handleDescriptionCancel}
                    title="Cancel"
              >
                    <X className="h-3.5 w-3.5" />
              </Button>
            </div>
              ) : (
                <Button
                  variant="ghost"
                  size="icon-sm"
                  className="h-7 w-7 hover:bg-muted"
                  onClick={handleStartEditDescription}
                  title="Edit description"
                >
                  <Edit2 className="h-3.5 w-3.5" />
            </Button>
              )
            }
          >
            {isEditingDescription ? (
              <Textarea
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                onBlur={handleDescriptionSave}
                onKeyDown={(e) => {
                  if (e.key === "Escape") {
                    handleDescriptionCancel();
                  }
                }}
                className="text-sm min-h-[120px] bg-background"
                placeholder="Enter task description..."
                autoFocus
              />
            ) : (
              <div className="text-sm text-foreground whitespace-pre-wrap bg-muted/30 p-4 rounded-md border border-border/50 min-h-[60px]">
                {task.description || (
                  <span className="text-muted-foreground italic text-sm">
                    No description provided
                  </span>
                )}
            </div>
          )}
          </CollapsibleSection>

        <Separator className="my-2" />

        {/* Attachments Section */}
          <CollapsibleSection
            title="Attachments"
            icon={Paperclip}
            isExpanded={isAttachmentsExpanded}
            onToggle={() => setIsAttachmentsExpanded(!isAttachmentsExpanded)}
            actionButton={
              <Button variant="ghost" size="icon-sm" className="h-7 w-7 hover:bg-muted" title="Add attachment">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            }
          >
            <div className="text-sm text-muted-foreground space-y-2">
              {console.log("task hereeeee", task)}
              {task.attachments && task.attachments.length > 0 ? (
                task.attachments.map((attachment, index) => {
                  console.log("attachment", attachment);
                  const attachmentKey = attachment.filename || attachment.path || attachment.url || `${attachment.originalName || 'attachment'}-${index}`;
                  const attachmentUrl = attachment.url || attachment.path;
                  const isImage = attachment.mimetype?.startsWith("image/") || 
                                 (attachmentUrl && /\.(jpg|jpeg|png|gif|webp|svg)$/i.test(attachmentUrl));
                  
                  return (
                    <div
                      key={attachmentKey}
                      className="flex items-center gap-3 p-3 bg-muted/30 rounded-md border border-border/50 hover:bg-muted/50 transition-colors"
                    >
                      {isImage ? (
                        <div className="relative w-16 h-16 rounded overflow-hidden shrink-0">
                          <img
                            src={attachmentUrl}
                            alt={attachment.originalName || "Attachment"}
                            className="w-full h-full object-cover"
                          />
                        </div>
                      ) : (
                        <div className="w-16 h-16 rounded bg-muted flex items-center justify-center shrink-0">
                          <File className="h-6 w-6 text-muted-foreground" />
                        </div>
                      )}
                      <div className="flex-1 min-w-0">
                        <div className="font-medium text-foreground truncate">
                          {attachment.originalName || attachment.filename || "Attachment"}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {attachment.size ? `${(attachment.size / 1024).toFixed(1)} KB` : ""}
                          {attachment.uploadedAt && ` • ${new Date(attachment.uploadedAt).toLocaleDateString()}`}
                        </div>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        {isImage && (
                          <Button
                            variant="ghost"
                            size="icon-sm"
                            className="h-8 w-8"
                            onClick={() => window.open(attachmentUrl, "_blank")}
                            title="View"
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="h-8 w-8"
                          onClick={() => {
                            const link = document.createElement("a");
                            link.href = attachmentUrl;
                            link.download = attachment.originalName || attachment.filename;
                            link.click();
                          }}
                          title="Download"
                        >
                          <Download className="h-4 w-4" />
            </Button>
          </div>
                    </div>
                  );
                })
              ) : (
                <div className="mb-3 p-3 bg-muted/30 rounded-md">
                  No attachments yet
                </div>
              )}
            </div>
          </CollapsibleSection>

        <Separator className="my-2" />

        {/* Subtasks Section */}
          <CollapsibleSection
            title="Subtasks"
            icon={CheckSquare2}
            isExpanded={isSubtasksExpanded}
            onToggle={() => setIsSubtasksExpanded(!isSubtasksExpanded)}
          >
            <div className="text-sm text-muted-foreground">
              <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-md">
                <span>No subtasks</span>
              </div>
            </div>
          </CollapsibleSection>

        <Separator className="my-2" />

        {/* Linked work items */}
          <CollapsibleSection
            title="Linked work items"
            icon={Link2}
            isExpanded={isLinkedItemsExpanded}
            onToggle={() => setIsLinkedItemsExpanded(!isLinkedItemsExpanded)}
          >
            <div className="text-sm text-muted-foreground">
              <div className="p-3 bg-muted/30 rounded-md">
                <span className="text-muted-foreground">Add linked work item</span>
              </div>
            </div>
          </CollapsibleSection>

        <Separator className="my-2" />

        {/* Details Section */}
          <TaskDetailsCard 
            task={task} 
            defaultExpanded={true}
            onAssigneeChange={onAssigneeChange}
            onDueDateChange={onDueDateChange}
          />

        <Separator className="my-2" />

        {/* Activity Section */}
          <TaskActivitySection task={task} />
        </div>
      </div>
    </>
  );
};

TaskContent.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string,
    summary: PropTypes.string,
    description: PropTypes.string,
    status: PropTypes.string,
    priority: PropTypes.string,
    workType: PropTypes.string,
    attachments: PropTypes.array,
    project: PropTypes.shape({
      key: PropTypes.string,
    }),
  }).isRequired,
  isMaximized: PropTypes.bool.isRequired,
  onToggleMaximize: PropTypes.func.isRequired,
  onClose: PropTypes.func.isRequired,
  onStatusChange: PropTypes.func,
  onAssigneeChange: PropTypes.func,
  onSummaryChange: PropTypes.func,
  onDescriptionChange: PropTypes.func,
  onDueDateChange: PropTypes.func,
  onPriorityChange: PropTypes.func,
  projectStatuses: PropTypes.array,
};

const TaskDetailPanel = ({
  task,
  isOpen,
  onClose,
  customSections,
  className,
  onStatusChange,
  onAssigneeChange,
  onSummaryChange,
  onDescriptionChange,
  onDueDateChange,
  onPriorityChange,
  projectStatuses = [],
}) => {
  const [isMaximized, setIsMaximized] = useState(false);

  // Log current task details whenever task changes
  useEffect(() => {
    if (task) {
      console.log("TaskDetailPanel - currentTask details:", task);
      console.log("TaskDetailPanel - attachments:", task.attachments);
    }
  }, [task]);

  // Reset maximized state when panel closes
  // Use a ref to track previous isOpen state to avoid useEffect issues
  const handleClose = () => {
    setIsMaximized(false);
    onClose();
  };

  const toggleMaximize = () => {
    setIsMaximized(!isMaximized);
  };

  if (!task) return null;

  // Sidebar Mode (Default)
  if (!isMaximized) {
    return (
      <Sheet open={isOpen} onOpenChange={handleClose}>
        <SheetContent
          side="right"
          className="w-full sm:max-w-lg overflow-y-auto p-0"
        >
          <SheetTitle className="sr-only">Task Details</SheetTitle>
          <SheetDescription className="sr-only">
            View and edit task information
          </SheetDescription>
          <TaskContent
            task={task}
            isMaximized={isMaximized}
            onToggleMaximize={toggleMaximize}
            onClose={handleClose}
            onStatusChange={onStatusChange}
            onAssigneeChange={onAssigneeChange}
            onSummaryChange={onSummaryChange}
            onDescriptionChange={onDescriptionChange}
            onDueDateChange={onDueDateChange}
            onPriorityChange={onPriorityChange}
            projectStatuses={projectStatuses}
          />
        </SheetContent>
      </Sheet>
    );
  }

  // Fullscreen Modal Mode
  return (
    <Dialog
      open={isOpen && isMaximized}
      onOpenChange={(open) => {
        if (!open) {
          setIsMaximized(false);
        }
      }}
    >
      <DialogContent 
        className={cn(
          "max-w-4xl w-[90vw] h-[90vh] p-0 overflow-hidden",
          "data-[state=open]:animate-in data-[state=closed]:animate-out",
          "data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0",
          "data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95",
          "data-[state=closed]:slide-out-to-top-[48%] data-[state=open]:slide-in-from-top-[48%]"
        )}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>Task Details</DialogTitle>
          <DialogDescription>
            View and edit task information
          </DialogDescription>
        </DialogHeader>
        <div className="flex flex-col h-full">
          <TaskContent
            task={task}
            isMaximized={isMaximized}
            onToggleMaximize={toggleMaximize}
            onClose={handleClose}
            onStatusChange={onStatusChange}
            onAssigneeChange={onAssigneeChange}
            onSummaryChange={onSummaryChange}
            onDescriptionChange={onDescriptionChange}
            onDueDateChange={onDueDateChange}
            onPriorityChange={onPriorityChange}
            projectStatuses={projectStatuses}
          />
        </div>
      </DialogContent>
    </Dialog>
  );
};

TaskDetailPanel.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string,
    summary: PropTypes.string,
    description: PropTypes.string,
    status: PropTypes.string,
    priority: PropTypes.string,
    workType: PropTypes.string,
    dueDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    createdAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    updatedAt: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
    assignee: PropTypes.shape({
      id: PropTypes.string,
      fullname: PropTypes.string,
      email: PropTypes.string,
    }),
    createdBy: PropTypes.shape({
      id: PropTypes.string,
      fullname: PropTypes.string,
      email: PropTypes.string,
    }),
    project: PropTypes.shape({
      id: PropTypes.string,
      key: PropTypes.string,
      name: PropTypes.string,
    }),
  }),
  isOpen: PropTypes.bool.isRequired,
  onClose: PropTypes.func.isRequired,
  customSections: PropTypes.node,
  className: PropTypes.string,
  onStatusChange: PropTypes.func,
  onAssigneeChange: PropTypes.func,
  onSummaryChange: PropTypes.func,
  onDescriptionChange: PropTypes.func,
  onDueDateChange: PropTypes.func,
  onPriorityChange: PropTypes.func,
  projectStatuses: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string,
      title: PropTypes.string,
      name: PropTypes.string,
      color: PropTypes.string,
      className: PropTypes.string,
    })
  ),
};

export default TaskDetailPanel;
