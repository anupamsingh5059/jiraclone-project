"use client";

import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "../ui/Card";
import { Badge } from "../ui/Badge";
import { 
  MoreVertical, 
  ArrowUpRight,
  Clock,
  Key,
  Folder,
  User
} from "lucide-react";
import { cn } from "@/lib/utils";

/**
 * ProjectCard component
 * @param {Object} project - The project object
 * @param {string} [project.id] - Project ID
 * @param {string} [project.name] - Project name
 * @param {string} [project.key] - Project key
 * @param {string} [project.category] - Project category
 * @param {string} [project.status] - Project status
 * @param {string} [project.createdAt] - Creation date
 * @param {Object} [project.projectLead] - Project lead information
 * @param {Function} [onClick] - Click handler function
 * @param {string} [className] - Additional CSS classes
 */
const ProjectCard = ({ 
  project, 
  onClick,
  className
}) => {
  const [isHovered, setIsHovered] = useState(false);
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "success";
      case "on hold":
        return "warning";
      case "completed":
        return "info";
      default:
        return "secondary";
    }
  };

  return (
    <div className={cn("h-full transition-all duration-300 hover:-translate-y-1", className)}>
      <Card
        className={cn(
          "group cursor-pointer transition-all duration-300 hover:shadow-xl border-2 hover:border-primary/50 h-full flex flex-col",
          className
        )}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={onClick}
      >
        <CardHeader>
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <CardTitle className="text-lg group-hover:text-primary transition-colors">
                {project.name || "Untitled Project"}
              </CardTitle>
                {project.key && (
                  <Badge variant="outline" className="text-xs">
                    <Key size={12} className="mr-1" />
                    {project.key}
                  </Badge>
                )}
              </div>
              {project.category && (
                <CardDescription className="flex items-center gap-1 mt-1">
                  <Folder size={14} />
                  {project.category}
              </CardDescription>
              )}
            </div>
            <button
              className="opacity-0 group-hover:opacity-100 transition-opacity p-1 rounded hover:bg-accent"
              onClick={(e) => {
                e.stopPropagation();
              }}
            >
              <MoreVertical size={18} className="text-muted-foreground" />
            </button>
          </div>
        </CardHeader>

        <CardContent className="flex-1 space-y-4">
          {/* Status */}
          <div className="flex items-center justify-between">
            <Badge variant={getStatusColor(project.status)}>
              {project.status || "Active"}
            </Badge>
            {project.createdAt && (
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <Clock size={14} />
                <span>Created: {new Date(project.createdAt).toLocaleDateString()}</span>
            </div>
            )}
          </div>

          {/* Project Lead */}
          {project.projectLead && (
            <div className="space-y-2">
              <div className="text-xs font-medium text-muted-foreground">Project Lead</div>
              <div className="flex items-center space-x-2">
                <User size={16} className="text-muted-foreground" />
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-medium truncate">
                    {project.projectLead.fullname || "Unknown"}
                  </div>
                  <div className="text-xs text-muted-foreground truncate">
                    {project.projectLead.email}
                  </div>
                  {project.projectLead.Role && (
                    <Badge variant="secondary" className="text-xs mt-1">
                      {project.projectLead.Role.name}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* Project ID (for debugging, can be removed later) */}
          {project.id && (
            <div className="text-xs text-muted-foreground font-mono truncate">
              ID: {project.id}
            </div>
          )}
        </CardContent>

        <CardFooter className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            {project.category && (
            <div className="flex items-center space-x-1">
                <Folder size={16} />
                <span className="capitalize">{project.category}</span>
            </div>
            )}
            {project.key && (
            <div className="flex items-center space-x-1">
                <Key size={16} />
                <span>{project.key}</span>
            </div>
            )}
          </div>
          <div
            className={cn(
              "transition-all duration-200",
              isHovered && "translate-x-1 -translate-y-1"
            )}
          >
            <ArrowUpRight
              size={18}
              className={cn(
                "text-muted-foreground transition-colors",
                isHovered && "text-primary"
              )}
            />
          </div>
        </CardFooter>
      </Card>
    </div>
  );
};

export default ProjectCard;

