"use client";

import PropTypes from "prop-types";
import { useState } from "react";
import { User, Calendar, UserCircle, ChevronRight, ChevronDown } from "lucide-react";
import { Button } from "@/components/ui/Button";
import Avatar from "@/components/ui/Avatar";
import { getInitials, formatDate } from "@/lib/taskUtils";
import InfoRow from "./InfoRow";

const TaskDetailsCard = ({ task, defaultExpanded = true }) => {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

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
          <InfoRow
            icon={Calendar}
            label="Due date"
            value={formatDate(task.dueDate, { emptyText: "None" })}
            valueClassName="text-sm"
            iconClassName="h-5 w-5"
            className="gap-10"
          />

          <InfoRow
            icon={User}
            label="Assignee"
            emptyText="Unassigned"
            renderValue={() =>
              task.assignee ? (
                <div className="flex items-center gap-2">
                  <Avatar className="h-6 w-6">
                    <Avatar.Fallback className="text-xs">
                      {getInitials(task.assignee.fullname)}
                    </Avatar.Fallback>
                  </Avatar>
                  <span className="text-sm">{task.assignee.fullname}</span>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <div className="h-6 w-6 rounded-full bg-muted flex items-center justify-center">
                      <User className="h-3 w-3 text-muted-foreground" />
                    </div>
                    <span className="text-sm text-muted-foreground">Unassigned</span>
                  </div>
                  <Button
                    variant="link"
                    size="sm"
                    className="h-auto p-0 text-xs text-primary hover:underline"
                    onClick={() => {
                      // Assign to me functionality to be implemented
                      console.log("Assign to me");
                    }}
                  >
                    Assign to me
                  </Button>
                </div>
              )
            }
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
                  <Avatar className="h-6 w-6">
                    <Avatar.Fallback className="text-xs bg-blue-500">
                      {getInitials(task.createdBy.fullname)}
                    </Avatar.Fallback>
                  </Avatar>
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
};

export default TaskDetailsCard;

