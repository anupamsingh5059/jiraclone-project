"use client";

import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { fetchProjects, fetchProjectStatuses } from "@/redux/slices/projectSlice";
import { createTask as createTaskAction } from "@/redux/slices/taskSlice";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { ExternalLink, Upload, X } from "lucide-react";
import AssigneeSelector from "@/components/common/AssigneeSelector";

const WORK_TYPES = [
  { value: "task", label: "Task" },
  { value: "bug", label: "Bug" },
  { value: "story", label: "Story" },
  { value: "epic", label: "Epic" },
];

export default function CreateTicketModal({ open, onOpenChange, projectId }) {
  const [formData, setFormData] = useState({
    project: "",
    workType: "task",
    status: "", // Will be set to statusId, empty means use default
    summary: "",
    description: "",
    dueDate: "",
    assignee: "unassigned",
    priority: "medium",
  });
  const [loading, setLoading] = useState(false);
  const [attachments, setAttachments] = useState([]);
  const dispatch = useDispatch();
  const { projects, loading: projectsLoading } = useSelector((state) => state.projects);
  const { user } = useSelector((state) => state.auth);
  const { projectStatuses } = useSelector((state) => state.projects);
  
  useEffect(() => {
    if (open) {
      // Fetch projects if not already loaded
      if (!projects || projects.length === 0) {
        dispatch(fetchProjects({ limit: 100 }));
      }
      // Fetch project statuses if projectId is provided
      if (projectId) {
        dispatch(fetchProjectStatuses(projectId));
      }
      setFormData({
        project: projectId || "",
        workType: "task",
        status: "todo",
        summary: "",
        description: "",
        dueDate: "",
        assignee: "unassigned",
        priority: "medium",
      });
      setAttachments([]);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId]);


  const handleChange = (field, value) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const handleFileChange = (e) => {
    const files = Array.from(e.target.files).map((file) => ({
      file,
      id: `${file.name}-${file.size}-${file.lastModified}-${Date.now()}-${Math.random()}`,
    }));
    setAttachments((prev) => [...prev, ...files]);
  };

  const removeAttachment = (id) => {
    setAttachments((prev) => prev.filter((item) => item.id !== id));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      // Use projectId from props if available, otherwise use formData.project
      const selectedProjectId = projectId || formData.project;
      
      if (!selectedProjectId) {
        alert("Please select a project");
        setLoading(false);
        return;
      }

      // Check if user is authenticated
      if (!user?.id) {
        alert("You must be logged in to create a task");
        setLoading(false);
        return;
      }

      // Create FormData for file uploads
      const formDataToSend = new FormData();
      
      // Add all form fields to FormData
      formDataToSend.append("projectId", selectedProjectId);
      formDataToSend.append("workType", formData.workType);
      if (formData.status) {
        formDataToSend.append("statusId", formData.status);
      }
      formDataToSend.append("summary", formData.summary);
      
      if (formData.description) {
        formDataToSend.append("description", formData.description);
      }
      
      if (formData.dueDate) {
        formDataToSend.append("dueDate", formData.dueDate);
      }
      
      if (formData.assignee && formData.assignee !== "unassigned") {
        formDataToSend.append("assigneeId", formData.assignee);
      }
      
      formDataToSend.append("priority", formData.priority || "medium");

      // Add attachment files
      if (attachments && attachments.length > 0) {
        attachments.forEach((attachment) => {
          formDataToSend.append("attachments", attachment.file);
        });
      }

      // Use Redux action to create task (automatically updates store)
      await dispatch(createTaskAction(formDataToSend));
      
      // Reset form and close modal
      setFormData({
        project: "",
        workType: "task",
        status: "", // Will be set to statusId, empty means use default
        summary: "",
        description: "",
        dueDate: "",
        assignee: "unassigned",
        priority: "medium",
      });
      setAttachments([]);
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating task:", error);
      alert(error.message || "Failed to create task. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleClose = () => {
    if (!loading) {
      setFormData({
        project: "",
        workType: "task",
        status: "todo",
        summary: "",
        description: "",
        dueDate: "",
        assignee: "unassigned",
        priority: "medium",
      });
      setAttachments([]);
      onOpenChange(false);
    }
  };

  const renderProjectOptions = () => {
    if (projectsLoading) {
      return (
        <div className="px-2 py-1.5 text-sm text-muted-foreground">
          Loading projects...
        </div>
      );
    }
    
    if (projects && projects.length > 0) {
      return projects.map((project) => (
        <SelectItem key={project.id} value={project.id}>
          {project.name || project.key || "Untitled Project"}
        </SelectItem>
      ));
    }
    
    return (
      <div className="px-2 py-1.5 text-sm text-muted-foreground">
        No projects available
      </div>
    );
  };

  return (
    <Dialog open={open} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-[600px] max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create Task</DialogTitle>
          <DialogDescription>
            Required fields are marked with an asterisk *
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Project */}
          <div className="space-y-2">
            <label htmlFor="project" className="text-sm font-medium">
              Project <span className="text-destructive">*</span>
            </label>
            <Select
              value={formData.project}
              onValueChange={(value) => handleChange("project", value)}
              disabled={loading}
            >
              <SelectTrigger id="project" className="w-full">
                <SelectValue placeholder="Select a project" />
              </SelectTrigger>
              <SelectContent>
                {renderProjectOptions()}
              </SelectContent>
            </Select>
          </div>

          {/* Work Type */}
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <label htmlFor="workType" className="text-sm font-medium">
                Work type <span className="text-destructive">*</span>
              </label>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                }}
                className="text-xs text-primary hover:underline flex items-center gap-1 bg-transparent border-0 p-0 cursor-pointer"
              >
                Learn about work types
                <ExternalLink size={12} />
              </button>
            </div>
            <Select
              value={formData.workType}
              onValueChange={(value) => handleChange("workType", value)}
              disabled={loading}
            >
              <SelectTrigger id="workType" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {WORK_TYPES.map((type) => (
                  <SelectItem key={type.value} value={type.value}>
                    {type.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          {/* Status */}
          <div className="space-y-2">
            <label htmlFor="status" className="text-sm font-medium">
              Status
            </label>
            <Select
              value={formData.status}
              onValueChange={(value) => handleChange("status", value)}
              disabled={loading}
            >
              <SelectTrigger id="status" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {projectStatuses.map((status) => (
                  <SelectItem key={status.id} value={status.id}>
                    {status.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              This is the initial status upon creation
            </p>
          </div>

          {/* Summary */}
          <div className="space-y-2">
            <label htmlFor="summary" className="text-sm font-medium">
              Summary <span className="text-destructive">*</span>
            </label>
            <Input
              id="summary"
              placeholder="Summary is required"
              value={formData.summary}
              onChange={(e) => handleChange("summary", e.target.value)}
              required
              disabled={loading}
            />
          </div>

          {/* Description */}
          <div className="space-y-2">
            <label htmlFor="description" className="text-sm font-medium">
              Description
            </label>
            <textarea
              id="description"
              placeholder="Enter description"
              value={formData.description}
              onChange={(e) => handleChange("description", e.target.value)}
              disabled={loading}
              rows={4}
              className="flex w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 resize-none"
            />
          </div>

          {/* Due Date */}
          <div className="space-y-2 flex items-center gap-20">
            {/* Assignee */}
            <div className="flex items-center gap-2">
            <label htmlFor="assignee" className="text-sm font-medium">
              Assignee
            </label>
            <AssigneeSelector
              value={formData.assignee}
              onChange={(value) => handleChange("assignee", value || "unassigned")}
              disabled={loading}
              mode="select"
              showAvatar={true}
            />
          </div>

            <div>
            <label htmlFor="dueDate" className="text-sm font-medium">
              Due date
            </label>
            <Input
              id="dueDate"
              type="date"
              value={formData.dueDate}
              onChange={(e) => handleChange("dueDate", e.target.value)}
              disabled={loading}
              placeholder="Select date"
            />
            </div>

          </div>



          {/* Attachment */}
          <div className="space-y-2">
            <label htmlFor="attachment" className="text-sm font-medium">
              Attachment
            </label>
            <div className="border-2 border-dashed rounded-md p-4">
              <input
                type="file"
                id="attachment"
                multiple
                onChange={handleFileChange}
                disabled={loading}
                className="hidden"
              />
              <label
                htmlFor="attachment"
                className="flex flex-col items-center justify-center cursor-pointer"
              >
                <Upload size={24} className="text-muted-foreground mb-2" />
                <span className="text-sm text-muted-foreground mb-1">
                  Drop files to attach or
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={(e) => {
                    e.preventDefault();
                    document.getElementById("attachment")?.click();
                  }}
                  disabled={loading}
                >
                  Browse
                </Button>
              </label>
              {attachments.length > 0 && (
                <div className="mt-4 space-y-2">
                  {attachments.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between p-2 bg-muted rounded-md"
                    >
                      <span className="text-sm truncate flex-1">{item.file.name}</span>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="h-6 w-6"
                        onClick={() => removeAttachment(item.id)}
                        disabled={loading}
                      >
                        <X size={14} />
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={handleClose}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              loading={loading}
              disabled={!formData.project || !formData.summary}
            >
              Create
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

CreateTicketModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  projectId: PropTypes.string,
};

