"use client";

import { useEffect, useState, useRef, startTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import { logout } from "@/redux/slices/authSlice";
import Sidebar from "@/components/Sidebar";

const publicRoutes = new Set(["/", "/login", "/signup", "/auth/callback"]);

export default function AuthenticatedLayout({ children }) {
  const router = useRouter();
  const pathname = usePathname();
  const dispatch = useDispatch();
  const { user, isAuthenticated } = useSelector((state) => state.auth);
  const [mounted, setMounted] = useState(false);
  const mountedRef = useRef(false);

  // Track if component is mounted
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      startTransition(() => {
        setMounted(true);
      });
    }
  }, []);

  // Derive currentView from pathname
  const currentView = pathname?.startsWith("/dashboard") ? "dashboard"
    : pathname?.startsWith("/projects") ? "projects"
    : pathname?.startsWith("/team") ? "team"
    : pathname?.startsWith("/admin") ? "admin"
    : pathname?.startsWith("/settings") ? "settings"
    : "dashboard";

  // Handle view change from Sidebar
  const handleViewChange = (view) => {
    setCurrentView(view);
    switch (view) {
      case "dashboard":
        router.push("/dashboard");
        break;
      case "projects":
        router.push("/projects");
        break;
      case "team":
        router.push("/team");
        break;
      case "admin":
        router.push("/admin/users");
        break;
      case "settings":
        router.push("/settings");
        break;
      default:
        router.push("/projects");
    }
  };

  const handleLogout = () => {
    dispatch(logout());
    router.push("/login");
  };

  // Check if current route is public
  const isPublicRoute = pathname ? publicRoutes.has(pathname) : false;

  // Don't show sidebar on public routes
  if (isPublicRoute) {
    return <>{children}</>;
  }

  // Show loading state during mount
  if (!mounted) {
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
    <div className="h-screen flex overflow-hidden bg-background" suppressHydrationWarning>
      <Sidebar 
        user={user} 
        onLogout={handleLogout}
        currentView={currentView}
        onViewChange={handleViewChange}
      />
      
      <div className="flex-1 flex flex-col overflow-hidden lg:ml-64">
        {children}
      </div>
    </div>
  );
}

