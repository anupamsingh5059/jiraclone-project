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
import { Input } from "@/components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/Card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/Dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Badge } from "@/components/ui/Badge";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Users,
  Shield,
} from "lucide-react";

export default function UsersManagementPage() {
  const router = useRouter();
  const dispatch = useDispatch();
  const { user: currentUser, isAuthenticated, loading: authLoading, error: authError } = useSelector((state) => state.auth);
  const { users, loading, error, pagination } = useSelector((state) => state.users);

  const mountedRef = useRef(false);
  const [mounted, setMounted] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [isDeleteDialogOpen, setIsDeleteDialogOpen] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({
    email: "",
    fullname: "",
    roleName: "",
  });
  const [createFormData, setCreateFormData] = useState({
    email: "",
    fullname: "",
    password: "",
    roleName: "user",
  });

  // Handle client-side mounting
  useEffect(() => {
    if (!mountedRef.current) {
      mountedRef.current = true;
      startTransition(() => {
        setMounted(true);
      });
    }
  }, []);

  // Check if user has admin/manager role
  useEffect(() => {
    if (!mounted) return;

    if (!isAuthenticated) {
      router.push("/login");
      return;
    }

    // Fetch initial data
    if (currentUser?.role === "admin" || currentUser?.role === "manager") {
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


  const handleEditUser = (user) => {
    console.log("user", user);
    setSelectedUser(user);
    setFormData({
      email: user.email,
      fullname: user.fullname,
      roleName: user.Role?.name || "",
    });
    setIsEditDialogOpen(true);
  };

  const handleUpdateUser = async () => {
    try {
      const updateData = { ...formData };
      console.log("updateData", updateData);
      console.log("selectedUser", selectedUser);
      await dispatch(updateUser({ id: selectedUser.id, userData: updateData }));
      setIsEditDialogOpen(false);
      setSelectedUser(null);
      setFormData({ email: "", fullname: "", password: "", roleName: "" });
      const offset = (pagination.page - 1) * pagination.limit;
      dispatch(fetchUsers({ offset, limit: pagination.limit }));
    } catch (error) {
      console.error("Failed to update user:", error);
    }
  };

  const handleCreateUser = async () => {
    try {
      const result = await dispatch(
        registerUser({
          email: createFormData.email,
          fullname: createFormData.fullname,
          password: createFormData.password,
          roleName: createFormData.roleName,
        })
      );

      if (registerUser.fulfilled.match(result)) {
        setIsCreateDialogOpen(false);
        setCreateFormData({ email: "", fullname: "", password: "", roleName: "" });
        dispatch(clearAuthError());
        const offset = (pagination.page - 1) * pagination.limit;
        dispatch(fetchUsers({ offset, limit: pagination.limit }));
        router.push("/admin/users");
      }
    } catch (error) {
      console.error("Failed to create user:", error);
    }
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
              <th className="text-left p-4 font-semibold">User</th>
              <th className="text-left p-4 font-semibold">Role</th>
              <th className="text-left p-4 font-semibold">Created</th>
              <th className="text-right p-4 font-semibold">Actions</th>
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
                      onClick={() => handleEditUser(user)}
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
          {/* Header */}
          <div className="mb-8">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold flex items-center gap-2">
                  <Shield className="text-primary" size={32} />
                  User Management
                </h1>
                <p className="text-muted-foreground mt-2">
                  Manage users, roles, and permissions
                </p>
              </div>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus size={18} className="mr-2" />
                Create User
              </Button>
            </div>
          </div>

          {/* Filters */}
          <Card className="mb-6">
            <CardContent className="p-4">
              <div className="flex flex-col sm:flex-row gap-4">
                <div className="flex-1">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" size={18} />
                    <Input
                      placeholder="Search by email or name..."
                      // value={filters.search}
                      // onChange={(e) => handleSearch(e.target.value)}
                      type="text"
                      className="pl-10"
                    />
                  </div>
                </div>
                <Select 
                >
                  <SelectTrigger className="w-full sm:w-[200px] size='sm'">
                    <SelectValue placeholder="Filter by role" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Roles</SelectItem>
                    <SelectItem value="admin">Admin</SelectItem>
                    <SelectItem value="manager">Manager</SelectItem>
                    <SelectItem value="user">User</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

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

              {/* Pagination */}
              {pagination.pages > 1 && (
                <div className="flex items-center justify-between mt-6">
                  <p className="text-sm text-muted-foreground">
                    Page {pagination.page} of {pagination.pages}
                  </p>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newPage = pagination.page - 1;
                        const offset = (newPage - 1) * pagination.limit;
                        dispatch(fetchUsers({ offset, limit: pagination.limit }));
                      }}
                      disabled={pagination.page === 1 || loading}
                    >
                      Previous
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        const newPage = pagination.page + 1;
                        const offset = (newPage - 1) * pagination.limit;
                        dispatch(fetchUsers({ offset, limit: pagination.limit }));
                      }}
                      disabled={pagination.page === pagination.pages || loading}
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
      </main>

      {/* Create User Dialog */}
      <Dialog open={isCreateDialogOpen} onOpenChange={(open) => {
        setIsCreateDialogOpen(open);
        if (!open) {
          dispatch(clearAuthError());
          setCreateFormData({ email: "", fullname: "", password: "", roleName: "user" });
        }
      }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create User</DialogTitle>
            <DialogDescription>
              Create a new user account. A password is required for the user to log in.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            {authError && (
              <div className="p-4 rounded-lg bg-error-bg border-l-4 border-error animate-in slide-in-from-top-2">
                <p className="text-sm text-error-foreground font-medium">{authError}</p>
              </div>
            )}
            <div>
              <label htmlFor="create-user-email" className="text-sm font-medium mb-2 block text-foreground">Email</label>
              <Input
                id="create-user-email"
                type="email"
                value={createFormData.email}
                onChange={(e) => setCreateFormData({ ...createFormData, email: e.target.value })}
                placeholder="user@example.com"
              />
            </div>
            <div>
              <label htmlFor="create-user-fullname" className="text-sm font-medium mb-2 block text-foreground">Full Name</label>
              <Input
                id="create-user-fullname"
                type="text"
                value={createFormData.fullname}
                onChange={(e) => setCreateFormData({ ...createFormData, fullname: e.target.value })}
                placeholder="John Doe"
              />
            </div>
            <div>
              <label htmlFor="create-user-password" className="text-sm font-medium mb-2 block text-foreground">Password</label>
              <Input
                id="create-user-password"
                type="password"
                value={createFormData.password}
                onChange={(e) => setCreateFormData({ ...createFormData, password: e.target.value })}
                placeholder="Enter password"
              />
            </div>
            <div>
              <label htmlFor="create-user-role" className="text-sm font-medium mb-2 block text-foreground">
                Role
              </label>
              <Select 
                value={createFormData.roleName} 
                onValueChange={(value) => setCreateFormData({ ...createFormData, roleName: value })}
              >
                <SelectTrigger id="create-user-role" className="w-full" size="sm">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="user">User</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="admin">Admin</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateUser} disabled={authLoading || loading}>
              {authLoading || loading ? "Creating..." : "Create User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>
              Update user information. Leave password empty to keep current password.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div>
              <label htmlFor="edit-user-email" className="text-sm font-medium mb-2 block text-foreground">Email</label>
              <Input
                id="edit-user-email"
                label="Email"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="edit-user-fullname" className="text-sm font-medium mb-2 block text-foreground">Full Name</label>
              <Input
                id="edit-user-fullname"
                type="text"
                value={formData.fullname}
                onChange={(e) => setFormData({ ...formData, fullname: e.target.value })}
              />
            </div>
            <div>
              <label htmlFor="edit-user-role" className="text-sm font-medium mb-2 block text-foreground">
                Role
              </label>
              <Select value={formData.roleName} onValueChange={(value) => setFormData({ ...formData, roleName: value })}>
                <SelectTrigger id="edit-user-role" className="w-full" size="sm">
                  <SelectValue placeholder="Select a role" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="admin">Admin</SelectItem>
                  <SelectItem value="manager">Manager</SelectItem>
                  <SelectItem value="user">User</SelectItem>
                </SelectContent>
              </Select>
            </div>

          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdateUser} disabled={loading}>
              {loading ? "Updating..." : "Update User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete User Dialog */}
      <Dialog open={isDeleteDialogOpen} onOpenChange={setIsDeleteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete User</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete {selectedUser?.fullname}? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setIsDeleteDialogOpen(false)}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteUser} disabled={loading}>
              {loading ? "Deleting..." : "Delete User"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

