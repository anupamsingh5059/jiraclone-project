"use client";

import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { fetchTaskById, updateTask } from "@/redux/slices/taskSlice";
import { fetchProjectStatuses } from "@/redux/slices/projectSlice";
import TaskHeader from "@/components/common/TaskHeader";
import TaskStatusSelector from "@/components/common/TaskStatusSelector";
import CollapsibleSection from "@/components/common/CollapsibleSection";
import TaskDetailsCard from "@/components/common/TaskDetailsCard";
import TaskActivitySection from "@/components/common/TaskActivitySection";
import { FileText, Paperclip, CheckSquare2, Link2, Plus, Edit2, Check, X, Download, Eye, File } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Separator } from "@/components/ui/Separator";
import { Textarea } from "@/components/ui/textarea";

export default function BrowserTaskPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { taskid } = params;

  const { currentTask, loading, error } = useSelector((state) => state.tasks);
  const { projectStatuses } = useSelector((state) => state.projects);
  const [isMaximized, setIsMaximized] = useState(false);
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(true);
  const [isAttachmentsExpanded, setIsAttachmentsExpanded] = useState(true);
  const [isSubtasksExpanded, setIsSubtasksExpanded] = useState(false);
  const [isLinkedItemsExpanded, setIsLinkedItemsExpanded] = useState(true);
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [editedDescription, setEditedDescription] = useState("");

  useEffect(() => {
    if (taskid) {
      // Fetch task by ID
      dispatch(fetchTaskById(taskid))
        .unwrap()
        .catch((error) => {
          console.error("Failed to fetch task:", error);
          // Check if it's a 404 error
          // Error from axios interceptor has status property
          const is404 = error?.status === 404 || 
                        error?.response?.status === 404 ||
                        (error?.message && error.message.toLowerCase().includes("not found"));
          
          if (is404) {
            router.push(`/not-found?type=task&id=${taskid}`);
          }
        });
    }
  }, [taskid, dispatch, router]);

  useEffect(() => {
    // Fetch project statuses when we have task data
    if (currentTask?.projectId) {
      dispatch(fetchProjectStatuses(currentTask.projectId));
    }
  }, [currentTask?.projectId, dispatch]);

  useEffect(() => {
    // Redirect to 404 page if task is not found after loading completes
    if (!loading && !currentTask && error) {
      // Error from Redux slice has status property from axios interceptor
      const is404 = (error?.status === 404) || 
                    (error?.response?.status === 404) ||
                    (error?.message && typeof error.message === 'string' && error.message.toLowerCase().includes("not found"));
      
      if (is404) {
        router.push(`/not-found?type=task&id=${taskid}`);
      }
    }
  }, [loading, currentTask, error, taskid, router]);

  const handleStatusChangeAsync = async (taskId, newStatusId) => {
    try {
      await dispatch(updateTask({ id: taskId, data: { statusId: newStatusId } }));
      // Refresh task data
      dispatch(fetchTaskById(taskId));
    } catch (error) {
      console.error("Failed to update task status:", error);
    }
  };

  const handleAssigneeChange = async (taskId, assigneeId) => {
    try {
      const result = await dispatch(updateTask({ id: taskId, data: { assigneeId: assigneeId || null } }));
      if (result.type === "tasks/updateTask/fulfilled") {
        // Refresh task to get updated data with assignee
        dispatch(fetchTaskById(taskId));
      }
    } catch (error) {
      console.error("Failed to update assignee:", error);
    }
  };

  const handleSummaryChange = async (taskId, summary) => {
    try {
      await dispatch(updateTask({ id: taskId, data: { summary } }));
      dispatch(fetchTaskById(taskId));
    } catch (error) {
      console.error("Failed to update summary:", error);
    }
  };

  const handleDescriptionChange = async (taskId, description) => {
    try {
      await dispatch(updateTask({ id: taskId, data: { description } }));
      dispatch(fetchTaskById(taskId));
    } catch (error) {
      console.error("Failed to update description:", error);
    }
  };

  const handleDueDateChange = async (taskId, dueDate) => {
    try {
      await dispatch(updateTask({ id: taskId, data: { dueDate } }));
      dispatch(fetchTaskById(taskId));
    } catch (error) {
      console.error("Failed to update due date:", error);
    }
  };

  const handlePriorityChange = async (taskId, priority) => {
    try {
      await dispatch(updateTask({ id: taskId, data: { priority } }));
      dispatch(fetchTaskById(taskId));
    } catch (error) {
      console.error("Failed to update priority:", error);
    }
  };

  const handleClose = () => {
    router.back();
  };

  const handleStatusChange = (newStatusId) => {
    if (currentTask?.id && newStatusId) {
      handleStatusChangeAsync(currentTask.id, newStatusId);
    }
  };

  const handleDescriptionSave = () => {
    if (currentTask?.id && editedDescription !== currentTask.description) {
      handleDescriptionChange(currentTask.id, editedDescription);
    }
    setIsEditingDescription(false);
    setEditedDescription("");
  };

  const handleDescriptionCancel = () => {
    setEditedDescription("");
    setIsEditingDescription(false);
  };



  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading task...</p>
        </div>
      </div>
    );
  }

  if (!loading && !currentTask) {
    // Check if it's a 404 error
    const is404 = error && (
      error?.status === 404 || 
      error?.response?.status === 404 ||
      (error?.message && typeof error.message === 'string' && error.message.toLowerCase().includes("not found"))
    );
    
    if (is404) {
      // Show loading state while redirecting
      return (
        <div className="flex items-center justify-center min-h-[400px]">
          <div className="text-center">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
            <p className="text-muted-foreground">Redirecting...</p>
          </div>
        </div>
      );
    }
    
    // If no error or not 404, show generic not found
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-muted-foreground mb-4">
            {error ? `Error: ${typeof error === 'object' && error.message ? error.message : String(error)}` : "Task not found"}
          </div>
          {error && (
            <div className="text-sm text-muted-foreground mb-4">
              Task ID: {taskid}
            </div>
          )}
          <button
            onClick={() => router.push("/projects")}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-full w-full flex flex-col bg-background">
      {/* Header */}
      <TaskHeader
        task={currentTask}
        isMaximized={isMaximized}
        onToggleMaximize={() => setIsMaximized(!isMaximized)}
        onClose={handleClose}
        onSummaryChange={handleSummaryChange}
        onPriorityChange={handlePriorityChange}
      />

      {/* Content */}
      <div className="flex-1 overflow-y-auto">
        <div className="px-5 py-4">
          {/* Status Selector */}
          <div className="mb-4">
            <TaskStatusSelector
              currentStatus={currentTask.status}
              statuses={projectStatuses}
              onStatusChange={handleStatusChange}
            />
          </div>

          <div className="space-y-6">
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
                    onClick={() => {
                      setEditedDescription(currentTask?.description || "");
                      setIsEditingDescription(true);
                    }}
                    title="Edit description"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </Button>
                )
              }
            >
              {isEditingDescription ? (
                <Textarea
                  value={editedDescription}
                  onChange={(e) => setEditedDescription(e.target.value)}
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
                  {currentTask.description || (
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
                {currentTask.attachments && currentTask.attachments.length > 0 ? (
                  currentTask.attachments.map((attachment, index) => {
                    const attachmentKey = attachment.filename || attachment.path || attachment.url || `${attachment.originalName || 'attachment'}-${index}`;
                    const attachmentUrl = attachment.url;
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
              task={currentTask}
              defaultExpanded={true}
              onAssigneeChange={handleAssigneeChange}
              onDueDateChange={handleDueDateChange}
            />

            <Separator className="my-2" />

            {/* Activity Section */}
            <TaskActivitySection task={currentTask} />
          </div>
        </div>
      </div>
    </div>
  );
}

