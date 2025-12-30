"use client";

import { useEffect, useState, useRef, startTransition } from "react";
import PropTypes from "prop-types";
import { usePathname, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "@/redux/slices/authSlice";
import Sidebar from "@/components/layout/Sidebar";
import GlobalHeader from "@/components/layout/GlobalHeader";
import {
  SidebarProvider,
  SidebarInset,
  SidebarTrigger,
} from "@/components/ui/sidebar";

// Public routes that don't require authentication
const publicRoutes = new Set(["/", "/login", "/signup", "/auth/callback"]);

const VIEW_ROUTES = {
  dashboard: "/dashboard",
  projects: "/projects",
  team: "/teams",
  admin: "/admin",
  settings: "/settings",
};

export default function AuthenticatedLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { user, isAuthenticated, loading } = useSelector((state) => state.auth);
  const [mounted, setMounted] = useState(false);
  const mountedRef = useRef(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      startTransition(() => {
        setMounted(true);
      });
    }
  }, []);

  // Authentication check middleware
  useEffect(() => {
    if (!mounted) return;

    const checkAuthentication = () => {
      const currentPath = pathname || "/";
      const isPublic = publicRoutes.has(currentPath);

      if (isPublic) {
        setIsCheckingAuth(false);
        return;
      }

      // Allow change-password page to be accessible (will check auth separately)
      if (currentPath === "/change-password") {
        if (!isAuthenticated) {
          router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
          return;
        }
        setIsCheckingAuth(false);
        return;
      }

      if (!isAuthenticated) {
        router.push(`/login?redirect=${encodeURIComponent(currentPath)}`);
        return;
      }

      // Check if password change is required (except if already on change-password page)
      if (user?.passwordChangeRequired && currentPath !== "/change-password") {
        router.push("/change-password");
        return;
      }

      // Check if user is trying to access admin routes without admin/manager role
      const isAdminRoute = currentPath.startsWith("/admin");
      if (isAdminRoute && user?.role !== "admin" && user?.role !== "manager") {
        // Redirect non-admins away from admin routes
        router.push("/projects");
        return;
      }

      // Authentication check complete - allow page to render
      setIsCheckingAuth(false);
    };

    const timer = setTimeout(checkAuthentication, 100);
    return () => clearTimeout(timer);
  }, [mounted, pathname, isAuthenticated, user, router]);

  const getCurrentView = (pathname = "") => {
    return (
      Object.keys(VIEW_ROUTES).find((view) =>
        pathname.startsWith(VIEW_ROUTES[view])
      ) || "dashboard"
    );
  };

  // Derive currentView directly from pathname
  const currentView = getCurrentView(pathname);

  const handleViewChange = (view) => {
    const route = VIEW_ROUTES[view] || VIEW_ROUTES.projects;
    router.push(route);
  };

  const handleLogout = () => {
    dispatch(logout());
    router.push("/login");
  };

  // Check if current route is public
  const isPublicRoute = pathname ? publicRoutes.has(pathname) : false;

  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show loading state during mount or auth check
  if (!mounted || isCheckingAuth || loading) {
    return (
      <div className="h-screen flex items-center justify-center bg-background" suppressHydrationWarning>
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary mx-auto mb-4"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show sidebar layout for authenticated pages
  return (
    <div className="w-screen max-w-full overflow-x-hidden">
      <SidebarProvider className="w-full max-w-full overflow-hidden">
        <Sidebar 
          user={user} 
          onLogout={handleLogout}
          currentView={currentView}
          onViewChange={handleViewChange}
        />
        <SidebarInset className="w-full max-w-full overflow-hidden">
          <header className="sticky top-0 z-30 bg-background/80 backdrop-blur-md border-b border-border shadow-sm shrink-0 min-w-0 overflow-hidden w-full max-w-full">
            <div className="flex h-16 items-center gap-2 px-4 w-full min-w-0 max-w-full">
              <SidebarTrigger className="-ml-1 shrink-0" />
                <GlobalHeader />
            </div>
          </header>
          <div className="flex flex-1 flex-col gap-4 p-4 overflow-y-auto min-w-0 w-full max-w-full">
            {children}
          </div>
        </SidebarInset>
      </SidebarProvider>
    </div>
  );
}

AuthenticatedLayout.propTypes = {
  children: PropTypes.node.isRequired,
};

