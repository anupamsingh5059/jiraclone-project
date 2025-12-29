"use client";

import PropTypes from "prop-types";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/Dialog";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { getInitials } from "@/lib/taskUtils";

export default function TeamMembersDialog({ open, onOpenChange, team }) {
  if (!team) return null;

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Team Members - {team.name}</DialogTitle>
          <DialogDescription>
            All members of this team ({team.members?.length || 0})
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 max-h-[400px] overflow-y-auto">
          {team.members && team.members.length > 0 ? (
            team.members.map((member) => (
              <div
                key={member.id}
                className="flex items-center gap-3 p-2 rounded-md hover:bg-accent transition-colors"
              >
                <Avatar className="h-10 w-10">
                  <AvatarImage
                    src={member.avatar || member.profilePicture}
                    alt={member.fullname}
                  />
                  <AvatarFallback>
                    {getInitials(member.fullname)}
                  </AvatarFallback>
                </Avatar>
                <div className="flex-1">
                  <p className="text-sm font-medium">{member.fullname}</p>
                  {member.email && (
                    <p className="text-xs text-muted-foreground">{member.email}</p>
                  )}
                </div>
              </div>
            ))
          ) : (
            <p className="text-sm text-muted-foreground text-center py-4">
              No members in this team
            </p>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

TeamMembersDialog.propTypes = {
  open: PropTypes.bool.isRequired,
  onOpenChange: PropTypes.func.isRequired,
  team: PropTypes.object,
};

