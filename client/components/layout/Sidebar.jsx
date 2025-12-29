"use client";

import { useState } from "react";
import PropTypes from "prop-types";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Settings,
  Shield,
  LogOut,
  ChevronRight,
} from "lucide-react";
// import Avatar from "@/components/ui/Avatar";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import Link from "next/link";

const SidebarComponent = ({ user, onLogout, currentView, onViewChange }) => {
  const [isProfileSubmenuOpen, setIsProfileSubmenuOpen] = useState(false);

  const menuItems = [
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "team", label: "Teams", icon: Users },
    { id: "admin", label: "Admin Panel", icon: Shield, roles: ["admin", "manager"] },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const filteredMenuItems = menuItems.filter((item) => {
    // Filter items based on user role
    if (item.roles && user?.Role?.name) {
      return item.roles.includes(user?.Role?.name);
    }
    return true;
  });

  const profilemenuItems = [
     { id: "dashboard", 
      label: "Dashboard", 
      icon: LayoutDashboard },
    {
      id: "settings",
      label: "Settings",
      icon: Settings,
    },
    {
      id: "logout",
      label: "Logout",
      icon: LogOut,
      onClick: () => {
        setIsProfileSubmenuOpen(false);
        onLogout();
      },
    },
  ];

  const handleProfileClick = () => {
    setIsProfileSubmenuOpen(!isProfileSubmenuOpen);
  };

  return (
    <Sidebar>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton size="lg" asChild>
              <Link href="/projects" >
                <div className="flex aspect-square size-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                  <span className="text-sm font-bold">J</span>
                </div>
                <div className="grid flex-1 text-left leading-tight">
                  <span className="truncate font-semibold">Jira</span>
                  <span className="truncate text-sm text-sidebar-foreground/70">Project Management</span>
                </div>
              </Link>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>

      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {filteredMenuItems.map((item) => {
                const Icon = item.icon;
                const isActive = currentView === item.id;
                return (
                  <SidebarMenuItem key={item.id}>
                    <SidebarMenuButton
                      isActive={isActive}
                      onClick={() => onViewChange(item.id)}
                      tooltip={item.label}
                    >
                      <Icon size={16} />
                      <span>{item.label}</span>
                    </SidebarMenuButton>
                  </SidebarMenuItem>
                );
              })}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>

      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            {isProfileSubmenuOpen && (
              <div className="mb-1.5 space-y-0.5 rounded-lg border border-sidebar-border bg-sidebar/50 p-1.5 backdrop-blur-sm">
                {profilemenuItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      onClick={() => {
                        setIsProfileSubmenuOpen(false);
                        onViewChange(item.id);
                      }}
                      className="flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-sm font-medium text-sidebar-foreground transition-all hover:bg-sidebar-accent hover:text-sidebar-accent-foreground focus:outline-none focus:ring-2 focus:ring-sidebar-ring"
                    >
                      <Icon size={16} className="shrink-0" />
                      <span>{item.label}</span>
                    </button>
                  );
                })}
              </div>
            )}
            <SidebarMenuButton
              size="lg"
              onClick={handleProfileClick}
              tooltip="Account"
              data-state={isProfileSubmenuOpen ? "open" : "closed"}
            >
              {/* <Avatar className="h-8 w-8 rounded-lg">
                <Avatar.Fallback className="rounded-lg">
                  {(user?.fullname || user?.email || "U")[0].toUpperCase()}
                </Avatar.Fallback>
              </Avatar> */}
              <div className="grid flex-1 text-left text-sm leading-tight">
                <span className="truncate font-semibold">
                  {user?.fullname || "User"}
                </span>
                <span className="truncate text-xs text-sidebar-foreground/70">
                  {user?.email}
                </span>
              </div>
              <ChevronRight 
                className={`ml-auto size-4 transition-transform ${isProfileSubmenuOpen ? 'rotate-90' : ''}`}
              />
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarFooter>
    </Sidebar>
  );
};

SidebarComponent.propTypes = {
  user: PropTypes.shape({
    fullname: PropTypes.string,
    email: PropTypes.string,
    Role: PropTypes.shape({
      name: PropTypes.string,
    }),
  }),
  onLogout: PropTypes.func.isRequired,
  currentView: PropTypes.string.isRequired,
  onViewChange: PropTypes.func.isRequired,
};

export default SidebarComponent;