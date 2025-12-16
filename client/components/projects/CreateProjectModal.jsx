"use client";

import { useState, useEffect, useMemo } from "react";
import PropTypes from "prop-types";
import { useDispatch, useSelector } from "react-redux";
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
import { api } from "@/redux/api";
import { createProject } from "@/redux/slices/projectSlice";

export default function CreateProjectModal({ open, onOpenChange, onSuccess }) {
  const dispatch = useDispatch();
  const { loading, error: projectError } = useSelector((state) => state.projects);
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    projectLeadId: "",
    status: "Active",
  });
  const [users, setUsers] = useState([]);
  const [localError, setLocalError] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    if (open) {
      fetchUsers();
      setFormData({
        name: "",
        category: "",
        projectLeadId: "",
        status: "Active",
      });
      setLocalError("");
      setSearchQuery("");
    }
  }, [open]);

  const fetchUsers = async () => {
    try {
      setLoadingUsers(true);
      const response = await api.getAllUsers({ limit: 100 });
      if (response.success) {
        setUsers(response.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setLocalError("");
  };

  const handleSelectChange = (name, value) => {
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setLocalError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLocalError("");

    // Validation
    if (!formData.name.trim()) {
      setLocalError("Project name is required");
      return;
    }
    if (!formData.projectLeadId) {
      setLocalError("Project lead is required");
      return;
    }

    try {
      const result = await dispatch(createProject({
        name: formData.name.trim(),
        category: formData.category.trim() || null,
        projectLeadId: formData.projectLeadId,
        status: formData.status,
      })).unwrap();

      if (result) {
        onSuccess?.(result);
        onOpenChange(false);
      }
    } catch (err) {
      setLocalError(err || "Failed to create project");
    }
  };

  // Filter users based on search query
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.fullname?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Create New Project</DialogTitle>
          <DialogDescription>
            Fill in the details to create a new project.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {(localError || projectError) && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
              {localError || projectError}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Project Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., Website Redesign"
              required
              maxLength={255}
            />
          </div>

          <div className="space-y-2">
              <label htmlFor="projectLeadId" className="text-sm font-medium">
                Project Lead <span className="text-red-500">*</span>
              </label>
              <Select
                value={formData.projectLeadId}
                onValueChange={(value) => handleSelectChange("projectLeadId", value)}
                disabled={loadingUsers}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder={loadingUsers ? "Loading users..." : "Select project lead"} />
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
                    {filteredUsers.length > 0 ? (
                      filteredUsers.map((user) => (
                        <SelectItem key={user.id} value={user.id}>
                          {user.fullname}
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

          <div className="grid grid-cols-2 gap-4">

          <div className="space-y-2">
            <label htmlFor="category" className="text-sm font-medium">
              Category
            </label>
           <Select
             value={formData.category}
             onValueChange={(value) => handleSelectChange("category", value)}
           >
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select a project type" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="client">Client Projects</SelectItem>
              <SelectItem value="internal">Internal Projects</SelectItem>
            </SelectContent>
           </Select>
          </div>

            <div className="space-y-2">
              <label htmlFor="status" className="text-sm font-medium">
                Status
              </label>
              <Select
                value={formData.status}
                onValueChange={(value) => handleSelectChange("status", value)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Active">Active</SelectItem>
                  <SelectItem value="On Hold">On Hold</SelectItem>
                  <SelectItem value="Completed">Completed</SelectItem>
                  <SelectItem value="Cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          
          <DialogFooter>
            <Button
              type="button"
              variant="outline"
              onClick={() => onOpenChange(false)}
              disabled={loading}
            >
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

CreateProjectModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  onSuccess: PropTypes.func,
};

