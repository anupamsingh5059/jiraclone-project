"use client";

import { useState, useEffect } from "react";
import PropTypes from "prop-types";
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
import { api } from "@/redux/api";
import UserSelection from "./UserSelection";

export default function CreateTeamModal({ open, onOpenChange, team, onSuccess }) {
  const [formData, setFormData] = useState({ name: "" });
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const isEditMode = !!team;

  useEffect(() => {
    if (open) {
      if (team) {
        // Edit mode
        setFormData({ name: team.name || "" });
        setSelectedUserIds(team.members?.map((m) => m.id) || []);
      } else {
        // Create mode
        setFormData({ name: "" });
        setSelectedUserIds([]);
      }
      setError("");
    }
  }, [open, team]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
    setError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    if (!formData.name.trim()) {
      setError("Team name is required");
      return;
    }

    try {
      setLoading(true);

      if (isEditMode) {
        // Get current member IDs
        const currentMemberIds = team.members?.map((m) => m.id) || [];
        
        // Find users to add and remove
        const usersToAdd = selectedUserIds.filter(
          (id) => !currentMemberIds.includes(id)
        );
        const usersToRemove = currentMemberIds.filter(
          (id) => !selectedUserIds.includes(id)
        );

        // Update team info
        const updateResult = await api.updateTeam(team.id, {
          name: formData.name.trim(),
        });

        if (!updateResult.success) {
          setError(updateResult.message || "Failed to update team");
          return;
        }

        // Add new users
        if (usersToAdd.length > 0) {
          await api.addUsersToTeam(team.id, usersToAdd);
        }

        // Remove users
        if (usersToRemove.length > 0) {
          await api.removeUsersFromTeam(team.id, usersToRemove);
        }
      } else {
        // Create mode
        const result = await api.createTeam({
          name: formData.name.trim(),
          userIds: selectedUserIds,
        });

        if (!result.success) {
          setError(result.message || "Failed to create team");
          return;
        }
      }

      onSuccess?.();
      onOpenChange(false);
    } catch (err) {
      setError(err?.message || `Failed to ${isEditMode ? "update" : "create"} team`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl min-h-[50vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEditMode ? "Edit Team" : "Create New Team"}</DialogTitle>
          <DialogDescription>
            {isEditMode
              ? "Update team details and manage members."
              : "Create a new team and add members to collaborate on projects."}
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {error && (
            <div className="p-3 text-sm text-red-600 bg-red-50 border border-red-200 rounded-md">
              {error}
            </div>
          )}

          <div className="space-y-2">
            <label htmlFor="name" className="text-sm font-medium">
              Team Name <span className="text-red-500">*</span>
            </label>
            <Input
              id="name"
              name="name"
              type="text"
              value={formData.name}
              onChange={handleChange}
              placeholder="e.g., Development Team"
              required
              maxLength={100}
            />
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium">
              Team Members
            </label>
            <UserSelection
              selectedUserIds={selectedUserIds}
              onSelectionChange={setSelectedUserIds}
            />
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
              {loading
                ? isEditMode
                  ? "Saving..."
                  : "Creating..."
                : isEditMode
                ? "Save Changes"
                : "Create Team"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

CreateTeamModal.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  team: PropTypes.object,
  onSuccess: PropTypes.func,
};

