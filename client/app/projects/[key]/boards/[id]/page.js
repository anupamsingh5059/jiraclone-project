"use client";

import { useEffect, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { fetchProjectById } from "@/redux/slices/projectSlice";
import { Button } from "@/components/ui/Button";
import { Plus } from "lucide-react";
import CreateTicketModal from "@/components/projects/CreateTicketModal";
import KanbanBoard from "@/components/common/KanbanBoard";

export default function ProjectBoardPage() {
  const params = useParams();
  const router = useRouter();
  const dispatch = useDispatch();
  const { currentProject, loading, error } = useSelector((state) => state.projects);
  const hasFetchedRef = useRef(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);

  const projectId = params?.id;

  useEffect(() => {
    if (projectId && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      dispatch(fetchProjectById(projectId));
    }
  }, [projectId, dispatch]);

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading project board...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <div className="text-red-600 mb-2">Error loading project</div>
          <div className="text-sm text-muted-foreground">{error}</div>
          <button
            onClick={() => router.push("/projects")}
            className="mt-4 px-4 py-2 bg-primary text-primary-foreground rounded-md"
          >
            Back to Projects
          </button>
        </div>
      </div>
    );
  }

  if (!currentProject) {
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

  return (
    <div className="w-full h-full flex flex-col min-h-0 overflow-hidden">
      {/* Page Header Section - Fixed, no scroll */}
      <div className="shrink-0 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60 px-4 sm:px-6 lg:px-8 py-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="flex-1 min-w-0">
              <h1 className="text-2xl font-bold truncate">
                {currentProject.name || "Project Board"}
              </h1>
              <div className="flex items-center gap-4 text-sm text-muted-foreground mt-1">
                <span className="truncate">Key: {currentProject.key}</span>
                {currentProject.category && (
                  <span className="truncate">Category: {currentProject.category}</span>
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
      <div className="flex-1 min-h-0 overflow-x-auto overflow-y-auto px-4 sm:px-6 lg:px-8 py-4">
        <KanbanBoard projectId={projectId} />
      </div>
      {/* Create Ticket Modal */}
      <CreateTicketModal
        open={isCreateTicketOpen}
        onOpenChange={setIsCreateTicketOpen}
        projectId={projectId}
      />
    </div>
  );
}

