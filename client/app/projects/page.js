"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import ProjectsTable from "@/components/ProjectsTable";
import SearchInput from "@/components/SearchInput";
import CreateProjectModal from "@/components/CreateProjectModal";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle, CardDescription } from "@/components/ui/Card";
import { 
  Plus, 
  FolderKanban,
  Filter
} from "lucide-react";
import { fetchProjects } from "@/redux/slices/projectSlice";

export default function ProjectsPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { isAuthenticated, user } = useSelector((state) => state.auth);
  const { projects, loading } = useSelector((state) => state.projects);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Check if user is admin or manager
  const canCreateProject = user?.role === "admin" || user?.role === "manager";

  useEffect(() => {
    if (isAuthenticated) {
      dispatch(fetchProjects({ limit: 100 }));
    } else {
      router.push("/login");
    }
  }, [isAuthenticated, router, dispatch]);

  const handleCreateProject = () => {
    if (canCreateProject) {
      setIsModalOpen(true);
    }
  };

  const handleProjectCreated = () => {
    // Refetch projects after creation (Redux will update automatically)
    dispatch(fetchProjects({ limit: 100 }));
  };

  const filteredProjects = projects.filter(project => {
    const query = searchQuery.toLowerCase();
    return (
      project.name?.toLowerCase().includes(query) ||
      project.key?.toLowerCase().includes(query) ||
      project.category?.toLowerCase().includes(query)
    );
  });

  const getProjectsCountText = () => {
    if (loading) return "Loading...";
    const count = filteredProjects.length;
    const word = count === 1 ? "project" : "projects";
    return `${count} ${word} found`;
  };

  const renderProjectsContent = () => {
    if (loading) {
      return (
        <Card className="p-12 text-center">
          <div className="text-muted-foreground">Loading projects...</div>
        </Card>
      );
    }

    if (filteredProjects.length === 0) {
      return (
        <Card className="p-12 text-center">
          <div>
            <FolderKanban size={48} className="mx-auto text-muted-foreground mb-4" />
          </div>
          <CardTitle className="mb-2">No projects found</CardTitle>
          <CardDescription className="mb-6">
            {searchQuery ? "Try adjusting your search query" : "Get started by creating your first project"}
          </CardDescription>
          {!searchQuery && canCreateProject && (
            <Button variant="default" onClick={handleCreateProject}>
              <Plus size={18} className="mr-2" />
              Create Project
            </Button>
          )}
        </Card>
      );
    }

    return (
      <ProjectsTable
        projects={filteredProjects}
        onRowClick={(project) => {
                console.log("Project clicked:", project.id);
              }}
            />
    );
  };

  if (!isAuthenticated) {
    return null;
  }

  return (
    <>
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border shadow-sm shrink-0">
        <div className="px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between">
            <div className="flex-1 max-w-2xl">
              <SearchInput
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects..."
                className="w-full"
              />
            </div>
            <div className="flex items-center space-x-3 ml-4">
              <Button
                variant="outline"
                size="sm"
                className="flex items-center gap-2"
              >
                <Filter size={18} />
                <span>Filter</span>
              </Button>
              {canCreateProject && (
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleCreateProject}
                  className="flex items-center gap-2"
                >
                  <Plus size={18} />
                  <span>New Project</span>
                </Button>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header Section */}
        <div className="mb-8">
          <h1 className="text-3xl font-bold mb-2">Projects</h1>
          <p className="text-muted-foreground">
            Manage and track all your projects in one place.
          </p>
        </div>

        {/* Projects Section */}
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h2 className="text-xl font-semibold">All Projects</h2>
            <p className="text-sm text-muted-foreground mt-1">
              {getProjectsCountText()}
            </p>
          </div>
        </div>

        {renderProjectsContent()}
      </main>

      {/* Create Project Modal */}
      {canCreateProject && (
        <CreateProjectModal
          open={isModalOpen}
          onOpenChange={setIsModalOpen}
          onSuccess={handleProjectCreated}
        />
      )}
    </>
  );
}

