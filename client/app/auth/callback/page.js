"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useDispatch } from "react-redux";
import { setCredentials } from "@/redux/slices/authSlice";
import { authApi } from "@/redux/api";

export default function AuthCallbackPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useDispatch();

  useEffect(() => {
    const handleOAuthCallback = async () => {
      try {
        const token = searchParams.get("token");
        const userParam = searchParams.get("user");

        if (token && userParam) {
          const user = JSON.parse(decodeURIComponent(userParam));
          dispatch(setCredentials({ user, token }));
          
          if (user.passwordChangeRequired) {
            router.replace("/change-password");
          } else {
            router.replace("/projects");
          }
        } else {
          try {
            const data = await authApi.getCurrentUser();
            dispatch(setCredentials({ user: data.user, token: data.token }));
            
            if (data.user?.passwordChangeRequired) {
              router.replace("/change-password");
            } else {
              router.replace("/projects");
            }
          } catch (error) {
            console.error("Failed to get current user:", error);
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

