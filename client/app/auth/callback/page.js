"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setCredentials } from "@/redux/slices/authSlice";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        // Get the token and user from URL params or make a request to verify
        // Since OAuth returns to backend first, we need to check if we have the data
        const token = searchParams.get("token");
        const userParam = searchParams.get("user");

        if (token && userParam) {
          const user = JSON.parse(decodeURIComponent(userParam));
          
          console.log("User:", user);
          
          // Update Redux state
          dispatch(setCredentials({ user, token }));
          if (user.role === "admin") {
            router.push("/admin/users");
          } else {
            router.push("/dashboard");
          }

        } else {
          // If no token in URL, the backend should have set it via cookie or redirect
          // Try to fetch user info from backend
          const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:3000/api"}/auth/me`, {
            credentials: "include",
          });
          
          if (response.ok) {
            const data = await response.json();
            console.log("User:", data.user);
            dispatch(setCredentials({ user: data.user, token: data.token }));
            user.role === "admin" ? router.push("/admin/users") : router.push("/dashboard");
          } else {
            router.push("/login?error=oauth_failed");
          }
        }
      } catch (error) {
        console.error("OAuth callback error:", error);
        router.push("/login?error=oauth_failed");
      }
    };

    handleOAuthCallback();
  }, [router, searchParams, dispatch]);

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
        <p className="text-gray-600">Completing authentication...</p>
      </div>
    </div>
  );
}

