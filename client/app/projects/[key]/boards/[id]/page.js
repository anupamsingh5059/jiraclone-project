"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { fetchProjectById } from "@/redux/slices/projectSlice";
import KanbanBoard from "@/components/KanbanBoard";
import { Button } from "@/components/ui/Button";
import { Plus, ArrowLeft } from "lucide-react";
import CreateTicketModal from "@/components/CreateTicketModal";

export default function ProjectBoardPage() {
  const router = useRouter();
  const params = useParams();
  const dispatch = useDispatch();
  const { isAuthenticated } = useSelector((state) => state.auth);
  const { currentProject, loading, error } = useSelector((state) => state.projects);
  const hasFetchedRef = useRef(false);
  const [isCreateTicketOpen, setIsCreateTicketOpen] = useState(false);

  const projectId = params?.id;

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (projectId && !hasFetchedRef.current) {
      hasFetchedRef.current = true;
      dispatch(fetchProjectById(projectId));
    }
  }, [isAuthenticated, projectId, router, dispatch]);

  if (!isAuthenticated) {
    return null;
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="text-muted-foreground">Loading project board...</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex items-center justify-center h-screen">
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
      <div className="flex items-center justify-center h-screen">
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
    <div className="flex-1 flex flex-col overflow-hidden h-full">
      {/* Header Section */}
      <div className="shrink-0 border-b border-border bg-background/95 backdrop-blur supports-backdrop-filter:bg-background/60">
        <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => router.push("/projects")}
                className="shrink-0"
              >
                <ArrowLeft size={16} className="mr-2" />
                Back
              </Button>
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
      </div>

      {/* Kanban Board Section - Takes remaining height */}
      <div className="flex-1 overflow-hidden px-4 sm:px-6 lg:px-8 py-6">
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

