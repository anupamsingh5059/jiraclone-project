"use client";

import { useState } from "react";
import PropTypes from "prop-types";
import { Input } from "@/components/ui/Input";
import { Button } from "@/components/ui/Button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/Select";

export default function UserDialog({
  open,
  onOpenChange,
  mode = "create", // "create" or "edit"
  user = null,
  loading = false,
  error = null,
  onSubmit,
  onClearError,
}) {
  const getInitialFormData = () => {
    if (mode === "edit" && user) {
      return {
        email: user.email || "",
        fullname: user.fullname || "",
        password: "",
        roleName: user.Role?.name || "",
      };
    }
    return {
      email: "",
      fullname: "",
      password: "",
      roleName: "user",
    };
  };

  const [formData, setFormData] = useState(getInitialFormData);
  const [prevOpen, setPrevOpen] = useState(open);

  // Reset form when dialog opens (transition from closed to open)
  if (open && !prevOpen) {
    setFormData(getInitialFormData());
    setPrevOpen(true);
  } else if (!open && prevOpen) {
    setPrevOpen(false);
  }

  const handleSubmit = () => {
    onSubmit(formData);
  };

  const handleOpenChange = (isOpen) => {
    if (!isOpen && onClearError) {
      onClearError();
    }
    onOpenChange(isOpen);
  };

  const isEditMode = mode === "edit";
  const dialogTitle = isEditMode ? "Edit User" : "Create User";
  const dialogDescription = isEditMode
    ? "Update user information. Leave password empty to keep current password."
    : "Create a new user account. Password is optional - if not provided, a secure password will be generated and the user will need to reset it.";
  
  let submitLabel;
  if (loading) {
    submitLabel = isEditMode ? "Updating..." : "Creating...";
  } else {
    submitLabel = isEditMode ? "Update User" : "Create User";
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{dialogTitle}</DialogTitle>
          <DialogDescription>{dialogDescription}</DialogDescription>
        </DialogHeader>
        <div className="space-y-4 py-4">
          {error && (
            <div className="p-4 rounded-lg bg-error-bg border-l-4 border-error animate-in slide-in-from-top-2">
              <p className="text-sm text-error-foreground font-medium">{error}</p>
            </div>
          )}
          <div>
            <label
              htmlFor="user-email"
              className="text-sm font-medium mb-2 block text-foreground"
            >
              Email
            </label>
            <Input
              id="user-email"
              type="email"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              placeholder="user@example.com"
            />
          </div>
          <div>
            <label
              htmlFor="user-fullname"
              className="text-sm font-medium mb-2 block text-foreground"
            >
              Full Name
            </label>
            <Input
              id="user-fullname"
              type="text"
              value={formData.fullname}
              onChange={(e) =>
                setFormData({ ...formData, fullname: e.target.value })
              }
              placeholder="John Doe"
            />
          </div>
          {!isEditMode && (
            <div>
              <label
                htmlFor="user-password"
                className="text-sm font-medium mb-2 block text-foreground"
              >
                Password <span className="text-muted-foreground font-normal">(optional)</span>
              </label>
              <Input
                id="user-password"
                type="password"
                value={formData.password}
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
                placeholder="Leave empty to generate secure password"
              />
              <p className="text-xs text-muted-foreground mt-1">
                If provided, must be at least 8 characters with uppercase, lowercase, and number.
                If empty, a secure password will be generated.
              </p>
            </div>
          )}
          <div>
            <label
              htmlFor="user-role"
              className="text-sm font-medium mb-2 block text-foreground"
            >
              Role
            </label>
            <Select
              value={formData.roleName}
              onValueChange={(value) =>
                setFormData({ ...formData, roleName: value })
              }
            >
              <SelectTrigger id="user-role" className="w-full" size="sm">
                <SelectValue placeholder="Select a role" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="user">User</SelectItem>
                <SelectItem value="manager">Manager</SelectItem>
                <SelectItem value="admin">Admin</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
        <DialogFooter>
          <Button variant="outline" onClick={() => handleOpenChange(false)}>
            Cancel
          </Button>
          <Button onClick={handleSubmit} disabled={loading}>
            {submitLabel}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

UserDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  mode: PropTypes.oneOf(["create", "edit"]),
  user: PropTypes.object,
  loading: PropTypes.bool,
  error: PropTypes.string,
  onSubmit: PropTypes.func.isRequired,
  onClearError: PropTypes.func,
};

