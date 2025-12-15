"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useSelector } from "react-redux";
import ProjectCard from "@/components/ProjectCard";
import StatCard from "@/components/StatCard";
import SearchInput from "@/components/SearchInput";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { 
  Plus, 
  Bell, 
  TrendingUp, 
  FolderKanban, 
  CheckCircle2,
  Clock,
  Users,
  Activity
} from "lucide-react";

export default function DashboardPage() {
  const router = useRouter();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [searchQuery, setSearchQuery] = useState("");

  // Mock data - replace with actual API calls
  const [projects] = useState([
    {
      id: 1,
      name: "Website Redesign",
      description: "Complete overhaul of the company website with modern design and improved UX",
      status: "Active",
      progress: 75,
      members: 5,
      tasks: 23,
      dueDate: "2 days left"
    },
    {
      id: 2,
      name: "Mobile App Development",
      description: "Building a cross-platform mobile application for iOS and Android",
      status: "Active",
      progress: 45,
      members: 8,
      tasks: 42,
      dueDate: "1 week left"
    },
    {
      id: 3,
      name: "API Integration",
      description: "Integrating third-party APIs for payment processing and analytics",
      status: "On Hold",
      progress: 30,
      members: 3,
      tasks: 15,
      dueDate: "3 weeks left"
    },
    {
      id: 4,
      name: "Database Migration",
      description: "Migrating legacy database to modern cloud infrastructure",
      status: "Active",
      progress: 90,
      members: 4,
      tasks: 8,
      dueDate: "5 days left"
    },
    {
      id: 5,
      name: "Security Audit",
      description: "Comprehensive security review and vulnerability assessment",
      status: "Active",
      progress: 60,
      members: 6,
      tasks: 18,
      dueDate: "1 week left"
    },
    {
      id: 6,
      name: "Marketing Campaign",
      description: "Launching new product marketing campaign across all channels",
      status: "Active",
      progress: 25,
      members: 7,
      tasks: 35,
      dueDate: "2 weeks left"
    }
  ]);

  const stats = [
    {
      title: "Total Projects",
      value: projects.length,
      change: "+12",
      trend: "up",
      icon: FolderKanban,
      gradient: "linear-gradient(135deg, #667eea 0%, #764ba2 100%)"
    },
    {
      title: "Active Tasks",
      value: projects.reduce((sum, p) => sum + (p.tasks || 0), 0),
      change: "+8",
      trend: "up",
      icon: CheckCircle2,
      gradient: "linear-gradient(135deg, #f093fb 0%, #f5576c 100%)"
    },
    {
      title: "Team Members",
      value: new Set(projects.flatMap(p => new Array(p.members).fill(p.id))).size || 12,
      change: "+3",
      trend: "up",
      icon: Users,
      gradient: "linear-gradient(135deg, #4facfe 0%, #00f2fe 100%)"
    },
    {
      title: "Completion Rate",
      value: `${Math.round(projects.reduce((sum, p) => sum + (p.progress || 0), 0) / projects.length)}%`,
      change: "+5",
      trend: "up",
      icon: TrendingUp,
      gradient: "linear-gradient(135deg, #43e97b 0%, #38f9d7 100%)"
    }
  ];

  const recentActivity = [
    { id: 1, action: "Created new project", project: "Website Redesign", time: "2 hours ago", user: "You" },
    { id: 2, action: "Completed task", project: "Mobile App Development", time: "5 hours ago", user: "John Doe" },
    { id: 3, action: "Added comment", project: "API Integration", time: "1 day ago", user: "Jane Smith" },
    { id: 4, action: "Updated status", project: "Database Migration", time: "2 days ago", user: "Mike Johnson" },
  ];

  useEffect(() => {
    if (!isAuthenticated) {
      router.push("/login");
    }
  }, [isAuthenticated, router]);

  const handleCreateProject = () => {
    // Handle create project
    console.log("Create project clicked");
  };

  const filteredProjects = projects.filter(project =>
    project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    project.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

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
                  placeholder="Search projects, tasks, or team members..."
                  className="w-full"
                />
              </div>
              <div className="flex items-center space-x-3 ml-4">
                <Button
                  variant="ghost"
                  size="icon"
                  className="relative"
                >
                  <Bell size={20} />
                  <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full animate-pulse" />
                </Button>
                <Button
                  variant="default"
                  size="sm"
                  onClick={handleCreateProject}
                  className="flex items-center gap-2"
                >
                  <Plus size={18} />
                  <span>New Project</span>
                </Button>
              </div>
            </div>
          </div>
        </header>

      {/* Main Content */}
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Welcome Section */}
          <div className="mb-8">
            <h1 className="text-3xl font-bold mb-2">
              Welcome back, {user?.fullname?.split(" ")[0] || "User"}! 👋
            </h1>
            <p className="text-muted-foreground">
              Here&apos;s what&apos;s happening with your projects today.
            </p>
          </div>

          {/* Stats Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {stats.map((stat, index) => (
              <div key={stat.title}>
                <StatCard {...stat} index={index} />
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Projects Section */}
            <div className="lg:col-span-2">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold">Your Projects</h2>
                  <p className="text-sm text-muted-foreground mt-1">
                    {filteredProjects.length} {filteredProjects.length === 1 ? "project" : "projects"} found
                  </p>
                </div>
                <Button variant="outline" size="sm">
                  View All
                </Button>
              </div>

              {filteredProjects.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {filteredProjects.map((project, index) => (
                    <div key={project.id}>
                      <ProjectCard
                        project={project}
                        index={index}
                        onClick={() => {
                          console.log("Project clicked:", project.id);
                        }}
                      />
                    </div>
                  ))}
                </div>
              ) : (
                <Card className="p-12 text-center">
                  <div>
                    <FolderKanban size={48} className="mx-auto text-muted-foreground mb-4" />
            </div>
                  <CardTitle className="mb-2">No projects found</CardTitle>
                  <CardDescription className="mb-6">
                    {searchQuery ? "Try adjusting your search query" : "Get started by creating your first project"}
                  </CardDescription>
                  {!searchQuery && (
                    <Button variant="default" onClick={handleCreateProject}>
                      <Plus size={18} className="mr-2" />
                      Create Project
                    </Button>
                  )}
                </Card>
              )}
            </div>

            {/* Recent Activity Sidebar */}
            <div className="lg:col-span-1">
              <div className="mb-6">
                <h2 className="text-2xl font-bold mb-1">Recent Activity</h2>
                <p className="text-sm text-muted-foreground">Latest updates from your team</p>
              </div>

              <Card>
                <CardContent className="p-6">
                  <div className="space-y-4">
                    {recentActivity.map((activity) => (
                      <div
                        key={activity.id}
                        className="flex items-start space-x-3 pb-4 border-b border-border last:border-0 last:pb-0 hover:bg-accent/50 rounded-lg p-2 -mx-2 transition-colors cursor-pointer"
                      >
                        <div className="shrink-0 w-8 h-8 rounded-full bg-primary flex items-center justify-center">
                          <Activity size={16} className="text-primary-foreground" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium">
                            {activity.action}
                          </p>
                          <p className="text-xs text-muted-foreground mt-0.5">
                            {activity.project} • {activity.user}
                          </p>
                          <p className="text-xs text-muted-foreground mt-1">
                            {activity.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <Button variant="ghost" size="sm" className="w-full mt-4">
                    View All Activity
                  </Button>
                </CardContent>
              </Card>

              {/* Quick Actions */}
              <Card className="mt-6">
                <CardHeader>
                  <CardTitle className="text-lg">Quick Actions</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                    onClick={handleCreateProject}
                  >
                    <Plus size={18} className="mr-2" />
                    Create New Project
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                  >
                    <Users size={18} className="mr-2" />
                    Invite Team Member
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full justify-start"
                  >
                    <Clock size={18} className="mr-2" />
                    View Calendar
                  </Button>
                </CardContent>
              </Card>
            </div>
          </div>
      </main>
    </>
  );
}
