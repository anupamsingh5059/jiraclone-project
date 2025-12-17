"use client";

import PropTypes from "prop-types";
import { useState, useEffect, useMemo } from "react";
import { User } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";
import { Input } from "@/components/ui/Input";
import Avatar from "@/components/ui/Avatar";
import { getInitials } from "@/lib/taskUtils";
import { api } from "@/redux/api";

/**
 * Reusable AssigneeSelector component with searchable dropdown
 * Can be used in TaskCard, CreateTicketModal, and other components
 */
const AssigneeSelector = ({
  value,
  onChange,
  disabled = false,
  placeholder = "Unassigned",
  className,
  triggerClassName,
  showAvatar = true,
  size = "default",
}) => {
  const [users, setUsers] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  useEffect(() => {
    fetchUsers();
  }, []);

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

  const selectedUser = users.find((user) => user.id === value);

  const handleValueChange = (newValue) => {
    if (onChange) {
      onChange(newValue === "unassigned" ? null : newValue);
    }
  };

  return (
    <Select
      value={value || "unassigned"}
      onValueChange={handleValueChange}
      disabled={disabled || loadingUsers}
    >
      <SelectTrigger className={triggerClassName || "w-full"}>
        <SelectValue>
          {selectedUser ? (
            <div className="flex items-center gap-2">
              {showAvatar && (
                <Avatar className="h-5 w-5">
                  <Avatar.Fallback className="text-[10px]">
                    {getInitials(selectedUser.fullname)}
                  </Avatar.Fallback>
                </Avatar>
              )}
              <span className="text-sm">{selectedUser.fullname || selectedUser.email}</span>
            </div>
          ) : (
            <div className="flex items-center gap-2">
              {showAvatar && (
                <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                  <User className="h-3 w-3 text-muted-foreground" />
                </div>
              )}
              <span className="text-sm text-muted-foreground">{placeholder}</span>
            </div>
          )}
        </SelectValue>
      </SelectTrigger>
      <SelectContent position="popper" className="w-(--radix-select-trigger-width)">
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
          <SelectItem value="unassigned">
            <div className="flex items-center gap-2">
              <div className="h-5 w-5 rounded-full bg-muted flex items-center justify-center">
                <User className="h-3 w-3 text-muted-foreground" />
              </div>
              <span>Unassigned</span>
            </div>
          </SelectItem>
          {filteredUsers.length > 0 ? (
            filteredUsers.map((user) => (
              <SelectItem key={user.id} value={user.id}>
                <div className="flex items-center gap-2">
                  <Avatar className="h-5 w-5">
                    <Avatar.Fallback className="text-[10px]">
                      {getInitials(user.fullname)}
                    </Avatar.Fallback>
                  </Avatar>
                  <span>{user.fullname || user.email}</span>
                </div>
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
  );
};

AssigneeSelector.propTypes = {
  value: PropTypes.string,
  onChange: PropTypes.func.isRequired,
  disabled: PropTypes.bool,
  placeholder: PropTypes.string,
  className: PropTypes.string,
  triggerClassName: PropTypes.string,
  showAvatar: PropTypes.bool,
  size: PropTypes.oneOf(["default", "sm", "lg"]),
};

export default AssigneeSelector;

