"use client";

import PropTypes from "prop-types";
import { Zap, Sparkles, Hexagon, Plus } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { cn } from "@/lib/utils";

const TaskStatusSelector = ({
  currentStatus,
  statuses = [],
  onStatusChange,
}) => {
  // Extract statusId from currentStatus (could be object with id or string)
  const getStatusId = (status) => {
    if (!status) return null;
    if (typeof status === 'string') return status;
    if (typeof status === 'object' && status.id) return status.id;
    return null;
  };

  const currentStatusId = getStatusId(currentStatus);

  console.log('currentStatus', currentStatus);

  return (
    <div className="flex items-center gap-2 flex-wrap">
      <Select value={currentStatusId || ""} onValueChange={onStatusChange}>
        <SelectTrigger className="h-8 px-3 min-w-[120px] border-0 bg-transparent hover:bg-muted/50">
          <SelectValue>
            {currentStatusId ? (
              <Badge
                className={cn("text-xs px-2 py-1 font-medium")}
              >
                { currentStatus.name   || ""}
              </Badge>
            ) : (
              "Select status"
            )}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          {statuses.length > 0 ? (
            statuses.map((status) => {
              const statusId = status.id || status;
              const statusTitle = status.name || status.title || status.key || "";
              return (
                <SelectItem key={statusId} value={statusId} className="text-sm">
                  <div className="flex items-center gap-2">
                    <Badge
                      className={cn("text-xs px-2 py-0.5")}
                    >
                      {statusTitle}
                    </Badge>
                  </div>
                </SelectItem>
              );
            })
          ) : (
            <div className="p-2 text-sm text-muted-foreground text-center">
              No statuses available
            </div>
          )}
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
  );
};

TaskStatusSelector.propTypes = {
  currentStatus: PropTypes.oneOfType([
    PropTypes.string,
    PropTypes.shape({
      id: PropTypes.string,
      name: PropTypes.string,
      key: PropTypes.string,
    }),
  ]),
  statuses: PropTypes.arrayOf(
    PropTypes.oneOfType([
      PropTypes.string,
      PropTypes.shape({
        id: PropTypes.string,
        title: PropTypes.string,
        name: PropTypes.string,
        key: PropTypes.string,
      }),
    ])
  ),
  onStatusChange: PropTypes.func.isRequired,
};

export default TaskStatusSelector;

