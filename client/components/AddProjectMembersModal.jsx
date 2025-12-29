"use client";

import { useState, useEffect } from "react";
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
import { Card } from "@/components/ui/Card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Checkbox } from "@/components/ui/Checkbox";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Loader2, X, Check } from "lucide-react";
import { useDispatch } from "react-redux";
import { fetchProjectById } from "@/redux/slices/projectSlice";
import { api } from "@/redux/api";
import { cn } from "@/lib/utils";

const getInitials = (name = "") => {
  return name
    .trim()
    .split(/\s+/)
    .map((word) => word[0]?.toUpperCase() || "")
    .slice(0, 2)
    .join("");
};

export default function AddProjectMembersModal({
  open,
  onOpenChange,
  projectId,
  alreadyAssignedIds = [], // array of user IDs already in the project
}) {
  const dispatch = useDispatch();

  const [search, setSearch] = useState("");
  const [users, setUsers] = useState([]);
  const [selected, setSelected] = useState([]); // will contain full user objects
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Pre-select already assigned users when modal opens
  useEffect(() => {
    if (open && alreadyAssignedIds.length > 0 && users.length > 0) {
      const preSelected = users.filter((u) => alreadyAssignedIds.includes(u.id));
      setSelected(preSelected);
    }
  }, [open, users, alreadyAssignedIds]);

  // Reset when modal closes
  useEffect(() => {
    if (!open) {
      setSearch("");
      setSelected([]);
    }
  }, [open]);

  // Fetch all users (with optional search)
  useEffect(() => {
    if (!open) {
      setUsers([]);
      return;
    }

    const controller = new AbortController();
    setLoading(true);

    const fetchUsers = async () => {
      try {
        const res = await api.getAllUsers(
          {
            search: search?.length >= 2 ? search : undefined,
            limit: 1000,
          },
          { signal: controller.signal }
        );

        if (res?.success) {
          setUsers(res.data || []);
        }
      } catch (err) {
        if (err.name !== "AbortError") console.error(err);
      } finally {
        setLoading(false);
      }
    };

    fetchUsers();

    return () => controller.abort();
  }, [open, search]);

  const toggleUser = (user) => {
    // If already assigned → don't allow unchecking (optional - you can remove this if you want)
    if (alreadyAssignedIds.includes(user.id)) return;

    setSelected((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
  };

  const handleAddMembers = async () => {
    // Only send users that are NOT already assigned
    const newUserIds = selected
      .filter((u) => !alreadyAssignedIds.includes(u.id))
      .map((u) => u.id);

    if (newUserIds.length === 0) {
      // Nothing new to add → just close
      onOpenChange(false);
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.addProjectMembers(projectId, { userIds: newUserIds });

      if (res?.success || res?.status === 200 || res?.ok) {
        dispatch(fetchProjectById(projectId));
        onOpenChange(false);
      } else {
        console.error("Failed to add members:", res);
      }
    } catch (err) {
      console.error("Failed to add members:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const isAlreadyAssigned = (userId) => alreadyAssignedIds.includes(userId);

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg max-h-[90vh] flex flex-col">
        <DialogHeader>
          <DialogTitle>Add people to project</DialogTitle>
          <DialogDescription>
            Select users to add. Already added members are shown but cannot be removed here.
          </DialogDescription>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto py-5 space-y-6">
          <Card className="p-0 border">
            <div className="p-3 border-b flex items-center gap-2">
              <Input
                placeholder="Search users..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full border-none focus-visible:ring-0 focus-visible:ring-offset-0"
              />
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={() => setSearch("")}
                className="h-8 w-8 p-0 shrink-0"
                disabled={!search}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>

            <ScrollArea className="h-[320px]">
              <div className="p-2">
                {loading ? (
                  <div className="p-8 flex justify-center">
                    <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
                  </div>
                ) : users.length > 0 ? (
                  users.map((user) => {
                    const alreadyInProject = isAlreadyAssigned(user.id);
                    const isSelected = selected.some((u) => u.id === user.id);

                    return (
                      <label
                        key={user.id}
                        htmlFor={`user-${user.id}`}
                        className={cn(
                          "flex items-center gap-3 p-2 rounded-md transition-colors",
                          alreadyInProject
                            ? "bg-muted/40 cursor-not-allowed"
                            : "hover:bg-accent cursor-pointer",
                          isSelected && !alreadyInProject && "bg-accent/50"
                        )}
                      >
                        <Checkbox
                          id={`user-${user.id}`}
                          checked={isSelected}
                          disabled={alreadyInProject}
                          onCheckedChange={() => !alreadyInProject && toggleUser(user)}
                          className={alreadyInProject ? "opacity-50" : ""}
                        />

                        <div className="flex items-center gap-3 flex-1">
                          <Avatar className="h-8 w-8">
                            <AvatarImage src={user.avatar || user.profilePicture} alt={user.fullname} />
                            <AvatarFallback>{getInitials(user.fullname)}</AvatarFallback>
                          </Avatar>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-medium block truncate">
                                {user.fullname}
                              </span>
                            </div>
                            <span className="text-xs text-muted-foreground block truncate">
                              {user.email}
                            </span>
                          </div>
                        </div>
                      </label>
                    );
                  })
                ) : (
                  <div className="p-8 text-center text-sm text-muted-foreground">
                    {search ? "No users found" : "Start typing to search users"}
                  </div>
                )}
              </div>
            </ScrollArea>
          </Card>

          {/* Selected summary - only show newly selected */}
          {selected.length > 0 && (
            <div className="space-y-2">
              <div className="text-sm font-medium">
                To be added ({selected.filter((u) => !isAlreadyAssigned(u.id)).length})
              </div>
              <div className="flex flex-wrap gap-2">
                {selected
                  .filter((u) => !isAlreadyAssigned(u.id))
                  .map((user) => (
                    <Badge
                      key={user.id}
                      variant="secondary"
                      className="flex items-center gap-1.5 pl-3 pr-2 py-1.5 text-sm"
                    >
                      {user.fullname}
                      <button
                        onClick={() => setSelected((prev) => prev.filter((u) => u.id !== user.id))}
                        className="rounded-full hover:bg-muted p-0.5"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </Badge>
                  ))}
              </div>
            </div>
          )}
        </div>

        <DialogFooter className="mt-6 sm:justify-between gap-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleAddMembers}
            disabled={
              selected.every((u) => alreadyAssignedIds.includes(u.id)) ||
              submitting
            }
          >
            {submitting ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Adding...
              </>
            ) : (
              `Add ${selected.filter((u) => !alreadyAssignedIds.includes(u.id)).length} new member${
                selected.filter((u) => !alreadyAssignedIds.includes(u.id)).length !== 1 ? "s" : ""
              }`
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}