"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Button } from "@/components/ui/Button";
import { AlertCircle, Home, ArrowLeft } from "lucide-react";

export default function NotFoundPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const resourceType = searchParams.get("type") || "resource";
  const resourceId = searchParams.get("id");

  useEffect(() => {
    document.title = "Page not found";
  }, []);

  const getResourceMessage = () => {
    switch (resourceType) {
      case "task":
        return "This task may have been deleted or moved.";
      case "project":
        return "This project may have been deleted or moved.";
      case "team":
        return "This team may have been deleted or moved.";
      default:
        return "This resource may have been deleted or moved.";
    }
  };

  return (
    <div className="flex items-center justify-center min-h-[calc(100vh-200px)] px-4">
      <div className="text-center max-w-md w-full">
        <div className="mb-6 flex justify-center">
          <div className="rounded-full bg-destructive/10 p-4">
            <AlertCircle className="h-12 w-12 text-destructive" />
          </div>
        </div>
        
        <h1 className="text-4xl font-bold mb-4">404</h1>
        <h2 className="text-2xl font-semibold mb-2">Page Not Found</h2>
        <p className="text-muted-foreground mb-4">
          {getResourceMessage()}
        </p>
        
        {resourceId && (
          <p className="text-sm text-muted-foreground mb-6">
            {resourceType === "task" && `Task ID: ${resourceId}`}
            {resourceType === "project" && `Project ID: ${resourceId}`}
            {resourceType === "team" && `Team ID: ${resourceId}`}
          </p>
        )}

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            onClick={() => router.back()}
            variant="outline"
            className="flex items-center gap-2"
          >
            <ArrowLeft size={16} />
            Go Back
          </Button>
          <Button
            onClick={() => router.push("/projects")}
            className="flex items-center gap-2"
          >
            <Home size={16} />
            Go to Projects
          </Button>
        </div>
      </div>
    </div>
  );
}

