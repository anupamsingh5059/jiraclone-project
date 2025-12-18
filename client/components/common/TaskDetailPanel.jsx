"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import {
  FileText,
  Paperclip,
  Lock,
  Eye,
  Share2,
  MoreHorizontal,
  Zap,
  Sparkles,
  Hexagon,
  Plus,
  ChevronRight,
  ChevronDown,
  CheckSquare2,
  Link2,
} from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Separator } from "@/components/ui/Separator";
import { Avatar, AvatarFallback } from "@/components/ui/Avatar";
import { cn } from "@/lib/utils";
import {
  getInitials,
  formatDate,
  formatTaskKey,
  formatStatusLabel,
} from "@/lib/taskUtils";

// Priority configuration
const TASK_PRIORITIES = {
  high: { label: "High", color: "destructive", value: "high" },
  medium: { label: "Medium", color: "warning", value: "medium" },
  low: { label: "Low", color: "info", value: "low" },
};

// Work type configuration
const TASK_WORK_TYPES = {
  task: { label: "Task", icon: "📋", value: "task" },
  bug: { label: "Bug", icon: "🐛", value: "bug" },
  story: { label: "Story", icon: "📖", value: "story" },
  epic: { label: "Epic", icon: "🎯", value: "epic" },
};

const getPriorityConfig = (priority) => {
  return TASK_PRIORITIES[priority] || TASK_PRIORITIES.medium;
};

const getStatusConfig = (statusId, projectStatuses = []) => {
  const status = projectStatuses.find(s => s.id === statusId);
  if (status) {
    return status;
  }
  // Fallback to a default status if not found
  return {
    id: statusId,
    title: statusId,
    color: "#6B7280",
    className: "bg-gray-100 text-gray-800"
  };
};

const getWorkTypeConfig = (workType) => {
  return TASK_WORK_TYPES[workType] || TASK_WORK_TYPES.task;
};
import TaskDetailsCard from "./TaskDetailsCard";


const TaskDetailPanel = ({ task, isOpen, onClose, customSections, className, onStatusChange }) => {
  const [activeTab, setActiveTab] = useState("comments");
  const [isDescriptionExpanded, setIsDescriptionExpanded] = useState(true);
  const [isAttachmentsExpanded, setIsAttachmentsExpanded] = useState(true);
  const [isSubtasksExpanded, setIsSubtasksExpanded] = useState(false);
  const [isLinkedItemsExpanded, setIsLinkedItemsExpanded] = useState(true);
  const [commentText, setCommentText] = useState("");

  if (!task) return null;

  // Default statuses (should ideally come from project)
  const defaultStatuses = [
    { id: "todo", title: "To Do" },
    { id: "inprogress", title: "In Progress" },
    { id: "inreview", title: "In Review" },
    { id: "done", title: "Done" },
  ];

  const statusConfig = getStatusConfig(task.status);

  const handleStatusChange = (newStatus) => {
    if (onStatusChange) {
      onStatusChange(task.id, newStatus);
    }
  };

  return (
    <Sheet open={isOpen} onOpenChange={onClose}>
      <SheetContent
        side="right"
        className="w-full sm:max-w-lg overflow-y-auto p-0"
      >
        {/* Header */}
        <SheetHeader className="sticky top-0 z-20 bg-background border-b shadow-sm">
          <div className="px-5 py-4">
            {/* Top bar with task key and actions */}
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <span className="text-sm font-medium text-muted-foreground">
                  {formatTaskKey(task.project?.key, task.id)}
                </span>
                <Badge variant={getPriorityConfig(task.priority).color || "secondary"} className="text-xs">
                  {getPriorityConfig(task.priority).label || task.priority}
                </Badge>
                <span className="text-xs px-2 py-0.5 rounded bg-muted">
                  {getWorkTypeConfig(task.workType).icon} {getWorkTypeConfig(task.workType).label || task.workType}
                </span>
              </div>
              <div className="flex items-center gap-1">
                <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
                  <Lock className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted relative">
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
              </div>
            </div>

            {/* Title */}
            <SheetTitle className="text-lg font-semibold mb-4 pr-8 leading-tight">
              {task.summary}
            </SheetTitle>

            {/* Action buttons row */}
            <div className="flex items-center gap-2 flex-wrap">
              <Select value={task.status} onValueChange={handleStatusChange}>
                <SelectTrigger className="h-8 px-3 min-w-[120px] border-0 bg-transparent hover:bg-muted/50">
                  <SelectValue>
                    {task.status ? (
                      <Badge className={cn("text-xs px-2 py-1 font-medium", statusConfig.className)}>
                        {formatStatusLabel(task.status)}
                      </Badge>
                    ) : (
                      "Select status"
                    )}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {defaultStatuses.map((status) => {
                    const itemStatusConfig = getStatusConfig(status.id);
                    return (
                      <SelectItem key={status.id} value={status.id} className="text-sm">
                        <div className="flex items-center gap-2">
                          <Badge className={cn("text-xs px-2 py-0.5", itemStatusConfig.className)}>
                            {status.title}
                          </Badge>
                        </div>
                      </SelectItem>
                    );
                  })}
                </SelectContent>
              </Select>

              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-muted">
                <Zap className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-muted">
                <Sparkles className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-muted">
                <Hexagon className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" className="h-8 w-8 p-0 hover:bg-muted">
                <Plus className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </SheetHeader>

        <div className="px-5 py-4 space-y-6">
          {/* Description Section */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setIsDescriptionExpanded(!isDescriptionExpanded)}
              className="flex items-center gap-2 w-full text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
            >
              {isDescriptionExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              )}
              <FileText className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Description</h3>
            </button>
            {isDescriptionExpanded && (
              <div className="ml-6">
                <div className="text-sm text-foreground whitespace-pre-wrap bg-muted/30 p-4 rounded-md border border-border/50">
                  {task.description || (
                    <span className="text-muted-foreground italic text-sm">No description provided</span>
                  )}
                </div>
              </div>
            )}
          </div>

          <Separator className="my-2" />

          {/* Attachments Section */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <button
                type="button"
                onClick={() => setIsAttachmentsExpanded(!isAttachmentsExpanded)}
                className="flex items-center gap-2 flex-1 text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
              >
                {isAttachmentsExpanded ? (
                  <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                ) : (
                  <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
                )}
                <Paperclip className="h-4 w-4 text-muted-foreground" />
                <h3 className="text-sm font-semibold">Attachments</h3>
              </button>
              <Button variant="ghost" size="icon-sm" className="h-7 w-7 hover:bg-muted">
                <Plus className="h-3.5 w-3.5" />
              </Button>
            </div>
            {isAttachmentsExpanded && (
              <div className="ml-6">
                <div className="text-sm text-muted-foreground">
                  <div className="mb-3 p-3 bg-muted/30 rounded-md">
                    No attachments yet
                  </div>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-2" />

          {/* Subtasks Section */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setIsSubtasksExpanded(!isSubtasksExpanded)}
              className="flex items-center gap-2 w-full text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
            >
              {isSubtasksExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              )}
              <CheckSquare2 className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Subtasks</h3>
            </button>
            {isSubtasksExpanded && (
              <div className="ml-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-2 p-3 bg-muted/30 rounded-md">
                  <span>No subtasks</span>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-2" />

          {/* Linked work items */}
          <div className="space-y-3">
            <button
              type="button"
              onClick={() => setIsLinkedItemsExpanded(!isLinkedItemsExpanded)}
              className="flex items-center gap-2 w-full text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
            >
              {isLinkedItemsExpanded ? (
                <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              ) : (
                <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
              )}
              <Link2 className="h-4 w-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Linked work items</h3>
            </button>
            {isLinkedItemsExpanded && (
              <div className="ml-6 text-sm text-muted-foreground">
                <div className="p-3 bg-muted/30 rounded-md">
                  <span className="text-muted-foreground">Add linked work item</span>
                </div>
              </div>
            )}
          </div>

          <Separator className="my-2" />

          {/* Details Section */}
          <TaskDetailsCard task={task} defaultExpanded={true} />

          <Separator className="my-2" />

          {/* Activity Section */}
          <div className="space-y-4">
            <div className="text-xs text-muted-foreground space-y-1">
              <div>Created {formatDate(task.createdAt, { emptyText: "Unknown" })}</div>
              {task.updatedAt && (
                <div>Updated {formatDate(task.updatedAt, { emptyText: "Unknown" })}</div>
              )}
            </div>

            <h3 className="text-sm font-semibold">Activity</h3>

            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <div className="flex items-center justify-between mb-4">
                <TabsList className="h-9 bg-muted/50">
                  <TabsTrigger value="comments" className="text-xs px-3 py-1.5">Comments</TabsTrigger>
                  <TabsTrigger value="history" className="text-xs px-3 py-1.5">History</TabsTrigger>
                  <TabsTrigger value="worklog" className="text-xs px-3 py-1.5">Work log</TabsTrigger>
                </TabsList>
                <Button variant="ghost" size="icon-sm" className="h-8 w-8 hover:bg-muted">
                  <MoreHorizontal className="h-4 w-4" />
                </Button>
              </div>

              <TabsContent value="comments" className="space-y-4 mt-4">
                {/* Comment input */}
                <div className="flex items-start gap-3">
                  <Avatar className="h-8 w-8 shrink-0">
                    <AvatarFallback className="text-xs">
                      {getInitials(task.createdBy?.fullname || "U")}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 space-y-3">
                    <textarea
                      placeholder="Add a comment..."
                      value={commentText}
                      onChange={(e) => setCommentText(e.target.value)}
                      className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
                      rows={3}
                    />
                    <div className="flex items-center justify-end">
                      <Button size="sm" className="h-8 px-4">
                        Comment
                      </Button>
                    </div>
                  </div>
                </div>
              </TabsContent>
            </Tabs>
          </div>
        </div>
      </SheetContent>
    </Sheet>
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
};

export default TaskDetailPanel;
