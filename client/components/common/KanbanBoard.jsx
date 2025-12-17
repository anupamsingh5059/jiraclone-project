"use client";

import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { fetchTasksByProject, updateTask } from "@/redux/slices/taskSlice";
import TaskDetailPanel from "./TaskDetailPanel";
import TaskCard from "./TaskCard";
import { getStatusColumns } from "@/lib/taskConstants";

const KanbanBoard = ({
  projectId,
  customColumns,
  onTaskClick,
  onTaskUpdate,
  showDetailPanel = true,
  taskCardProps = {},
  className,
}) => {
  const dispatch = useDispatch();
  const { tasks: tasksFromStore, loading: tasksLoading, error: tasksError } = useSelector((state) => state.tasks);
  const [draggedTask, setDraggedTask] = useState(null);
  const [draggedOverColumn, setDraggedOverColumn] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(false);

  // Fetch tasks when projectId changes
  useEffect(() => {
    if (projectId) {
      dispatch(fetchTasksByProject(projectId));
    }
  }, [projectId, dispatch]);

  // Use custom columns or default status columns
  const columns = customColumns || getStatusColumns();

  // Map API tasks to component format
  const tasks = tasksFromStore.map((task) => ({
    id: task.id,
    title: task.summary,
    description: task.description || "",
    status: task.status,
    priority: task.priority,
    assignee: task.assignee?.fullname || "Unassigned",
    dueDate: task.dueDate || null,
  }));

  const handleDragStart = (e, task) => {
    setDraggedTask(task);
    e.dataTransfer.effectAllowed = "move";
    e.dataTransfer.setData("application/json", JSON.stringify(task));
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

  const handleDrop = async (e, statusName) => {
    e.preventDefault();
    if (draggedTask && draggedTask.status !== statusName) {
      const originalTask = tasksFromStore.find((t) => t.id === draggedTask.id);
      if (originalTask) {
        const result = await dispatch(updateTask({ id: originalTask.id, data: { status: statusName } }));
        if (onTaskUpdate && result.type === "tasks/updateTask/fulfilled") {
          onTaskUpdate(result.payload);
        }
      }
    }
    setDraggedTask(null);
    setDraggedOverColumn(null);
  };

  const handleTaskClick = (task) => {

    const fullTask = tasksFromStore.find((t) => t.id === task.id);
    if (fullTask) {

      if (onTaskClick) {
        onTaskClick(fullTask);
      }

      if (showDetailPanel) {
        setSelectedTask(fullTask);
        setIsDetailPanelOpen(true);
      }
    }
  };

  const handleClosePanel = (open) => {
    setIsDetailPanelOpen(open);
    if (!open) {
      setSelectedTask(null);
    }
  };

  const getTasksByStatus = (statusName) => {
    return tasks.filter((task) => task.status === statusName);
  };

  if (tasksLoading && tasks.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading board...</div>
      </div>
    );
  }

  if (tasksError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-red-600 mb-2">Error loading tasks</div>
          <div className="text-sm text-muted-foreground">{tasksError}</div>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className={cn("h-full w-full flex gap-4 pb-4 min-w-max", className)} style={{ minWidth: 'fit-content' }}>
        {columns.map((column) => {
          const columnTasks = getTasksByStatus(column.id);

        return (
          <section
            key={column.id}
            aria-label={`${column.title} column drop zone`}
            className={cn(
              "shrink-0 w-80 h-full flex flex-col rounded-lg bg-accent/50 transition-all duration-200"
            )}
            onDragOver={(e) => handleDragOver(e, column.id)}
            onDragLeave={handleDragLeave}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            <div className="shrink-0 p-4 border-b border-border/50">
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-foreground">{column.title}</h3>
                <Badge variant="secondary" className="text-xs">
                  {columnTasks.length}
                </Badge>
              </div>
            </div>

            <div className="flex-1 p-3 space-y-2 min-h-0">
              {columnTasks.map((task) => (
                <motion.div
                  key={task.id}
                  layout
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  transition={{ duration: 0.2 }}
                >
                  <TaskCard
                    task={task}
                    onDragStart={(e) => handleDragStart(e, task)}
                    onDragEnd={handleDragEnd}
                    onClick={(e) => {
                      if (!draggedTask) {
                        handleTaskClick(task);
                      }
                    }}
                    isDragging={draggedTask?.id === task.id}
                    {...taskCardProps}
                  />
                </motion.div>
              ))}

              {columnTasks.length === 0 && (
                <div className="flex items-center justify-center h-32 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
                  Drop tasks here
                </div>
              )}
            </div>
          </section>
        );
      })}
      </div>

      {/* Task Detail Panel */}
      {showDetailPanel && (
        <TaskDetailPanel
          task={selectedTask}
          isOpen={isDetailPanelOpen}
          onClose={handleClosePanel}
          onStatusChange={async (taskId, newStatus) => {
            await dispatch(updateTask({ id: taskId, data: { status: newStatus } }));
            if (onTaskUpdate) {
              const updatedTask = tasksFromStore.find((t) => t.id === taskId);
              if (updatedTask) {
                onTaskUpdate({ ...updatedTask, status: newStatus });
              }
            }
          }}
        />
      )}
    </>
  );
};

KanbanBoard.propTypes = {
  projectId: PropTypes.string.isRequired,
  customColumns: PropTypes.arrayOf(
    PropTypes.shape({
      id: PropTypes.string.isRequired,
      title: PropTypes.string.isRequired,
      color: PropTypes.string,
    })
  ),
  onTaskClick: PropTypes.func,
  onTaskUpdate: PropTypes.func,
  showDetailPanel: PropTypes.bool,
  taskCardProps: PropTypes.object,
  className: PropTypes.string,
};

export default KanbanBoard;

