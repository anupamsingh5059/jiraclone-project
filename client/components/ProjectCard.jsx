"use client";

import { useState } from "react";
import { Card, CardContent, CardFooter, CardHeader, CardTitle, CardDescription } from "./ui/Card";
import { Badge } from "./ui/Badge";
import { 
  MoreVertical, 
  Users, 
  Calendar,
  ArrowUpRight,
  Clock
} from "lucide-react";
import { cn } from "@/lib/utils";

const ProjectCard = ({ 
  project, 
  onClick,
  className,
  index = 0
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

  const getProgressColor = (progress) => {
    if (progress >= 75) return "bg-progress-high";
    if (progress >= 50) return "bg-progress-medium";
    if (progress >= 25) return "bg-progress-low";
    return "bg-progress-empty";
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
              <CardTitle className="text-lg mb-1 group-hover:text-primary transition-colors">
                {project.name || "Untitled Project"}
              </CardTitle>
              <CardDescription className="line-clamp-2">
                {project.description || "No description provided"}
              </CardDescription>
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

        <CardContent className="flex-1">
          {/* Status and Progress */}
          <div className="flex items-center justify-between mb-4">
            <Badge variant={getStatusColor(project.status)}>
              {project.status || "Active"}
            </Badge>
            <div className="flex items-center space-x-2 text-xs text-muted-foreground">
              <Clock size={14} />
              <span>{project.dueDate || "No due date"}</span>
            </div>
          </div>

          {/* Progress Bar */}
          <div className="mb-4">
            <div className="flex items-center justify-between text-xs mb-2">
              <span className="text-muted-foreground font-medium">Progress</span>
              <span className="text-muted-foreground">{project.progress || 0}%</span>
            </div>
            <div className="w-full bg-secondary rounded-full h-2 overflow-hidden">
              <div
                className={cn(
                  "h-full rounded-full transition-all duration-500",
                  getProgressColor(project.progress || 0)
                )}
                style={{ width: `${project.progress || 0}%` }}
              />
            </div>
          </div>
        </CardContent>

        <CardFooter className="flex items-center justify-between pt-4 border-t">
          <div className="flex items-center space-x-4 text-sm text-muted-foreground">
            <div className="flex items-center space-x-1">
              <Users size={16} />
              <span>{project.members || 0}</span>
            </div>
            <div className="flex items-center space-x-1">
              <Calendar size={16} />
              <span>{project.tasks || 0} tasks</span>
            </div>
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
