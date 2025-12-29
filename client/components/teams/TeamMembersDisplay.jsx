"use client";

import { useState } from "react";
import PropTypes from "prop-types";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/Avatar";
import { Badge } from "@/components/ui/Badge";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/Popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { getInitials } from "@/lib/taskUtils";

export default function TeamMembersDisplay({ members = [], team, maxVisible = 4 }) {
  const [open, setOpen] = useState(false);

  if (!members || members.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">No members yet</p>
    );
  }

  // visible and remaining members
  const visibleMembers = members.slice(0, maxVisible);
  const remainingMembers = members.slice(maxVisible);
  const remainingCount = Math.max(0, remainingMembers.length);

  const getKey = (member, idx) => member?.id ?? member?.userId ?? member?.email ?? idx;

  return (
    <div className="flex flex-wrap">
      {visibleMembers.map((member, idx) => (
        <div
          key={getKey(member, idx)}
          className="flex items-center gap-2"
        >
          <Avatar className="h-8 w-8">
            <AvatarImage
              src={member?.avatar || member?.profilePicture || null}
              alt={member?.fullname || "Member"}
            />
            <AvatarFallback>
              {getInitials(member?.fullname || "")}
            </AvatarFallback>
          </Avatar>
        </div>
      ))}
      {remainingCount > 0 && (
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Badge
              variant="secondary"
              className="h-8 px-2 cursor-pointer hover:bg-secondary/80 transition-colors"
            >
              +{remainingCount}
            </Badge>
          </PopoverTrigger>
          <PopoverContent 
            className="w-64 p-0" 
            side="bottom" 
            align="start"
            sideOffset={8}
          >
            <div className="p-3">
              <div className="mb-2">
                <h4 className="font-semibold text-sm">
                  {team?.name ? `Team: ${team.name}` : "Team Members"}
                </h4>
                <p className="text-xs text-muted-foreground mt-1">
                  {remainingCount} {remainingCount === 1 ? "member" : "members"}
                </p>
              </div>
              <ScrollArea className="h-[200px]">
                <div className="space-y-2">
                  {remainingMembers.map((member, idx) => (
                    <div
                      key={getKey(member, idx)}
                      className="flex items-center gap-3 p-2 rounded-md hover:bg-accent transition-colors"
                    >
                      <Avatar className="h-10 w-10">
                        <AvatarImage
                          src={member?.avatar || member?.profilePicture || null}
                          alt={member?.fullname || "Member"}
                        />
                        <AvatarFallback>
                          {getInitials(member?.fullname || "")}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium truncate">{member?.fullname || "Unnamed"}</p>
                        {member?.email && (
                          <p className="text-xs text-muted-foreground truncate">{member.email}</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </ScrollArea>
            </div>
          </PopoverContent>
        </Popover>
      )}
    </div>
  );
}

TeamMembersDisplay.propTypes = {
  members: PropTypes.arrayOf(PropTypes.shape({
    id: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    userId: PropTypes.oneOfType([PropTypes.string, PropTypes.number]),
    fullname: PropTypes.string,
    email: PropTypes.string,
    avatar: PropTypes.string,
    profilePicture: PropTypes.string,
  })),
  team: PropTypes.shape({
    name: PropTypes.string,
  }),
  maxVisible: PropTypes.number,
};

TeamMembersDisplay.defaultProps = {
  members: [],
  team: null,
  maxVisible: 4,
};

