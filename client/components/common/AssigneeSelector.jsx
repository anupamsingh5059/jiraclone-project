"use client";

import PropTypes from "prop-types";
import { useEffect, useMemo, useState } from "react";
import { useSelector, useDispatch } from "react-redux";
import { getInitials } from "@/lib/taskUtils";
import { cn } from "@/lib/utils";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";
import { Input } from "@/components/ui/Input";
import { fetchUsers } from "@/redux/slices/userSlice";
import { User } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";


const AssigneeSelector = ({
  value,
  onChange, 
  disabled = false,
  size = "default", 
  className, 
  showAvatar = true, 
  mode = "select", 
  triggerClassName, 
}) => {
  const dispatch = useDispatch();
  const { users, loading: usersLoading } = useSelector((state) => state.users);
  const [searchQuery, setSearchQuery] = useState("");
  const [open, setOpen] = useState(false);

  console.log("🔍 AssigneeSelector: value:", value);
  // Fetch users if not already loaded
  useEffect(() => {
    if (users.length === 0) {
      dispatch(fetchUsers({ limit: 1000 }))
    } else {
      console.log("📋 AssigneeSelector: Users already loaded:", users.length, "users");
    }
  }, [dispatch, users.length]);

  // Normalize value - handle both object and ID
  const assigneeUser = useMemo(() => {
    if (!value) return null;
    
    if (typeof value === "object" && value.id) {
      return value;
    }
        if (typeof value === "string") {
      return users.find((user) => user.id === value) || null;
    }
    
    return null;
  }, [value, users]);

  // Filter users based on search query
  const filteredUsers = useMemo(() => {
    if (!users || users.length === 0) {
      console.log("🔍 AssigneeSelector: No users available for filtering");
      return [];
    }
    if (!searchQuery.trim()) {
      console.log("🔍 AssigneeSelector: No search query, showing all users:", users.length);
      return users;
    }
    
    const query = searchQuery.toLowerCase();
    const filtered = users.filter((user) =>
      user.fullname?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query)
    );
    console.log("🔍 AssigneeSelector: Filtered users:", {
      searchQuery,
      totalUsers: users.length,
      filteredCount: filtered.length,
      filteredUsers: filtered
    });
    return filtered;
  }, [users, searchQuery]);

  // Display mode - just show avatar with tooltip
  if (mode === "display") {
    const displayName = assigneeUser?.fullname || "Unassigned";
    const avatarSrc = assigneeUser?.avatar || assigneeUser?.profilePicture;
    const initials = getInitials(assigneeUser?.fullname || "");

    const sizeClasses = {
      sm: "h-6 w-6 text-xs",
      default: "h-8 w-8 text-sm",
      lg: "h-10 w-10 text-base",
    };

    if (!showAvatar) {
      return (
        <span className={cn("text-sm", className)}>
          {displayName}
        </span>
      );
    }

    return (
      <Tooltip>
        <TooltipTrigger asChild>
          <Avatar className={cn(sizeClasses[size], className)}>
            <AvatarImage src={avatarSrc} alt={displayName} />
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
        </TooltipTrigger>
        <TooltipContent>
          <p>{displayName}</p>
          {assigneeUser?.email && (
            <p className="text-xs text-muted-foreground">{assigneeUser.email}</p>
          )}
        </TooltipContent>
      </Tooltip>
    );
  }

  // Select mode - dialog with search
  const handleUserSelect = (userId) => {
    if (onChange) {
      // Convert "unassigned" back to null for the parent component
      onChange(userId === "unassigned" ? null : userId);
    }
    setOpen(false);
    setSearchQuery(""); // Reset search when closing
  };

  return (
    <>
      <Tooltip>
        <TooltipTrigger asChild>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setOpen(true);
            }}
            disabled={disabled || usersLoading}
            className={cn("focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 rounded-full", triggerClassName)}
          >
            <Avatar className={cn("h-7 w-7", className)}>
              {assigneeUser ? (
                <>
                  <AvatarImage 
                    src={assigneeUser.avatar || assigneeUser.profilePicture} 
                    alt={assigneeUser.fullname || assigneeUser.email} 
                  />
                  <AvatarFallback className="text-xs">
                    {getInitials(assigneeUser.fullname || assigneeUser.email || "")}
                  </AvatarFallback>
                </>
              ) : (
                <AvatarFallback className="text-xs bg-muted text-muted-foreground flex items-center justify-center">
                  <User className="h-4 w-4" />
                </AvatarFallback>
              )}
            </Avatar>
          </button>
        </TooltipTrigger>
        <TooltipContent>
          <p>{assigneeUser ? (assigneeUser.fullname || assigneeUser.email) : "Unassigned"}</p>
        </TooltipContent>
      </Tooltip>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="sm:max-w-[400px] max-h-[80vh] overflow-hidden flex flex-col">
          <DialogHeader>
            <DialogTitle>Select Assignee</DialogTitle>
          </DialogHeader>
          <div className="flex flex-col flex-1 min-h-0">
            <div className="p-2 border-b sticky top-0 bg-background z-10">
              <Input
                placeholder="Search users..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full"
                autoFocus
              />
            </div>
            <div className="flex-1 overflow-y-auto mt-2">
              {/* Unassigned option */}
              <button
                type="button"
                onClick={() => handleUserSelect("unassigned")}
                className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent hover:text-accent-foreground cursor-pointer text-left transition-colors"
              >
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="text-xs bg-muted text-muted-foreground flex items-center justify-center">
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
                <div className="flex flex-col">
                  <span className="text-sm font-medium text-muted-foreground">Unassigned</span>
                </div>
              </button>
              {filteredUsers.length > 0 ? (
                filteredUsers.map((user) => (
                  <button
                    key={user.id}
                    type="button"
                    onClick={() => handleUserSelect(user.id)}
                    className="w-full flex items-center gap-3 px-3 py-2 rounded-md hover:bg-accent hover:text-accent-foreground cursor-pointer text-left transition-colors"
                  >
                    {showAvatar && (
                      <Avatar className="h-8 w-8">
                        <AvatarImage 
                          src={user.avatar || user.profilePicture} 
                          alt={user.fullname} 
                        />
                        <AvatarFallback className="text-xs">
                          {getInitials(user.fullname || "")}
                        </AvatarFallback>
                      </Avatar>
                    )}
                    <div className="flex flex-col flex-1 min-w-0">
                      <span className="text-sm font-medium truncate">{user.fullname || user.email}</span>
                      {user.email && user.fullname && (
                        <span className="text-xs text-muted-foreground truncate">{user.email}</span>
                      )}
                    </div>
                  </button>
                ))
              ) : (
                <div className="p-4 text-sm text-muted-foreground text-center">
                  {searchQuery ? "No users found" : "No users available"}
                </div>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
};

AssigneeSelector.propTypes = {
  value: PropTypes.oneOfType([
    PropTypes.string, // User ID (including "unassigned" if it's a valid user)
    PropTypes.oneOf([null]), // null for no selection
    PropTypes.shape({
      id: PropTypes.string,
      fullname: PropTypes.string,
      email: PropTypes.string,
      avatar: PropTypes.string,
      profilePicture: PropTypes.string,
    }),
  ]),
  onChange: PropTypes.func,
  disabled: PropTypes.bool,
  size: PropTypes.oneOf(["default", "sm", "lg"]), 
  className: PropTypes.string,
  showAvatar: PropTypes.bool,
  mode: PropTypes.oneOf(["select", "display"]),
  triggerClassName: PropTypes.string, 
};

export default AssigneeSelector;
