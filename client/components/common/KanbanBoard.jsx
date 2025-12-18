"use client";

import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { fetchTasksByProject, updateTask } from "@/redux/slices/taskSlice";
import { fetchProjectStatuses } from "@/redux/slices/projectSlice";
import TaskDetailPanel from "./TaskDetailPanel";
import TaskCard from "./TaskCard";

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
  const { tasks, loading: tasksLoading, error: tasksError } = useSelector((state) => state.tasks);
  const { projectStatuses, loading: statusesLoading, error: statusesError } = useSelector((state) => state.projects);
  const [draggedTask, setDraggedTask] = useState(null);
  const [selectedTask, setSelectedTask] = useState(null);
  const [isDetailPanelOpen, setIsDetailPanelOpen] = useState(false);
  

  // Fetch tasks when projectId changes
  useEffect(() => {
    if (projectId) {
      dispatch(fetchTasksByProject(projectId));
      dispatch(fetchProjectStatuses(projectId));
    }
  }, [projectId, dispatch]);

  // Use custom columns or default status columns
  const columns = projectStatuses.map((status) => ({
    id: status.id,
    title: status.name,
    color: status.color,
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
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  };

  const handleDrop = async (e, statusId) => {
    e.preventDefault();
    if (draggedTask) {
      const currentStatusId = draggedTask.statusId || draggedTask.status?.id;
      if (currentStatusId !== statusId) {
        const result = await dispatch(updateTask({ id: draggedTask.id, data: { statusId: statusId } }));
        if (result.type === "tasks/updateTask/fulfilled") {
          // Refresh tasks after update
          dispatch(fetchTasksByProject(projectId));
          if (onTaskUpdate) {
            onTaskUpdate(result.payload);
          }
        }
      }
    }
    setDraggedTask(null);
  };

  const handleTaskClick = (task) => {

    const fullTask = tasks.find((t) => t.id === task.id);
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

  const getTasksByStatus = (statusId) => {
    return tasks.filter((task) => {
      return (task.statusId === statusId) || (task.status?.id === statusId);
    });
  };

  // Show loading if statuses or tasks are still loading
  if ((statusesLoading || tasksLoading) && (projectStatuses.length === 0 || tasks.length === 0)) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-muted-foreground">Loading board...</div>
      </div>
    );
  }

  if (tasksError || statusesError) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-red-600 mb-2">Error loading board</div>
          <div className="text-sm text-muted-foreground">{tasksError || statusesError}</div>
        </div>
      </div>
    );
  }

  // Show message if no statuses are available
  if (projectStatuses.length === 0) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="text-center">
          <div className="text-muted-foreground mb-2">No statuses found for this project</div>
          <div className="text-sm text-muted-foreground">Please create project statuses first</div>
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
            onDragOver={handleDragOver}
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
          onStatusChange={async (taskId, newStatusId) => {
            const result = await dispatch(updateTask({ id: taskId, data: { statusId: newStatusId } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              // Refresh tasks after update
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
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

