"use client";

import { useState } from "react";
import SearchInput from "@/components/common/SearchInput";
import NotificationDropdown from "@/components/common/NotificationDropdown";
import { Button } from "@/components/ui/Button";
import { Plus } from "lucide-react";
import CreateTicketModal from "@/components/projects/CreateTicketModal";

export default function GlobalHeader() {
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  return (
    <>
      <div className="flex items-center justify-between w-full min-w-0">
        <div className="flex-1 max-w-2xl min-w-0">
          <SearchInput
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects, tasks, or team members..."
            className="w-full"
          />
        </div>
        <div className="flex items-center space-x-3 ml-4 shrink-0">
          <NotificationDropdown />
          <Button
            variant="default"
            size="sm"
            className="flex items-center gap-2"
            onClick={() => setIsCreateTicketOpen(true)}
          >
            <Plus size={18} />
            <span>Create</span>
          </Button>
        </div>
      </div>
      <CreateTicketModal 
        open={isCreateTicketOpen} 
        onOpenChange={setIsCreateTicketOpen} 
        projectId={null} 
      />
    </>
  );
}

