"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import { User, Calendar, UserCircle, ChevronRight, ChevronDown, Edit2, Check, X, Flag } from "lucide-react";
import { formatDate } from "@/lib/taskUtils";
import InfoRow from "./InfoRow";
import AssigneeSelector from "./AssigneeSelector";
import PrioritySelector from "./PrioritySelector";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";

const TaskDetailsCard = ({ task, defaultExpanded = true, onAssigneeChange, onDueDateChange, onPriorityChange }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);
  const [isEditingDueDate, setIsEditingDueDate] = useState(false);
  
  // Get dueDate value from task prop
  const getDueDateValue = () => {
    if (task?.dueDate) {
      try {
        const date = new Date(task.dueDate);
        if (!Number.isNaN(date.getTime())) {
          return date.toISOString().split("T")[0];
        }
      } catch {
        // Invalid date, return empty string
      }
    }
    return "";
  };
  
  const [dueDate, setDueDate] = useState(() => getDueDateValue());
  
  // Reset dueDate when task changes and not editing - use key prop approach instead
  // Initialize from task when starting to edit
  const handleStartEdit = () => {
    setDueDate(getDueDateValue());
    setIsEditingDueDate(true);
  };

  const handleDueDateSave = () => {
    if (onDueDateChange) {
      const newDueDate = dueDate ? new Date(dueDate).toISOString() : null;
      onDueDateChange(task.id, newDueDate);
    }
    setIsEditingDueDate(false);
  };

  const handleDueDateCancel = () => {
    if (task?.dueDate) {
      const date = new Date(task.dueDate);
      setDueDate(date.toISOString().split("T")[0]);
    } else {
      setDueDate("");
    }
    setIsEditingDueDate(false);
  };

  if (!task) return null;

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={() => setIsExpanded(!isExpanded)}
        className="flex items-center gap-2 w-full text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
      >
        {isExpanded ? (
          <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
        ) : (
          <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
        )}
        <h3 className="text-sm font-semibold">Details</h3>
      </button>
      {isExpanded && (
        <div className="ml-6 bg-muted/20 rounded-md p-4 border border-border/50 space-y-5">
          {/* Priority */}
          <InfoRow
            icon={Flag}
            label="Priority"
            emptyText="Medium"
            renderValue={() => (
              <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
                <PrioritySelector
                  currentPriority={task?.priority || "medium"}
                  onPriorityChange={async (newPriority) => {
                    if (onPriorityChange && task?.id) {
                      await onPriorityChange(task.id, newPriority);
                    }
                  }}
                />
              </div>
            )}
            valueClassName="text-sm"
            iconClassName="h-5 w-5"
            className="gap-10"
          />

          <InfoRow
            icon={Calendar}
            label="Due date"
            emptyText="None"
            renderValue={() => (
              <div className="flex items-center gap-2">
                {isEditingDueDate ? (
                  <div className="flex items-center gap-2">
                    <Input
                      type="date"
                      value={dueDate}
                      onChange={(e) => setDueDate(e.target.value)}
                      className="text-sm h-8 w-auto"
                      autoFocus
                    />
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7"
                      onClick={handleDueDateSave}
                    >
                      <Check className="h-3.5 w-3.5" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="h-7 w-7"
                      onClick={handleDueDateCancel}
                    >
                      <X className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 group">
                    <span className="text-sm">
                      {task.dueDate ? formatDate(task.dueDate, { emptyText: "None" }) : "None"}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="h-6 w-6 opacity-0 group-hover:opacity-100 transition-opacity"
                      onClick={handleStartEdit}
                      title="Edit due date"
                    >
                      <Edit2 className="h-3 w-3" />
                    </Button>
                  </div>
                )}
              </div>
            )}
            valueClassName="text-sm"
            iconClassName="h-5 w-5"
            className="gap-10"
          />

          <InfoRow
            icon={User}
            label="Assignee"
            emptyText="Unassigned"
            renderValue={() => (
              <div className="flex items-center gap-2">
                <AssigneeSelector
                  value={task.assigneeId || task.assignee?.id || task.assignee}
                  onChange={async (newAssigneeId) => {
                    if (onAssigneeChange && task?.id) {
                      await onAssigneeChange(task.id, newAssigneeId);
                    }
                  }}
                  triggerClassName="h-8 w-8"
                  mode="select"
                  showAvatar={true}
                />
              </div>
            )}
            valueClassName="text-sm"
            iconClassName="h-5 w-5"
            className="gap-10"
          />

          <InfoRow
            icon={UserCircle}
            label="Reporter"
            renderValue={() =>
              task.createdBy ? (
                <div className="flex items-center gap-2">
                  {/* <Avatar className="h-6 w-6">
                    <Avatar.Fallback className="text-xs bg-blue-500">
                      {getInitials(task.createdBy.fullname)}
                    </Avatar.Fallback>
                  </Avatar> */}
                  <span className="text-sm">{task.createdBy.fullname}</span>
                </div>
              ) : (
                <span className="text-sm text-muted-foreground">None</span>
              )
            }
            valueClassName="text-sm"
            iconClassName="h-5 w-5"
            className="gap-10"
          />
        </div>
      )}
    </div>
  );
};

TaskDetailsCard.propTypes = {
  task: PropTypes.shape({
    id: PropTypes.string,
    assigneeId: PropTypes.string,
    dueDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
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
  }),
  defaultExpanded: PropTypes.bool,
  onAssigneeChange: PropTypes.func,
  onDueDateChange: PropTypes.func,
  onPriorityChange: PropTypes.func,
  task: PropTypes.shape({
    id: PropTypes.string,
    priority: PropTypes.oneOf(["low", "medium", "high"]),
    assigneeId: PropTypes.string,
    dueDate: PropTypes.oneOfType([PropTypes.string, PropTypes.instanceOf(Date)]),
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
  }),
};

export default TaskDetailsCard;

