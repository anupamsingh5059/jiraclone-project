"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";
import {
  LayoutDashboard,
  FolderKanban,
  Users,
  Settings,
  Menu,
  X,
  Shield,
} from "lucide-react";
import Avatar from "./ui/Avatar";
import { Button } from "./ui/Button";

const Sidebar = ({ user, onLogout, currentView, onViewChange }) => {
  const [isMobileOpen, setIsMobileOpen] = useState(false);

  const menuItems = [
    { id: "dashboard", label: "Dashboard", icon: LayoutDashboard },
    { id: "projects", label: "Projects", icon: FolderKanban },
    { id: "team", label: "Team", icon: Users },
    { id: "admin", label: "Admin Panel", icon: Shield, roles: ["admin", "manager"] },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  return (
    <>
      {/* Mobile menu button */}
      <div className="lg:hidden fixed top-4 left-4 z-50">
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsMobileOpen(!isMobileOpen)}
        >
          {isMobileOpen ? <X size={20} /> : <Menu size={20} />}
        </Button>
      </div>

      {/* Sidebar */}
      <aside
            className={cn(
          "fixed left-0 top-0 z-40 h-screen w-64 bg-card border-r border-border transition-transform duration-300 ease-in-out shrink-0",
          "lg:translate-x-0",
              isMobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"
            )}
          >
            <div className="flex h-full flex-col">
              {/* Logo */}
              <div className="flex h-16 items-center border-b border-border px-6">
                <div className="flex items-center space-x-2">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
                    <span className="text-primary-foreground font-bold text-sm">J</span>
                  </div>
                  <span className="text-xl font-bold bg-linear-to-r from-primary to-primary/80 bg-clip-text text-transparent">
                    Jira
                  </span>
                </div>
              </div>

              {/* Navigation */}
              <nav className="flex-1 space-y-1 px-4 py-6">
                {menuItems
                  .filter((item) => {
                    // Filter items based on user role
                    if (item.roles && user?.Role?.name) {
                      return item.roles.includes(user?.Role?.name);
                    }
                    return true;
                  })
                  .map((item) => {
                  const Icon = item.icon;
                  const isActive = currentView === item.id;
                  return (
                      <button
                      key={item.id}
                      onClick={() => {
                        onViewChange(item.id);
                        setIsMobileOpen(false);
                      }}
                      className={cn(
                        "w-full flex items-center space-x-3 px-4 py-3 rounded-lg text-sm font-medium transition-all duration-200",
                        isActive
                          ? "bg-primary/10 text-primary shadow-sm"
                          : "text-muted-foreground hover:bg-accent hover:text-accent-foreground"
                      )}
                    >
                      <Icon
                        size={20}
                        className={isActive ? "text-primary" : "text-muted-foreground"}
                      />
                      <span>{item.label}</span>
                      </button>
                  );
                })}
              </nav>

              {/* User section */}
              <div className="border-t border-border p-4">
                <div 
                  className="flex items-center space-x-3 px-2 py-2 rounded-lg hover:bg-accent transition-colors"
                >
                  <Avatar>
                    <Avatar.Fallback>
                      {(user?.fullname || user?.email || "U")[0].toUpperCase()}
                    </Avatar.Fallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium truncate">
                      {user?.fullname || "User"}
                    </p>
                    <p className="text-xs text-muted-foreground truncate">
                      {user?.email}
                    </p>
                  </div>
                </div>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={onLogout}
                  className="w-full mt-2 justify-start"
                >
                  Logout
                </Button>
              </div>
            </div>
          </aside>

      {/* Overlay for mobile */}
        {isMobileOpen && (
        <div
            className="fixed inset-0 bg-overlay z-30 lg:hidden"
            onClick={() => setIsMobileOpen(false)}
          />
        )}
    </>
  );
};

export default Sidebar;
