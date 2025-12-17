"use client";

import PropTypes from "prop-types";
import { cn } from "@/lib/utils";

/**
 * Reusable InfoRow component for displaying key-value pairs with icons
 * Used in detail panels, forms, and other information displays
 */
const InfoRow = ({
  icon: Icon,
  label,
  value,
  children,
  className,
  iconClassName,
  labelClassName,
  valueClassName,
  emptyText = "Not set",
  renderValue,
}) => {
  return (
    <div className={cn("flex items-start gap-3", className)}>
      {Icon && (
        <Icon
          className={cn("h-4 w-4 mt-0.5 text-muted-foreground shrink-0", iconClassName)}
        />
      )}
      <div className="flex-1">
        {label && (
          <div className={cn("text-xs font-medium text-muted-foreground mb-1.5", labelClassName)}>
            {label}
          </div>
        )}
        <div className={cn("text-sm", valueClassName)}>
          {renderValue ? (
            renderValue(value)
          ) : children ? (
            children
          ) : value ? (
            value
          ) : (
            <span className="text-muted-foreground">{emptyText}</span>
          )}
        </div>
      </div>
    </div>
  );
};

InfoRow.propTypes = {
  icon: PropTypes.elementType,
  label: PropTypes.string,
  value: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  children: PropTypes.node,
  className: PropTypes.string,
  iconClassName: PropTypes.string,
  labelClassName: PropTypes.string,
  valueClassName: PropTypes.string,
  emptyText: PropTypes.string,
  renderValue: PropTypes.func,
};

export default InfoRow;

