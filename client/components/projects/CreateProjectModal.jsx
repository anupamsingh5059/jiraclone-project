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
import { X } from "lucide-react";
import { api } from "@/redux/api";
import { createProject } from "@/redux/slices/projectSlice";
import UserSelection from "@/components/teams/UserSelection";
export default function CreateProjectModal({ open, onOpenChange, onSuccess }) {
  const dispatch = useDispatch();
  const { loading, error: projectError } = useSelector((state) => state.projects);
  const { user: currentUser } = useSelector((state) => state.auth);
  const [formData, setFormData] = useState({
    name: "",
    category: "",
    projectLeadId: "",
    status: "Active",
  });
  const [users, setUsers] = useState([]);
  const [teams, setTeams] = useState([]);
  const [localError, setLocalError] = useState("");
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [loadingTeams, setLoadingTeams] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedUserIds, setSelectedUserIds] = useState([]);
  const [selectedTeamIds, setSelectedTeamIds] = useState([]);

  useEffect(() => {
    if (open) {
      fetchUsers();
      fetchTeams();
      setFormData({
        name: "",
        category: "",
        projectLeadId: currentUser?.id || "",
        status: "Active",
      });
      setLocalError("");
      setSearchQuery("");
      setSelectedUserIds([]);
      setSelectedTeamIds([]);
    }
  }, [open, currentUser?.id]);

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

  const fetchTeams = async () => {
    try {
      setLoadingTeams(true);
      const response = await api.getAllTeams({ limit: 100 });
      if (response.success) {
        setTeams(response.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch teams:", err);
    } finally {
      setLoadingTeams(false);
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
        userIds: selectedUserIds,
        teamIds: selectedTeamIds,
      })).unwrap();

      if (result) {
        onSuccess?.(result);
        onOpenChange(false);
      }
    } catch (err) {
      setLocalError(err || "Failed to create project");
    }
  };

  // Filter users based on search query (for project lead)
  const filteredUsers = useMemo(() => {
    if (!searchQuery.trim()) return users;
    const query = searchQuery.toLowerCase();
    return users.filter(
      (user) =>
        user.fullname?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
    );
  }, [users, searchQuery]);

  // Get all team member IDs from selected teams
  const teamMemberIds = useMemo(() => {
    const memberIds = new Set();
    selectedTeamIds.forEach((teamId) => {
      const team = teams.find((t) => t.id === teamId);
      if (team?.members) {
        team.members.forEach((member) => {
          memberIds.add(member.id);
        });
      }
    });
    return Array.from(memberIds);
  }, [selectedTeamIds, teams]);

  // Automatically add team members to selectedUserIds when teams are selected
  useEffect(() => {
    if (teamMemberIds.length > 0) {
      setSelectedUserIds((prev) => {
        const prevSet = new Set(prev);
        const newMembers = teamMemberIds.filter((id) => !prevSet.has(id));
        if (newMembers.length > 0) {
          return [...prev, ...newMembers];
        }
        return prev;
      });
    }
  }, [teamMemberIds]);


  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl max-h-[85vh]">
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

          <div className="grid grid-cols-2 gap-4">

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

  <div className="space-y-2">
    <label htmlFor="teams" className="text-sm font-medium">
      Select Teams
    </label>
    <Select
      value=""
      onValueChange={(value) => {
        if (value && !selectedTeamIds.includes(value)) {
          setSelectedTeamIds([...selectedTeamIds, value]);
        }
      }}
      disabled={loadingTeams}
    >
      <SelectTrigger className="w-full">
        <SelectValue placeholder={loadingTeams ? "Loading teams..." : selectedTeamIds.length > 0 ? `Selected ${selectedTeamIds.length} team(s)` : "Select teams"} />
      </SelectTrigger>
      <SelectContent>
        {teams.length > 0 ? (
          teams
            .filter((team) => !selectedTeamIds.includes(team.id))
            .map((team) => (
              <SelectItem key={team.id} value={team.id}>
                {team.name} ({team.members?.length || 0} members)
              </SelectItem>
            ))
        ) : (
          <SelectItem value="no-teams" disabled>
            No teams found
          </SelectItem>
        )}
        {teams.filter((team) => !selectedTeamIds.includes(team.id)).length === 0 && teams.length > 0 && (
          <SelectItem value="all-selected" disabled>
            All available teams selected
          </SelectItem>
        )}
      </SelectContent>
    </Select>
    {selectedTeamIds.length > 0 && (
      <div className="flex flex-wrap gap-2 mt-2">
        {selectedTeamIds.map((teamId) => {
          const team = teams.find((t) => t.id === teamId);
          if (!team) return null;
          return (
            <div
              key={teamId}
              className="flex items-center gap-2 px-2 py-1 bg-muted rounded-md text-sm"
            >
              <span>{team.name}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => {
                  const newTeamIds = selectedTeamIds.filter((id) => id !== teamId);
                  setSelectedTeamIds(newTeamIds);
                  
                  // Remove team members from selectedUserIds if they're not in other selected teams
                  const remainingTeamMemberIds = new Set();
                  newTeamIds.forEach((tid) => {
                    const t = teams.find((t) => t.id === tid);
                    if (t?.members) {
                      t.members.forEach((member) => {
                        remainingTeamMemberIds.add(member.id);
                      });
                    }
                  });
                  
                  // Get members of the removed team
                  const removedTeamMemberIds = team?.members?.map((m) => m.id) || [];
                  
                  // Remove members that are not in any remaining team
                  setSelectedUserIds((prev) => {
                    return prev.filter((userId) => {
                      // Keep if it's in a remaining team, or if it's not a member of the removed team
                      return remainingTeamMemberIds.has(userId) || !removedTeamMemberIds.includes(userId);
                    });
                  });
                }}
                className="h-4 w-4 p-0 opacity-70 hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          );
        })}
      </div>
    )}
  </div>
  </div>
  <div className="space-y-2">
            <label className="text-sm font-medium">
              Select Users to be added to the project
            </label>
            <UserSelection
              selectedUserIds={selectedUserIds}
              onSelectionChange={setSelectedUserIds}
              excludedUserIds={teamMemberIds}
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

