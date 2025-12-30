"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useDispatch, useSelector } from "react-redux";
import { changePassword, clearError } from "@/redux/slices/authSlice";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Card, CardContent } from "@/components/ui/Card";

export default function ChangePasswordPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user, loading, error } = useSelector((state) => state.auth);

  const [formData, setFormData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [validationErrors, setValidationErrors] = useState({});
  const [isTemporaryPassword, setIsTemporaryPassword] = useState(false);

  useEffect(() => {
    if (!user) {
      router.push("/login");
      return;
    }

    setIsTemporaryPassword(user.passwordChangeRequired || false);
    
    return () => {
      dispatch(clearError());
    };
  }, [user, router, dispatch]);

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
    if (error) {
      dispatch(clearError());
    }
    if (validationErrors[e.target.name]) {
      setValidationErrors({
        ...validationErrors,
        [e.target.name]: "",
      });
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!isTemporaryPassword && !formData.currentPassword) {
      errors.currentPassword = "Current password is required";
    }

    if (formData.newPassword.length < 6) {
      errors.newPassword = "Password must be at least 6 characters";
    }

    if (formData.newPassword !== formData.confirmPassword) {
      errors.confirmPassword = "Passwords do not match";
    }

    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!validateForm()) {
      return;
    }

    try {
      const passwordData = {
        newPassword: formData.newPassword,
      };

      if (!isTemporaryPassword) {
        passwordData.currentPassword = formData.currentPassword;
      }

      await dispatch(changePassword(passwordData)).unwrap();
      router.push("/projects");
    } catch (error) {
      console.error("Change password failed:", error);
    }
  };

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-linear-to-br from-blue-50 via-white to-indigo-50 px-4 py-12">
      <div className="w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-500">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-gray-900 mb-2 tracking-tight">
            {isTemporaryPassword ? "Set Your Password" : "Change Password"}
          </h1>
          <p className="text-gray-600 text-lg">
            {isTemporaryPassword
              ? "Please set a new password to continue"
              : "Update your account password"}
          </p>
        </div>

        <Card className="shadow-2xl border-gray-200/50 backdrop-blur-sm bg-white/95">
          <CardContent className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {error && (
                <div className="p-4 rounded-lg bg-error-bg border-l-4 border-error animate-in slide-in-from-top-2">
                  <p className="text-sm text-error-foreground font-medium">{error}</p>
                </div>
              )}

              {!isTemporaryPassword && (
                <Input
                  label="Current Password"
                  type="password"
                  name="currentPassword"
                  placeholder="Enter your current password"
                  value={formData.currentPassword}
                  onChange={handleChange}
                  required
                  error={validationErrors.currentPassword}
                />
              )}

              {isTemporaryPassword && (
                <div className="p-4 rounded-lg bg-blue-50 border-l-4 border-blue-500">
                  <p className="text-sm text-blue-800">
                    You are using a temporary password. Please set a new password to continue.
                  </p>
                </div>
              )}

              <Input
                label="New Password"
                type="password"
                name="newPassword"
                placeholder="Enter your new password"
                value={formData.newPassword}
                onChange={handleChange}
                required
                error={validationErrors.newPassword}
              />

              <Input
                label="Confirm New Password"
                type="password"
                name="confirmPassword"
                placeholder="Confirm your new password"
                value={formData.confirmPassword}
                onChange={handleChange}
                required
                error={validationErrors.confirmPassword}
              />

              <Button
                type="submit"
                className="w-full"
                loading={loading}
                disabled={loading}
              >
                {isTemporaryPassword ? "Set Password" : "Change Password"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

