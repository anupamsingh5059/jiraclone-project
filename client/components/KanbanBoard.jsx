"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { GripVertical, User, Calendar } from "lucide-react";
import { Card, CardContent } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

const COLUMNS = [
  { id: "todo", title: "To Do"},
  { id: "inprogress", title: "In Progress"},
  { id: "inreview", title: "In Review"},
  { id: "done", title: "Done" },
];

const PRIORITIES = {
  high: { label: "High", color: "destructive" },
  medium: { label: "Medium", color: "warning" },
  low: { label: "Low", color: "info" },
};

const KanbanBoard = ({ projectId: _projectId }) => {
  const [tasks, setTasks] = useState([
    {
      id: "1",
      title: "Design user interface",
      description: "Create mockups for the dashboard",
      status: "todo",
      priority: "high",
      assignee: "John Doe",
      dueDate: "2024-01-15",
    },
    {
      id: "2",
      title: "Implement authentication",
      description: "Add login and signup functionality",
      status: "inprogress",
      priority: "high",
      assignee: "Jane Smith",
      dueDate: "2024-01-20",
    },
    {
      id: "3",
      title: "Write API documentation",
      description: "Document all endpoints",
      status: "todo",
      priority: "medium",
      assignee: "Bob Johnson",
      dueDate: "2024-01-25",
    },
    {
      id: "4",
      title: "Setup database",
      description: "Configure PostgreSQL database",
      status: "done",
      priority: "high",
      assignee: "Alice Williams",
      dueDate: "2024-01-10",
    },
  ]);

  const [draggedTask, setDraggedTask] = useState(null);
  const [draggedOverColumn, setDraggedOverColumn] = useState(null);

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/json", JSON.stringify(task));
    // Add a slight delay to allow the drag image to be set
    setTimeout(() => {
      if (e.target) {
        e.target.style.opacity = "0.5";
      }
    }, 0);
  };

  const handleDragEnd = (e) => {
    if (e.target) {
      e.target.style.opacity = "1";
    }
    setDraggedTask(null);
    setDraggedOverColumn(null);
  };

  const handleDragOver = (e, columnId) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setDraggedOverColumn(columnId);
  };

  const handleDragLeave = () => {
    setDraggedOverColumn(null);
  };

  const handleDrop = (e, columnId) => {
    e.preventDefault();
    if (draggedTask && draggedTask.status !== columnId) {
      setTasks((prevTasks) =>
        prevTasks.map((task) =>
          task.id === draggedTask.id ? { ...task, status: columnId } : task
        )
      );
    }
    setDraggedTask(null);
    setDraggedOverColumn(null);
  };

  const getTasksByStatus = (status) => {
    return tasks.filter((task) => task.status === status);
  };

  return (
    <div className="h-full flex gap-4 overflow-x-auto pb-4">
      {COLUMNS.map((column) => {
        const columnTasks = getTasksByStatus(column.id);
        const isDraggedOver = draggedOverColumn === column.id;

        return (
          <div
            key={column.id}
            role="group"
            aria-label={`${column.title} column drop zone`}
            className={cn(
              "shrink-0 w-80 h-full flex flex-col rounded-lg border-2 transition-all duration-200",
              isDraggedOver && "ring-2 ring-primary ring-offset-2 scale-105"
            )}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
            onKeyDown={(e) => {
              // Support keyboard navigation for drop zones (drag and drop is primarily mouse/touch)
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
              }
            }}
            onTouchStart={(e) => {
              // Support touch interaction for drop zones
              e.preventDefault();
            }}
          >
            <div className="shrink-0 p-4 border-b border-border/50 bg-background/50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">{column.title}</h3>
                <Badge variant="secondary" className="text-xs">
                  {columnTasks.length}
                </Badge>
              </div>
            </div>

            <div className="flex-1 p-3 space-y-3 overflow-y-auto min-h-0">
              {columnTasks.map((task) => (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <div
                    role="button"
                    tabIndex={0}
                    draggable
                    aria-label={`Task: ${task.title}. ${task.description}. Priority: ${task.priority}. Assignee: ${task.assignee}. Due date: ${new Date(task.dueDate).toLocaleDateString()}`}
                    onDragStart={(e) => handleDragStart(e, task)}
                    onDragEnd={handleDragEnd}
                    onKeyDown={(e) => {
                      if (e.key === "Enter" || e.key === " ") {
                        e.preventDefault();
                      }
                    }}
                    onTouchStart={(e) => {
                      // Support touch interaction for draggable tasks
                      e.preventDefault();
                    }}
                    className={cn(
                      "cursor-grab active:cursor-grabbing focus:outline-none focus:ring-2 focus:ring-primary focus:ring-offset-2"
                    )}
                  >
                  <Card
                    className={cn(
                      "hover:shadow-lg transition-all duration-200",
                      "hover:scale-[1.02] active:scale-[0.98]",
                      "border-2 hover:border-primary/50",
                      "select-none"
                    )}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start gap-2 mb-3">
                        <GripVertical
                          size={16}
                          className="text-muted-foreground mt-1 shrink-0"
                        />
                        <div className="flex-1 min-w-0">
                          <h4 className="font-semibold text-sm mb-1 line-clamp-2">
                            {task.title}
                          </h4>
                          <p className="text-xs text-muted-foreground line-clamp-2">
                            {task.description}
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between mb-3">
                        <Badge
                          variant={PRIORITIES[task.priority]?.color || "secondary"}
                          className="text-xs"
                        >
                          {PRIORITIES[task.priority]?.label || task.priority}
                        </Badge>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <User size={12} />
                          <span className="truncate max-w-[100px]">{task.assignee}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar size={12} />
                          <span>{new Date(task.dueDate).toLocaleDateString()}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                  </div>
                </motion.div>
              ))}

              {columnTasks.length === 0 && (
                <div className="flex items-center justify-center h-32 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
                  Drop tasks here
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
};

export default KanbanBoard;

