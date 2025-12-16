"use client";

import { useState, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { useSelector, useDispatch } from "react-redux";
import { fetchProjects } from "@/redux/slices/projectSlice";
import { api } from "@/redux/api";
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

const WORK_TYPES = [
  { value: "task", label: "Task" },
  { value: "bug", label: "Bug" },
  { value: "story", label: "Story" },
  { value: "epic", label: "Epic" },
];

const STATUSES = [
  { value: "todo", label: "To Do" },
  { value: "inprogress", label: "In Progress" },
  { value: "done", label: "Done" },
];

export default function CreateTicketModal({ open, onOpenChange, projectId }) {
  const [formData, setFormData] = useState({
    projectId: "",
    workType: "task",
    status: "todo",
    summary: "",
    description: "",
    dueDate: "",
    assignee: "unassigned",
    labels: "none",
    fixVersions: "none",
  });
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [attachments, setAttachments] = useState([]);
  const dispatch = useDispatch();
  const { projects, loading: projectsLoading } = useSelector((state) => state.projects);
  
  useEffect(() => {
    if (open) {
      // Fetch projects if not already loaded
      if (!projects || projects.length === 0) {
        dispatch(fetchProjects({ limit: 100 }));
      }
      fetchUsers();
      setFormData({
        project: projectId || "",
        workType: "task",
        status: "todo",
        summary: "",
        description: "",
        dueDate: "",
        assignee: "unassigned",
        labels: "none",
        fixVersions: "none",
      });
      setAttachments([]);
      setSearchQuery("");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, projectId]);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const response = await api.getAllUsers({ limit: 1000 });
      if (response.success) {
        setUsers(response.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const filteredUsers = useMemo(() => {
    if (!searchQuery) return users;
    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.fullname?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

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
      const selectedProjectId = projectId || formData.projectId;
      
      if (!selectedProjectId) {
        alert("Please select a project");
        setLoading(false);
        return;
      }

      const taskData = {
        projectId: selectedProjectId,
        workType: formData.workType,
        status: formData.status,
        summary: formData.summary,
        description: formData.description || null,
        dueDate: formData.dueDate || null,
        assigneeId: formData.assignee && formData.assignee !== "unassigned" ? formData.assignee : null,
        priority: "medium",
      };

      const response = await api.createTask(taskData);
      
      if (response.success) {
        // Reset form and close modal
        setFormData({
          project: "",
          workType: "task",
          status: "todo",
          summary: "",
          description: "",
          dueDate: "",
          assignee: "unassigned",
        });
        setAttachments([]);
        onOpenChange(false);
        
        // Optionally show success message or refresh data
        console.log("Task created successfully:", response.data);
      } else {
        throw new Error(response.message || "Failed to create task");
      }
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
      });
      setAttachments([]);
      onOpenChange(false);
    }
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
                {projectsLoading ? (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    Loading projects...
                  </div>
                ) : projects && projects.length > 0 ? (
                  projects.map((project) => (
                    <SelectItem key={project.id} value={project.id}>
                      {project.name || project.key || "Untitled Project"}
                    </SelectItem>
                  ))
                ) : (
                  <div className="px-2 py-1.5 text-sm text-muted-foreground">
                    No projects available
                  </div>
                )}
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
                {STATUSES.map((status) => (
                  <SelectItem key={status.value} value={status.value}>
                    {status.label}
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
          <div className="space-y-2">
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

          {/* Assignee */}
          <div className="space-y-2">
            <label htmlFor="assignee" className="text-sm font-medium">
              Assignee
            </label>
            <Select
              value={formData.assignee}
              onValueChange={(value) => handleChange("assignee", value)}
              disabled={loading || loadingUsers}
            >
              <SelectTrigger id="assignee" className="w-full">
                <SelectValue placeholder={loadingUsers ? "Loading users..." : " unassigned"} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                className="w-(--radix-select-trigger-width)"
                onOpenAutoFocus={(e) => e.preventDefault()}
              >
                <div className="p-2 border-b sticky top-0 bg-popover z-10">
                  <Input
                    placeholder="Search users..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    onClick={(e) => e.stopPropagation()}
                    onKeyDown={(e) => e.stopPropagation()}
                    onFocus={(e) => e.stopPropagation()}
                    className="w-full"
                    autoFocus
                  />
                </div>
                <div className="max-h-[200px] overflow-y-auto">
                  <SelectItem value="unassigned"> unassigned</SelectItem>
                  {filteredUsers.length > 0 ? (
                    filteredUsers.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.fullname || user.email}
                      </SelectItem>
                    ))
                  ) : (
                    <div className="p-2 text-sm text-muted-foreground text-center">
                      No users found
                    </div>
                  )}
                </div>
              </SelectContent>
            </Select>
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

