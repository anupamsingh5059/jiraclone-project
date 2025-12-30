"use client";

import PropTypes from "prop-types";
import { useState, useEffect } from "react";
import { useSelector, useDispatch } from "react-redux";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";
import { fetchTasksByProject, updateTask } from "@/redux/slices/taskSlice";
import { fetchProjectStatuses, addCustomStatus, updateCustomStatus, deleteCustomStatus, moveStatus } from "@/redux/slices/projectSlice";
import TaskDetailPanel from "./TaskDetailPanel";
import TaskCard from "./TaskCard";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/DropdownMenu";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { MoreVertical, Plus, X } from "lucide-react";
import DeleteDialog from "@/components/admin/DeleteDialog";

const KanbanBoard = ({
  projectId,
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
  const [isCreatingNewColumn, setIsCreatingNewColumn] = useState(false);
  const [newColumnTitle, setNewColumnTitle] = useState("");
  const [editingColumnId, setEditingColumnId] = useState(null);
  const [editingColumnTitle, setEditingColumnTitle] = useState("");
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [columnToDelete, setColumnToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  

  // Fetch tasks when projectId changes
  useEffect(() => {
    if (projectId) {
      dispatch(fetchTasksByProject(projectId));
      dispatch(fetchProjectStatuses(projectId));
    }
  }, [projectId, dispatch]);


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

  const handleCreateNewColumn = () => {
    setIsCreatingNewColumn(true);
    setNewColumnTitle("");
  };

  const handleSaveNewColumn = async () => {
    if (!newColumnTitle.trim()) {
      handleCancelNewColumn();
      return;
    }

    const title = newColumnTitle.trim();

    const result = await dispatch(addCustomStatus({
      projectId,
      statusData: {
        name: title,
      }
    }));
    
    if (result.type === "projects/addCustomStatus/fulfilled") {
      // Refresh project statuses to show the new column
      dispatch(fetchProjectStatuses(projectId));
      setIsCreatingNewColumn(false);
      setNewColumnTitle("");
    } else {
      // Handle error - keep the column open for retry
      console.error("Failed to create column:", result.error);
    }
  };

  const handleCancelNewColumn = () => {
    setIsCreatingNewColumn(false);
    setNewColumnTitle("");
  };

  const handleNewColumnKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveNewColumn();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancelNewColumn();
    }
  };

  const handleNewColumnBlur = (e) => {
    // Only save if clicking outside and there's content
    setTimeout(() => {
      if (newColumnTitle.trim() && document.activeElement !== e.target) {
        handleSaveNewColumn();
      } else if (!newColumnTitle.trim()) {
        handleCancelNewColumn();
      }
    }, 200);
  };

  const handleStartEditingColumn = (column) => {
    setEditingColumnId(column.id);
    setEditingColumnTitle(column.name || "");
  };

  const handleSaveColumnEdit = async () => {
    if (!editingColumnTitle.trim() || !editingColumnId) {
      setEditingColumnId(null);
      setEditingColumnTitle("");
      return;
    }

    const column = projectStatuses.find(c => c.id === editingColumnId);
    if (!column || column.name === editingColumnTitle.trim()) {
      setEditingColumnId(null);
      setEditingColumnTitle("");
      return;
    }

    const result = await dispatch(updateCustomStatus({
      projectId,
      statusId: editingColumnId,
      statusData: {
        name: editingColumnTitle.trim()
      }
    }));

    if (result.type === "projects/updateCustomStatus/fulfilled") {
      dispatch(fetchProjectStatuses(projectId));
      setEditingColumnId(null);
      setEditingColumnTitle("");
    } else {
      console.error("Failed to update column:", result.error);
    }
  };

  const handleCancelColumnEdit = () => {
    setEditingColumnId(null);
    setEditingColumnTitle("");
  };

  const handleColumnTitleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSaveColumnEdit();
    } else if (e.key === "Escape") {
      e.preventDefault();
      handleCancelColumnEdit();
    }
  };

  const handleColumnTitleBlur = (e) => {
    setTimeout(() => {
      if (editingColumnTitle.trim() && document.activeElement !== e.target) {
        handleSaveColumnEdit();
      } else {
        handleCancelColumnEdit();
      }
    }, 200);
  };

  const handleDeleteColumn = (column) => {
    setColumnToDelete(column);
    setDeleteDialogOpen(true);
  };

  const handleConfirmDelete = async () => {
    if (!columnToDelete) return;

    setIsDeleting(true);
    const result = await dispatch(deleteCustomStatus({
      projectId,
      statusId: columnToDelete.id
    }));

    if (result.type === "projects/deleteCustomStatus/fulfilled") {
      // Refresh project statuses to remove the deleted column
      dispatch(fetchProjectStatuses(projectId));
      // Refresh tasks to update any tasks that were moved to default status
      dispatch(fetchTasksByProject(projectId));
      setDeleteDialogOpen(false);
      setColumnToDelete(null);
    } else {
      console.error("Failed to delete column:", result.error);
      // Show error message to user
      alert(result.error || "Failed to delete column. Please try again.");
    }
    setIsDeleting(false);
  };

  const handleMoveColumnLeft = async (column) => {
    if (!column?.id) return;

    const result = await dispatch(moveStatus({
      projectId,
      statusId: column.id,
      direction: 'left'
    }));

    if (result.type === "projects/moveStatus/fulfilled") {
      // Statuses are already updated in Redux state from the backend response
      // The backend returns sorted statuses, so no need to manually refresh
    } else {
      console.error("Failed to move column left:", result.error);
    }
  };

  const handleMoveColumnRight = async (column) => {
    console.log("handleMoveColumnRight", column);
    if (!column?.id) return;

    const result = await dispatch(moveStatus({
      projectId,
      statusId: column.id,
      direction: 'right'
    }));

    if (result.type === "projects/moveStatus/fulfilled") {
      // Statuses are already updated in Redux state from the backend response
      // The backend returns sorted statuses, so no need to manually refresh
    } else {
      console.error("Failed to move column right:", result.error);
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
        {projectStatuses.map((column) => {
          const columnTasks = getTasksByStatus(column.id);

        return (
          <section
            key={column.id}
            aria-label={`${column.name} column drop zone`}
            className={cn(
              "shrink-0 w-80 h-full flex flex-col rounded-lg bg-accent/50 transition-all duration-200"
            )}
            onDragOver={handleDragOver}
            onDrop={(e) => handleDrop(e, column.id)}
          >
            <div className="shrink-0 p-4 border-b border-border/50">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 flex-1">
                  {editingColumnId === column.id ? (
                    <Input
                      autoFocus
                      value={editingColumnTitle}
                      onChange={(e) => setEditingColumnTitle(e.target.value)}
                      onKeyDown={handleColumnTitleKeyDown}
                      onBlur={handleColumnTitleBlur}
                      className="h-8 flex-1"
                    />
                  ) : (
                    <button
                      type="button"
                      className="font-semibold text-foreground cursor-pointer hover:text-primary transition-colors text-left"
                      onClick={() => handleStartEditingColumn(column)}
                      onKeyDown={(e) => {
                        if (e.key === "Enter" || e.key === " ") {
                          e.preventDefault();
                          handleStartEditingColumn(column);
                        }
                      }}
                      title="Click to edit"
                    >
                      {column.name}
                    </button>
                  )}
                  <Badge variant="secondary" className="text-xs">
                    {columnTasks.length}
                  </Badge>
                </div>
                {editingColumnId !== column.id && (
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 w-8 p-0"
                      >
                        <MoreVertical size={16} />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={() => handleStartEditingColumn(column)}>Edit Column</DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleMoveColumnLeft(column)}
                        disabled={projectStatuses.findIndex(s => s.id === column.id) <= 0}
                      >
                        Move Column Left
                      </DropdownMenuItem>
                      <DropdownMenuItem 
                        onClick={() => handleMoveColumnRight(column)}
                        disabled={projectStatuses.findIndex(s => s.id === column.id) >= projectStatuses.length - 1}
                      >
                        Move Column Right
                      </DropdownMenuItem>

                      {(() => {
                        const status = projectStatuses.find(s => s.id === column.id);
                        const isDeletable = status && status.isDeletable && !status.isDefault;
                        return isDeletable ? (
                          <DropdownMenuItem 
                            className="text-red-600 focus:text-red-600"
                            onClick={() => handleDeleteColumn(column)}
                          >
                            Delete
                          </DropdownMenuItem>
                        ) : null;
                      })()}
                    </DropdownMenuContent>
                  </DropdownMenu>
                )}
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
                    projectStatuses={projectStatuses}
                    projectId={projectId}
                    onPriorityChange={async (taskId, newPriority) => {
                      const result = await dispatch(updateTask({ id: taskId, data: { priority: newPriority } }));
                      if (result.type === "tasks/updateTask/fulfilled") {
                        dispatch(fetchTasksByProject(projectId));
                        if (onTaskUpdate) {
                          onTaskUpdate(result.payload);
                        }
                      }
                    }}
                    onTaskDelete={async (taskId) => {
                      // Close detail panel if the deleted task is currently selected
                      if (selectedTask && selectedTask.id === taskId) {
                        setIsDetailPanelOpen(false);
                        setSelectedTask(null);
                      }
                      // Refresh tasks after deletion
                      dispatch(fetchTasksByProject(projectId));
                    }}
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
      
      {/* New Column Being Created */}
      {isCreatingNewColumn && (
        <section
          className="shrink-0 w-80 h-full flex flex-col rounded-lg bg-accent/50 transition-all duration-200"
        >
          <div className="shrink-0 p-4 border-b border-border/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 flex-1">
                <Input
                  autoFocus
                  value={newColumnTitle}
                  onChange={(e) => setNewColumnTitle(e.target.value)}
                  onKeyDown={handleNewColumnKeyDown}
                  onBlur={handleNewColumnBlur}
                  placeholder="Column title..."
                  className="h-8 flex-1"
                />
                <Badge variant="secondary" className="text-xs">
                  0
                </Badge>
              </div>
              <Button
                variant="ghost"
                size="sm"
                className="h-8 w-8 p-0 ml-2"
                onClick={handleCancelNewColumn}
              >
                <X size={16} />
              </Button>
            </div>
          </div>
          <div className="flex-1 p-3 space-y-2 min-h-0">
            <div className="flex items-center justify-center h-32 text-muted-foreground text-sm border-2 border-dashed rounded-lg">
              Drop tasks here
            </div>
          </div>
        </section>
      )}

      {/* Add Column Icon Button */}
      {!isCreatingNewColumn && (
        <div className="shrink-0 ">
          <Button
            variant="ghost"
            size="sm"
            className="h-8 w-8 p-0 rounded-full hover:bg-accent"
            onClick={handleCreateNewColumn}
            title="Add Column"
          >
            <Plus size={20} className="text-muted-foreground" />
          </Button>
        </div>
      )}
      </div>

      {/* Delete Column Dialog */}
      <DeleteDialog
        open={deleteDialogOpen}
        onOpenChange={(open) => {
          setDeleteDialogOpen(open);
          if (!open) {
            setColumnToDelete(null);
            setIsDeleting(false);
          }
        }}
        title="Delete Column"
        description={`Are you sure you want to delete "${columnToDelete?.title}"? All tasks in this column will be moved to the default status. This action cannot be undone.`}
        itemName={columnToDelete?.title}
        loading={isDeleting}
        onConfirm={handleConfirmDelete}
      />

      {/* Task Detail Panel */}
      {showDetailPanel && (
        <TaskDetailPanel
          task={selectedTask}
          isOpen={isDetailPanelOpen}
          onClose={handleClosePanel}
          projectStatuses={projectStatuses}
          onStatusChange={async (taskId, newStatusId) => {
            // Optimistic update: immediately update selectedTask with new status
            if (selectedTask && selectedTask.id === taskId) {
              const newStatus = projectStatuses.find(s => s.id === newStatusId);
              if (newStatus) {
                setSelectedTask({
                  ...selectedTask,
                  statusId: newStatusId,
                  status: newStatus
                });
              }
            }
            
            const result = await dispatch(updateTask({ id: taskId, data: { statusId: newStatusId } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              // Update with server response to ensure consistency
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
              }
            } else if (result.type === "tasks/updateTask/rejected") {
              // Revert optimistic update on error
              if (selectedTask && selectedTask.id === taskId) {
                const fullTask = tasks.find((t) => t.id === taskId);
                if (fullTask) {
                  setSelectedTask(fullTask);
                }
              }
            }
          }}
          onAssigneeChange={async (taskId, newAssigneeId) => {
            const result = await dispatch(updateTask({ id: taskId, data: { assigneeId: newAssigneeId || null } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              // Update selected task if it's the one being edited
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
              // Refresh tasks to ensure UI updates everywhere
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
              }
            }
          }}
          onSummaryChange={async (taskId, newSummary) => {
            const result = await dispatch(updateTask({ id: taskId, data: { summary: newSummary } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
              }
            }
          }}
          onDescriptionChange={async (taskId, newDescription) => {
            const result = await dispatch(updateTask({ id: taskId, data: { description: newDescription } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
              }
            }
          }}
          onDueDateChange={async (taskId, newDueDate) => {
            const result = await dispatch(updateTask({ id: taskId, data: { dueDate: newDueDate } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
              dispatch(fetchTasksByProject(projectId));
              if (onTaskUpdate) {
                onTaskUpdate(result.payload);
              }
            }
          }}
          onPriorityChange={async (taskId, newPriority) => {
            const result = await dispatch(updateTask({ id: taskId, data: { priority: newPriority } }));
            if (result.type === "tasks/updateTask/fulfilled") {
              if (selectedTask && selectedTask.id === taskId) {
                setSelectedTask(result.payload);
              }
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
  onTaskClick: PropTypes.func,
  onTaskUpdate: PropTypes.func,
  showDetailPanel: PropTypes.bool,
  taskCardProps: PropTypes.object,
  className: PropTypes.string,
};

export default KanbanBoard;

