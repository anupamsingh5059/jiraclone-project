"use client";

import { useState, useMemo, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { Button } from "@/components/ui/Button";
import { Plus } from "lucide-react";
import CreateTicketModal from "@/components/projects/CreateTicketModal";
import KanbanBoard from "@/components/common/KanbanBoard";
import { fetchTasksByProject } from "@/redux/slices/taskSlice";
import { fetchProjectStatuses, fetchProjectById } from "@/redux/slices/projectSlice";
import SearchAndFilterBar from "@/components/common/SearchAndFilterBar";
import TeamMembersDisplay from "@/components/teams/TeamMembersDisplay";
import AddProjectMembersModal from "@/components/AddProjectMembersModal";
import { api } from "@/redux/api";

export default function ProjectBoardPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { currentProject, projectStatuses } = useSelector((state) => state.projects);

  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);
  const [isAddMembersOpen, setIsAddMembersOpen] = useState(false); // ← modal state

  const projectId = useMemo(() => params?.id, [params?.id]);

  useEffect(() => {
    if (projectId) {
      dispatch(fetchProjectById(projectId));
      dispatch(fetchTasksByProject(projectId));
      dispatch(fetchProjectStatuses(projectId));
    }
  }, [projectId, dispatch]);

  // Defensive extraction of project data
  const projectData = currentProject?.project ? currentProject.project : currentProject || {};
  const assignedMembers = currentProject?.assignedMembers || projectData.assignedMembers || [];
  const teamsForDisplay = currentProject?.teams || projectData.teams || [];

  // Get already assigned user IDs to disable them in the modal
  const alreadyAssignedIds = useMemo(() => {
    return assignedMembers.map((u) => u.id);
  }, [assignedMembers]);

  // Display logic for members (same as before)
  const displayedAssigned = assignedMembers; // already deduplicated from backend

  if (!projectId) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-muted-foreground mb-4">Project not found</div>
          <button
            onClick={() => router.push("/projects")}
            className="px-4 py-2 bg-primary text-primary-foreground rounded-md"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  if (!currentProject || projectStatuses.length === 0) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading project board...</div>
      </div>
    );
  }

  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-hidden">
      {/* Header Section */}
      <div className="shrink-0 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold truncate">
                {projectData.name || "Project Board"}
              </h1>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <span className="truncate">Key: {projectData.key}</span>
                {projectData.category && (
                  <span className="truncate">Category: {projectData.category}</span>
                )}
              </div>
            </div>
          </div>
          <Button
            onClick={() => setIsCreateTicketOpen(true)}
            className="shrink-0"
          >
            <Plus size={16} className="mr-2" />
            Create Ticket
          </Button>
        </div>
      </div>

      {/* Toolbar with search, members display, and + button */}
      <div className="w-full border-b border-border flex items-center px-4 sm:px-6 lg:px-8 py-2">
        <SearchAndFilterBar
          searchValue=""
          onSearchChange={() => {}}
          searchPlaceholder="Search board"
          showFilter={true}
          onFilterClick={() => {}}
          className="w-1/3 border-none"
        />

        <TeamMembersDisplay members={displayedAssigned} teams={teamsForDisplay} />

        {/* Plus button to open modal */}
        <button
          className="ml-3 p-1.5 rounded-full hover:bg-accent transition-colors"
          onClick={() => setIsAddMembersOpen(true)}
          aria-label="Add people to project"
        >
          <Plus className="h-5 w-5" />
        </button>
      </div>

      {/* Kanban Board */}
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto px-4 sm:px-6 lg:px-8 py-4">
        <KanbanBoard projectId={projectId} />
      </div>

      {/* Modals */}
      <CreateTicketModal
        open={isCreateTicketOpen}
        onOpenChange={setIsCreateTicketOpen}
        projectId={projectId}
      />

      <AddProjectMembersModal
        open={isAddMembersOpen}
        onOpenChange={setIsAddMembersOpen}
        projectId={projectId}
        alreadyAssignedIds={alreadyAssignedIds}
      />
    </div>
  );
}