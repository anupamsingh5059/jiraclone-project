"use client";

import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/Table";
import { Badge } from "@/components/ui/Badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip"
import { Key, Folder, User } from "lucide-react";
import { cn } from "@/lib/utils";

const ProjectsTable = ({ projects, onRowClick, className }) => {
  const router = useRouter();

  const handleRowClick = (project) => {
    console.log("project", project);
    if (project.key && project.id) {
      router.push(`/projects/${project.key}/boards/${project.id}`);
    }
  };
  const getStatusColor = (status) => {
    switch (status?.toLowerCase()) {
      case "active":
        return "success";
      case "on hold":
        return "warning";
      case "completed":
        return "info";
      case "cancelled":
        return "destructive";
      default:
        return "secondary";
    }
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  if (!projects || projects.length === 0) {
    return (
      <div className="text-center py-12 text-muted-foreground">
        No projects found
      </div>
    );
  }

  return (
    <div className={cn("rounded-md border", className)}>
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="w-[300px]">Name</TableHead>
            <TableHead className="w-[100px]">
              <div className="flex items-center gap-2">
                <Key size={14} className="text-muted-foreground" />
                <span>Key</span>
              </div>
            </TableHead>
            <TableHead className="w-[250px]">Lead</TableHead>
            <TableHead className="w-[150px]">
              <div className="flex items-center gap-2">
                <Folder size={14} className="text-muted-foreground" />
                <span>Category</span>
              </div>
            </TableHead>
            <TableHead className="w-[120px]">Status</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {projects.map((project) => (
            <TableRow
              key={project.id}
              className="cursor-pointer transition-colors"
              onClick={() => handleRowClick(project)}
            >
              <TableCell className="font-medium">
                <div className="flex items-center gap-3">
                  <div className="flex-1 min-w-0">
                    <div className="font-semibold text-foreground truncate">
                      {project.name || "Untitled Project"}
                    </div>
                    {project.createdAt && (
                      <div className="text-xs text-muted-foreground mt-1">
                        Created {new Date(project.createdAt).toLocaleDateString()}
                      </div>
                    )}
                  </div>
                </div>
              </TableCell>
              <TableCell>
                <Badge variant="outline" className="font-mono">

                  {project.key}
                </Badge>
              </TableCell>
              <TableCell>
                {project.projectLead ? (
                  <div className="flex items-center gap-3">
                    <Tooltip>
                      <TooltipTrigger>
                      <Avatar>
                      <AvatarImage src={project.projectLead.profilePicture} />
                      <AvatarFallback>{getInitials(project.projectLead.fullname)}</AvatarFallback>
                    </Avatar>
                      </TooltipTrigger>
                      <TooltipContent>
                        {project.projectLead.fullname}
                      </TooltipContent>
                    </Tooltip>
                   
                    <div className="flex-1 min-w-0">
                      <div className="text-sm font-medium truncate">
                        {project.projectLead.fullname || "Unknown"}
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {project.projectLead.email}
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-2 text-muted-foreground">
                    <User size={16} />
                    <span className="text-sm">No lead assigned</span>
                  </div>
                )}
              </TableCell>
              <TableCell>
                {project.category ? (
                  <div className="flex items-center gap-2 text-sm capitalize">
                   {project.category}
                  </div>
                ) : (
                  <span className="text-sm text-muted-foreground">—</span>
                )}
              </TableCell>
              <TableCell>
                <Badge variant={getStatusColor(project.status)}>
                  {project.status || "Active"}
                </Badge>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  );
};

export default ProjectsTable;

