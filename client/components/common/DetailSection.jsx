"use client";

import PropTypes from "prop-types";
import { Separator } from "@/components/ui/Separator";
import { cn } from "@/lib/utils";

const DetailSection = ({
  title,
  icon: Icon,
  children,
  className,
  showSeparator = true,
  titleClassName,
  contentClassName,
}) => {
  return (
    <>
      <div className={cn("space-y-4", className)}>
        {title && (
          <div className="flex items-center gap-2">
            {Icon && <Icon className="h-4 w-4 text-muted-foreground" />}
            {typeof title === "string" ? (
              <h3 className={cn("text-sm font-semibold", titleClassName)}>{title}</h3>
            ) : (
              title
            )}
          </div>
        )}
        <div className={cn("space-y-4", contentClassName)}>{children}</div>
      </div>
      {showSeparator && <Separator />}
    </>
  );
};

DetailSection.propTypes = {
  title: PropTypes.oneOfType([PropTypes.string, PropTypes.node]),
  icon: PropTypes.elementType,
  children: PropTypes.node.isRequired,
  className: PropTypes.string,
  showSeparator: PropTypes.bool,
  titleClassName: PropTypes.string,
  contentClassName: PropTypes.string,
};

export default DetailSection;

