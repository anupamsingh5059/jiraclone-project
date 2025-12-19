"use client";

import PropTypes from "prop-types";
import { Badge } from "@/components/ui/Badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { cn } from "@/lib/utils";
import { TASK_PRIORITIES, getPriorityConfig } from "@/lib/taskUtils";

const PrioritySelector = ({
  currentPriority,
  onPriorityChange,
  className,
}) => {
  const priorityConfig = getPriorityConfig(currentPriority || "medium");
  const priorityOptions = Object.values(TASK_PRIORITIES);

  return (
    <Select 
      value={currentPriority || "medium"} 
      onValueChange={onPriorityChange}
    >
      <SelectTrigger className={cn("h-8 px-3 min-w-[100px] border-0 bg-transparent hover:bg-muted/50", className)}>
        <SelectValue>
          <Badge
            variant="outline"
            className={cn(
              "text-xs px-2 py-1 font-medium border",
              priorityConfig.className
            )}
          >
            {priorityConfig.label}
          </Badge>
        </SelectValue>
      </SelectTrigger>
      <SelectContent>
        {priorityOptions.map((priority) => {
          const optionConfig = getPriorityConfig(priority.value);
          return (
            <SelectItem key={priority.value} value={priority.value} className="text-sm">
              <div className="flex items-center gap-2">
                <Badge
                  variant="outline"
                  className={cn(
                    "text-xs px-2 py-0.5 border",
                    optionConfig.className
                  )}
                >
                  {priority.label}
                </Badge>
              </div>
            </SelectItem>
          );
        })}
      </SelectContent>
    </Select>
  );
};

PrioritySelector.propTypes = {
  currentPriority: PropTypes.oneOf(["low", "medium", "high"]),
  onPriorityChange: PropTypes.func.isRequired,
  className: PropTypes.string,
};

export default PrioritySelector;

