"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useSelector } from "react-redux";
import PropTypes from "prop-types";
import { X } from "lucide-react";
import { Input } from "@/components/ui/Input";
import { Card } from "@/components/ui/Card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Checkbox } from "@/components/ui/Checkbox";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { api } from "@/redux/api";
import { getInitials } from "@/lib/taskUtils";
import { cn } from "@/lib/utils";

export default function UserSelection({
  selectedUserIds,
  onSelectionChange,
  excludedUserIds = [],
}) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [showSelectionBox, setShowSelectionBox] = useState(false); // closed by default
  const { user: currentUser } = useSelector((state) => state.auth);
  const hasInitialized = useRef(false);

  useEffect(() => {
    fetchUsers();
  }, []);

  // Listen for a global event to open the selection box
  useEffect(() => {
    const openHandler = () => setShowSelectionBox(true);
    const closeHandler = () => setShowSelectionBox(false);
    window.addEventListener("openUserSelection", openHandler);
    window.addEventListener("closeUserSelection", closeHandler);
    return () => {
      window.removeEventListener("openUserSelection", openHandler);
      window.removeEventListener("closeUserSelection", closeHandler);
    };
  }, []);

  // Auto-select current user if no users are selected (only once on mount)
  useEffect(() => {
    if (
      !hasInitialized.current &&
      currentUser?.id &&
      selectedUserIds.length === 0 &&
      !selectedUserIds.includes(currentUser.id)
    ) {
      hasInitialized.current = true;
      onSelectionChange([currentUser.id]);
    }
  }, [currentUser?.id, selectedUserIds, onSelectionChange]);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      const response = await api.getAllUsers({ limit: 100 });
      if (response.success) {
        setUsers(response.data || []);
      }
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  const filteredUsers = useMemo(() => {
    let availableUsers = users.filter((user) => !excludedUserIds.includes(user.id));
    if (!searchQuery.trim()) return availableUsers;
    const query = searchQuery.toLowerCase();
    return availableUsers.filter(
      (user) =>
        user.fullname?.toLowerCase().includes(query) ||
        user.email?.toLowerCase().includes(query)
    );
  }, [users, searchQuery, excludedUserIds]);

  const selectedUsers = useMemo(() => {
    return users.filter((user) => selectedUserIds.includes(user.id));
  }, [users, selectedUserIds]);

  const handleUserToggle = (userId) => {
    const newSelection = selectedUserIds.includes(userId)
      ? selectedUserIds.filter((id) => id !== userId)
      : [...selectedUserIds, userId];
    onSelectionChange(newSelection);
  };

  const handleRemoveUser = (userId, e) => {
    e.stopPropagation();
    const newSelection = selectedUserIds.filter((id) => id !== userId);
    onSelectionChange(newSelection);
  };

  const handleAddMoreUsers = () => {
    setShowSelectionBox(true);
  };

  // Close the selection box when close button is clicked
  const handleCloseSelectionBox = () => {
    setShowSelectionBox(false);
  };

  return (
    <div className="space-y-2">
      {/* Selected Users Display */}
      {selectedUsers.length > 0 && (
        <div className="flex flex-wrap gap-2 p-3 border rounded-md bg-muted/30 min-h-[60px]">
          {selectedUsers.map((user) => (
            <div
              key={user.id}
              className="flex items-center gap-2 px-2 py-1.5 bg-background border rounded-md hover:bg-accent transition-colors group"
            >
              <Avatar className="h-6 w-6">
                <AvatarImage
                  src={user.avatar || user.profilePicture}
                  alt={user.fullname}
                />
                <AvatarFallback className="text-xs">
                  {getInitials(user.fullname)}
                </AvatarFallback>
              </Avatar>
              <span className="text-sm font-medium">{user.fullname}</span>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                onClick={(e) => handleRemoveUser(user.id, e)}
                className="h-5 w-5 p-0 opacity-70 hover:opacity-100 hover:bg-destructive/10 hover:text-destructive"
              >
                <X className="h-3 w-3" />
              </Button>
            </div>
          ))}
          {!showSelectionBox && (
            <button
              type="button"
              className="text-sm text-muted-foreground cursor-pointer hover:text-foreground transition-colors self-center bg-transparent border-none p-0"
              onClick={handleAddMoreUsers}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  handleAddMoreUsers();
                }
              }}
            >
              + add more team members
            </button>
          )}
        </div>
      )}

      {/* Selection Box - show only when explicitly opened */}
      {showSelectionBox && (
        <Card className="p-0">
          <div className="p-3 border-b flex items-center gap-2">
            <Input
              placeholder="Search users..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleCloseSelectionBox}
              className="h-8 w-8 p-0 shrink-0"
              title="Close"
            >
              <X className="h-4 w-4" />
            </Button>
          </div>
          <ScrollArea className="h-[200px]">
            <div className="p-2">
              {loading ? (
                <div className="p-4 text-sm text-muted-foreground text-center">
                  Loading users...
                </div>
              ) : filteredUsers.length > 0 ? (
                filteredUsers.map((user) => {
                  const isSelected = selectedUserIds.includes(user.id);
                  return (
                    <label
                      key={user.id}
                      htmlFor={`user-${user.id}`}
                      className={cn(
                        "flex items-center gap-3 p-2 rounded-md hover:bg-accent cursor-pointer transition-colors",
                        isSelected && "bg-accent/50"
                      )}
                    >
                      <div className="flex items-center justify-between w-full gap-3">
                        <Avatar className="h-8 w-8">
                          <AvatarImage
                            src={user.avatar || user.profilePicture}
                            alt={user.fullname}
                          />
                          <AvatarFallback>{getInitials(user.fullname)}</AvatarFallback>
                        </Avatar>
                        <span className="text-sm font-medium flex-1">{user.fullname}</span>
                      </div>
                      <Checkbox
                        id={`user-${user.id}`}
                        checked={isSelected}
                        onCheckedChange={() => handleUserToggle(user.id)}
                      />
                    </label>
                  );
                })
              ) : (
                <div className="p-4 text-sm text-muted-foreground text-center">
                  No users found
                </div>
              )}
            </div>
          </ScrollArea>
        </Card>
      )}
    </div>
  );
}

UserSelection.propTypes = {
  selectedUserIds: PropTypes.arrayOf(PropTypes.string).isRequired,
  onSelectionChange: PropTypes.func.isRequired,
  excludedUserIds: PropTypes.arrayOf(PropTypes.string),
};

