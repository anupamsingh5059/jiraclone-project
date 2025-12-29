"use client";

import { useEffect, useState, useRef, startTransition } from "react";
import { useRouter } from "next/navigation";
import { useSelector, useDispatch } from "react-redux";
import {
  fetchUsers,
  updateUser,
  deleteUser,
  clearError,
} from "@/redux/slices/userSlice";
import { registerUser, clearError as clearAuthError } from "@/redux/slices/authSlice";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import { Badge } from "@/components/ui/Badge";
import { Edit, Trash2, Users, Shield, UserPlus } from "lucide-react";
import Pagination from "@/components/admin/Pagination";
import UserDialog from "@/components/admin/UserDialog";
import DeleteDialog from "@/components/admin/DeleteDialog";
import SearchAndFilterBar from "@/components/common/SearchAndFilterBar";

export default function UsersManagementPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user: currentUser, isAuthenticated, loading: authLoading, error: authError } = useSelector((state) => state.auth);
  const { users, loading, error, pagination } = useSelector((state) => state.users);

  const mountedRef = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [isUserDialogOpen, setIsUserDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [dialogMode, setDialogMode] = useState("create");
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");

  // Handle client-side mounting
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      startTransition(() => {
        setMounted(true);
      });
    }
  }, []);

  useEffect(() => {
    if (!mounted) return;

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    if (["admin", "manager"].includes(currentUser?.role)) {
      const offset = (pagination.page - 1) * pagination.limit;
      dispatch(fetchUsers({ offset, limit: pagination.limit }));
    }
  }, [mounted, isAuthenticated, currentUser, router, dispatch, pagination.page, pagination.limit]);

  // Fetch users when pagination changes
  useEffect(() => {
    if (isAuthenticated && (currentUser?.role === "admin" || currentUser?.role === "manager")) {
      const offset = (pagination.page - 1) * pagination.limit;
      dispatch(fetchUsers({ offset, limit: pagination.limit }));
    }
  }, [pagination.page, pagination.limit, dispatch, isAuthenticated, currentUser]);


  const handleOpenUserDialog = (mode, user = null) => {
    setDialogMode(mode);
    setSelectedUser(user);
    setIsUserDialogOpen(true);
  };

  const handleSaveUser = async (formData) => {
    try {
      if (dialogMode === "edit") {
        const updateData = {
          email: formData.email,
          fullname: formData.fullname,
          roleName: formData.roleName,
        };
        await dispatch(updateUser({ id: selectedUser.id, userData: updateData }));
        setIsUserDialogOpen(false);
        setSelectedUser(null);
      } else {
        // Only include password if it's provided (not empty)
        const registerData = {
          email: formData.email,
          fullname: formData.fullname,
          roleName: formData.roleName,
        };
        
        // Only add password if it's not empty
        if (formData?.password?.trim()) {
          registerData.password = formData.password;
        }
        
        const result = await dispatch(registerUser(registerData));

        if (registerUser.fulfilled.match(result)) {
          setIsUserDialogOpen(false);
          dispatch(clearAuthError());
        }
      }

      // Refresh users list
      const offset = (pagination.page - 1) * pagination.limit;
      dispatch(fetchUsers({ offset, limit: pagination.limit }));
    } catch (error) {
      console.error(`Failed to ${dialogMode} user:`, error);
    }
  };

  const handlePageChange = (newPage) => {
    const offset = (newPage - 1) * pagination.limit;
    dispatch(fetchUsers({ offset, limit: pagination.limit }));
  };

  const handleDeleteUser = async () => {
    try {
      await dispatch(deleteUser(selectedUser.id)).unwrap();
      setIsDeleteDialogOpen(false);
      setSelectedUser(null);
      const offset = (pagination.page - 1) * pagination.limit;
      dispatch(fetchUsers({ offset, limit: pagination.limit }));
    } catch (error) {
      console.error("Failed to delete user:", error);
    }
  };

  const getRoleBadgeVariant = (roleName) => {
    switch (roleName) {
      case "admin":
        return "destructive";
      case "manager":
        return "info";
      default:
        return "secondary";
    }
  };

  const renderUsersContent = () => {
    if (loading) {
      return (
        <div className="flex items-center justify-center py-12">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary"></div>
        </div>
      );
    }

    if (users.length === 0) {
      return (
        <div className="text-center py-12">
          <Users size={48} className="mx-auto text-muted-foreground mb-4" />
          <p className="text-muted-foreground">No users found</p>
        </div>
      );
    }

    return (
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b">
              <th scope="col" className="text-left p-4 font-semibold">User</th>
              <th scope="col" className="text-left p-4 font-semibold">Role</th>
              <th scope="col" className="text-left p-4 font-semibold">Created</th>
              <th scope="col" className="text-right p-4 font-semibold">Actions</th>
            </tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id} className="border-b hover:bg-accent/50 transition-colors">
                <td className="p-4">
                  <div>
                    <p className="font-medium">{user.fullname}</p>
                    <p className="text-sm text-muted-foreground">{user.email}</p>
                  </div>
                </td>
                <td className="p-4">
                  <Badge variant={getRoleBadgeVariant(user.Role?.name)}>
                    {user.Role?.name || "N/A"}
                  </Badge>
                </td>
                <td className="p-4 text-sm text-muted-foreground">
                  {new Date(user.createdAt).toLocaleDateString()}
                </td>
                <td className="p-4">
                  <div className="flex items-center justify-end gap-2">
                    <Button
                      variant="ghost"
                      size="icon"
                      disabled={user.id === currentUser?.id}
                      onClick={() => handleOpenUserDialog("edit", user)}
                    >
                      <Edit size={16} />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => {
                        setSelectedUser(user);
                        setIsDeleteDialogOpen(true);
                      }}
                      disabled={user.id === currentUser?.id}
                    >
                      <Trash2 size={16} className="text-destructive" />
                    </Button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  };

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

  if (!isAuthenticated || (currentUser?.role !== "admin" && currentUser?.role !== "manager")) {
    return null;
  }

  return (
    <>
      <main className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="mb-8">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
             <Shield className="text-primary" size={32} />
            User Management
          </h1>
            <p className="text-muted-foreground mt-2">Manage users, roles, and permissions</p>
        </div>
      </div>
    </div>

              <SearchAndFilterBar
                searchValue={searchQuery}
                onSearchChange={(e) => setSearchQuery(e.target.value)}
                searchPlaceholder="Search by email or name..."
                showFilter={false}
                showSelect={true}
                selectValue={roleFilter}
                onSelectChange={setRoleFilter}
                selectPlaceholder="Filter by role"
                selectOptions={[
                  { value: "all", label: "All Roles" },
                  { value: "admin", label: "Admin" },
                  { value: "manager", label: "Manager" },
                  { value: "user", label: "User" },
                ]}
                actionButtons={[
                  {
                    icon: UserPlus,
                    label: "Create User",
                    onClick: () => handleOpenUserDialog("create"),
                    variant: "default",
                  },
                ]}
              />

          {/* Error Message */}
          {error && (
            <Card className="mb-6 border-destructive">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <p className="text-destructive">{error}</p>
                  <Button variant="ghost" size="sm" onClick={() => dispatch(clearError())}>
                    Dismiss
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Users Table */}
          <Card>
            <CardHeader>
              <CardTitle>Users ({pagination.total})</CardTitle>
              <CardDescription>
                Showing {users.length} of {pagination.total} users
              </CardDescription>
            </CardHeader>
            <CardContent>
              {renderUsersContent()}

              <Pagination
                pagination={pagination}
                loading={loading}
                onPageChange={handlePageChange}
              />
            </CardContent>
          </Card>
      </main>

      <UserDialog
        open={isUserDialogOpen}
        onOpenChange={setIsUserDialogOpen}
        mode={dialogMode}
        user={selectedUser}
        loading={loading || authLoading}
        error={authError}
        onSubmit={handleSaveUser}
        onClearError={() => dispatch(clearAuthError())}
      />

      <DeleteDialog
        open={isDeleteDialogOpen}
        onOpenChange={setIsDeleteDialogOpen}
        title="Delete User"
        itemName={selectedUser?.fullname}
        loading={loading}
        onConfirm={handleDeleteUser}
      />
    </>
  );
}

