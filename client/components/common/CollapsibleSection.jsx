"use client";

import PropTypes from "prop-types";
import { ChevronRight, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const CollapsibleSection = ({
  title,
  icon: Icon,
  isExpanded,
  onToggle,
  children,
  actionButton,
  className,
}) => {
  return (
    <div className={cn("space-y-3", className)}>
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onToggle}
          className="flex items-center gap-2 flex-1 text-left hover:bg-muted/50 p-2 rounded-md transition-colors group"
        >
          {isExpanded ? (
            <ChevronDown className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
          ) : (
            <ChevronRight className="h-4 w-4 text-muted-foreground group-hover:text-foreground" />
          )}
          {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
          <h3 className="text-sm font-semibold">{title}</h3>
        </button>
        {actionButton}
      </div>
      {isExpanded && <div className="ml-6">{children}</div>}
    </div>
  );
};

CollapsibleSection.propTypes = {
  title: PropTypes.string.isRequired,
  icon: PropTypes.elementType,
  isExpanded: PropTypes.bool.isRequired,
  onToggle: PropTypes.func.isRequired,
  children: PropTypes.node,
  actionButton: PropTypes.node,
  className: PropTypes.string,
};

export default CollapsibleSection;

