"use client";

import { useState } from "react";
import PropTypes from "prop-types";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/Dialog";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";

const AddStatusDialog = ({ open, onOpenChange, onAdd, existingStatusIds = [] }) => {
  const [statusId, setStatusId] = useState("");
  const [title, setTitle] = useState("");
  const [color, setColor] = useState("#6B7280");

  const handleSubmit = (e) => {
    e.preventDefault();
    
    if (!statusId.trim() || !title.trim()) {
      return;
    }

    // Check if status ID already exists
    if (existingStatusIds.includes(statusId.toLowerCase())) {
      alert("Status ID already exists. Please choose a different one.");
      return;
    }

    onAdd({
      statusId: statusId.toLowerCase().replace(/\s+/g, ""),
      title: title.trim(),
      color,
      className: `bg-[${color}]/10 text-[${color}]`,
    });

    // Reset form
    setStatusId("");
    setTitle("");
    setColor("#6B7280");
    onOpenChange(false);
  };

  const handleCancel = () => {
    setStatusId("");
    setTitle("");
    setColor("#6B7280");
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={handleCancel}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Add New Status Column</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <label htmlFor="statusId" className="text-sm font-medium">Status ID</label>
            <Input
              id="statusId"
              value={statusId}
              onChange={(e) => setStatusId(e.target.value)}
              placeholder="e.g., in-review, blocked"
              required
              pattern="[a-z0-9-]+"
              title="Only lowercase letters, numbers, and hyphens allowed"
            />
            <p className="text-xs text-muted-foreground">
              Lowercase letters, numbers, and hyphens only (e.g., in-review)
            </p>
          </div>
          <div className="space-y-2">
            <label htmlFor="title" className="text-sm font-medium">Title</label>
            <Input
              id="title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., In Review"
              required
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="color" className="text-sm font-medium">Color</label>
            <div className="flex items-center gap-2">
              <Input
                id="color"
                type="color"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                className="w-20 h-10"
              />
              <Input
                type="text"
                value={color}
                onChange={(e) => setColor(e.target.value)}
                placeholder="#6B7280"
                className="flex-1"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={handleCancel}>
              Cancel
            </Button>
            <Button type="submit">Add Status</Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

AddStatusDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  onAdd: PropTypes.func.isRequired,
  existingStatusIds: PropTypes.arrayOf(PropTypes.string),
};

export default AddStatusDialog;

