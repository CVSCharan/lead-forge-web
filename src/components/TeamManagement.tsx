"use client";

import { useEffect, useMemo, useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
} from "lucide-react";
import { validatePasswordStrength } from "@/lib/password";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";

interface ManagedUser {
  id: string;
  email: string;
  role: "admin" | "demo";
  created_at: string;
  auth_ready: boolean;
  last_sign_in_at: string | null;
}

export function TeamManagement({ isDemo }: { isDemo: boolean }) {
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [loading, setLoading] = useState(false);

  // Top toolbar filters
  const [searchQuery, setSearchQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState<"all" | "admin" | "demo">("all");

  // Add User modal state
  const [addOpen, setAddOpen] = useState(false);
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [adminPassword, setAdminPassword] = useState("");
  const [modalError, setModalError] = useState("");
  const [role, setRole] = useState<"admin" | "demo">("admin");

  // Selected User modal state
  const [selectedUser, setSelectedUser] = useState<ManagedUser | null>(null);
  const [editRole, setEditRole] = useState<"admin" | "demo">("admin");
  const [savingRole, setSavingRole] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [manageAdminPassword, setManageAdminPassword] = useState("");
  const [manageError, setManageError] = useState("");

  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  async function fetchUsers() {
    if (isDemo) return;
    setLoading(true);
    try {
      const res = await fetch("/api/users", { cache: "no-store" });
      const data = (await res.json()) as { ok?: boolean; users?: ManagedUser[]; error?: string };
      if (res.ok && data.ok && data.users) {
        setUsers(data.users);
      } else {
        setFeedback({ type: "err", text: data.error || "Failed to load users." });
      }
    } catch {
      setFeedback({ type: "err", text: "Network error loading users." });
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const t = setTimeout(() => {
      void fetchUsers();
    }, 0);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDemo]);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users.filter((u) => {
      if (roleFilter !== "all" && u.role !== roleFilter) return false;
      if (q && !u.email.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [users, searchQuery, roleFilter]);

  const pwCheck = useMemo(() => validatePasswordStrength(password), [password]);

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setModalError("");
    if (!pwCheck.valid) {
      setModalError(pwCheck.error || "Password does not meet security requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setModalError("Passwords do not match.");
      return;
    }
    if (!adminPassword) {
      setModalError("Enter your current Admin password to authorize user creation.");
      return;
    }
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role, adminPassword }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: ManagedUser; error?: string };
      if (res.ok && data.ok && data.user) {
        setUsers((prev) => [data.user!, ...prev.filter((u) => u.email !== data.user!.email)]);
        setEmail("");
        setPassword("");
        setConfirmPassword("");
        setAdminPassword("");
        setAddOpen(false);
        setFeedback({
          type: "ok",
          text: `Created ${data.user.email} (${data.user.role}). Ready to sign in.`,
        });
      } else {
        setModalError(data.error || "Could not create user.");
      }
    } finally {
      setCreating(false);
    }
  }

  function openUserModal(u: ManagedUser) {
    setSelectedUser(u);
    setEditRole(u.role);
    setConfirmRemove(false);
    setManageAdminPassword("");
    setManageError("");
  }

  async function handleSaveRole() {
    if (!selectedUser) return;
    setManageError("");
    if (editRole === "admin" && !manageAdminPassword) {
      setManageError("Current Admin password is required to promote a user to Admin.");
      return;
    }
    setSavingRole(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/users", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: selectedUser.id,
          role: editRole,
          adminPassword: editRole === "admin" ? manageAdminPassword : undefined,
        }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (res.ok && data.ok) {
        setUsers((prev) => prev.map((u) => (u.id === selectedUser.id ? { ...u, role: editRole } : u)));
        setSelectedUser((prev) => (prev ? { ...prev, role: editRole } : null));
        setManageAdminPassword("");
        setFeedback({ type: "ok", text: `Updated ${selectedUser.email} to ${editRole}.` });
      } else {
        setManageError(data.error || "Failed to update role.");
      }
    } finally {
      setSavingRole(false);
    }
  }

  async function handleDeleteUser() {
    if (!selectedUser) return;
    setManageError("");
    if (!manageAdminPassword) {
      setManageError("Enter your current Admin password to confirm removal.");
      return;
    }
    const target = selectedUser;
    setFeedback(null);
    const res = await fetch("/api/users", {
      method: "DELETE",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: target.id, adminPassword: manageAdminPassword }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok && data.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== target.id));
      setSelectedUser(null);
      setConfirmRemove(false);
      setManageAdminPassword("");
      setFeedback({ type: "ok", text: `Removed ${target.email}.` });
    } else {
      setManageError(data.error || "Could not remove user.");
    }
  }

  if (isDemo) {
    return (
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <Lock className="size-4 text-primary" />
            Team &amp; User Management
          </CardTitle>
          <CardDescription>
            Demo accounts have read-only access. Sign in as an Admin on <code>/login</code> to create or manage
            platform users.
          </CardDescription>
        </CardHeader>
      </Card>
    );
  }

  const isSelectedSeed =
    selectedUser?.email === "demo@leadforge.local" || selectedUser?.email === "admin@leadforge.local";

  return (
    <div className="space-y-4">
      {/* Top Filter & Action Toolbar */}
      <Card className="p-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="pointer-events-none absolute left-3 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              className="pl-8 h-9"
              placeholder="Search user by email..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
          </div>

          <Select value={roleFilter} onValueChange={(v) => setRoleFilter(v as "all" | "admin" | "demo")}>
            <SelectTrigger className="w-[140px] h-9">
              <SelectValue placeholder="All Roles" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Roles</SelectItem>
              <SelectItem value="admin">Admin</SelectItem>
              <SelectItem value="demo">Demo</SelectItem>
            </SelectContent>
          </Select>

          <Button type="button" variant="outline" size="sm" className="h-9" onClick={fetchUsers} disabled={loading}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            <span className="hidden sm:inline">Refresh</span>
          </Button>

          <Dialog open={addOpen} onOpenChange={setAddOpen}>
            <DialogTrigger asChild>
              <Button size="sm" className="h-9 ml-auto">
                <UserPlus className="size-3.5" />
                Add User
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Add Platform User</DialogTitle>
                <DialogDescription>
                  Creates a confirmed Supabase Auth account and syncs <code>user_profiles</code>.
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleCreateUser} className="grid gap-3.5 pt-1">
                <div className="grid gap-1.5">
                  <Label htmlFor="new-user-email">Email Address</Label>
                  <Input
                    id="new-user-email"
                    type="email"
                    required
                    placeholder="staff@yourdomain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="new-user-password">Temporary Password</Label>
                  <div className="relative">
                    <Input
                      id="new-user-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      placeholder="Strong password (8+ chars)"
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="pr-9"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-1 pt-1 text-[11px]">
                    {[
                      ["8+ chars", pwCheck.checks.minLength],
                      ["Uppercase", pwCheck.checks.uppercase],
                      ["Lowercase", pwCheck.checks.lowercase],
                      ["Number", pwCheck.checks.number],
                      ["Special char", pwCheck.checks.special],
                    ].map(([label, ok]) => (
                      <span key={String(label)} className={ok ? "text-emerald-500" : "text-muted-foreground"}>
                        {ok ? "✓" : "○"} {label}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="grid gap-1.5">
                  <Label htmlFor="confirm-user-password">Confirm Password</Label>
                  <Input
                    id="confirm-user-password"
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Re-enter temporary password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                <div className="grid gap-1.5">
                  <Label>Role</Label>
                  <Select value={role} onValueChange={(v) => setRole(v as "admin" | "demo")}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin (Full Access)</SelectItem>
                      <SelectItem value="demo">Demo (Read-Only, PII Masked)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="grid gap-1.5 rounded-xl border border-border bg-muted/30 p-3">
                  <Label htmlFor="creator-admin-password" className="flex items-center gap-1.5 text-xs">
                    <KeyRound className="size-3.5 text-primary" />
                    Your Current Admin Password
                  </Label>
                  <Input
                    id="creator-admin-password"
                    type="password"
                    required
                    placeholder="Re-enter your password to authorize"
                    value={adminPassword}
                    onChange={(e) => setAdminPassword(e.target.value)}
                  />
                </div>
                {modalError && (
                  <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {modalError}
                  </p>
                )}
                <Button type="submit" disabled={creating} className="w-full">
                  {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
                  Create User
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        </div>
      </Card>

      {feedback && (
        <div
          className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
              : "border-destructive/40 bg-destructive/10 text-destructive"
          }`}
        >
          <CheckCircle2 className="size-4 shrink-0" />
          <span>{feedback.text}</span>
        </div>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between px-1 text-xs text-muted-foreground">
        <span>
          Showing <span className="font-mono font-semibold text-foreground">{filteredUsers.length}</span> of{" "}
          <span className="font-mono font-semibold text-foreground">{users.length}</span> platform users
        </span>
        <span>Click any user card to manage role or access</span>
      </div>

      {/* User Cards Grid */}
      {loading && users.length === 0 ? (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {Array.from({ length: 6 }).map((_, i) => (
            <Card key={i} className="justify-between gap-3 p-4">
              <div className="space-y-3">
                <div className="flex items-center gap-2.5">
                  <Skeleton className="size-8 rounded-lg" />
                  <Skeleton className="h-3.5 w-36" />
                </div>
                <div className="flex gap-1.5">
                  <Skeleton className="h-5 w-14 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                </div>
              </div>
              <div className="flex items-center justify-between border-t border-border/50 pt-2">
                <Skeleton className="h-3 w-20" />
                <Skeleton className="h-3 w-12" />
              </div>
            </Card>
          ))}
        </div>
      ) : filteredUsers.length === 0 ? (
        <Card className="border-dashed p-10 text-center text-sm text-muted-foreground">
          No matching platform users found.
        </Card>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
          {filteredUsers.map((u) => {
            const isSeed = u.email === "demo@leadforge.local" || u.email === "admin@leadforge.local";
            return (
              <button
                key={u.id}
                type="button"
                onClick={() => openUserModal(u)}
                className="group text-left rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card className="h-full justify-between gap-3 p-4 transition-all group-hover:border-primary/60 group-hover:bg-accent/25 group-hover:shadow-md">
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                          <User className="size-4" />
                        </div>
                        <span className="truncate font-mono text-xs font-semibold group-hover:text-primary transition-colors">
                          {u.email}
                        </span>
                      </div>
                      <ArrowUpRight className="size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-hover:text-primary" />
                    </div>

                    <div className="flex flex-wrap items-center gap-1.5">
                      <Badge variant={u.role === "admin" ? "emerald" : "outline"} className="text-[11px]">
                        {u.role === "admin" ? "Admin" : "Demo"}
                      </Badge>
                      {u.auth_ready ? (
                        <Badge variant="secondary" className="text-[10px]">
                          {u.last_sign_in_at ? `Active · ${u.last_sign_in_at.slice(0, 10)}` : "Auth Ready"}
                        </Badge>
                      ) : (
                        <Badge variant="outline" className="text-[10px]">
                          Profile Only
                        </Badge>
                      )}
                      {isSeed && (
                        <Badge variant="amber" className="text-[10px]">
                          System Seed
                        </Badge>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-between border-t border-border/50 pt-2 text-[11px] text-muted-foreground">
                    <span className="font-mono">Added {u.created_at.slice(0, 10)}</span>
                    <span className="group-hover:text-primary transition-colors">Manage</span>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
      )}

      {/* User Details / Role Modal */}
      <Dialog
        open={Boolean(selectedUser)}
        onOpenChange={(open) => {
          if (!open) {
            setSelectedUser(null);
            setConfirmRemove(false);
          }
        }}
      >
        <DialogContent className="max-w-md">
          {selectedUser && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center gap-2 text-base">
                  <ShieldCheck className="size-4 text-primary" />
                  Manage Team Member
                </DialogTitle>
                <DialogDescription className="font-mono text-xs break-all">{selectedUser.email}</DialogDescription>
              </DialogHeader>

              <div className="grid gap-4 py-1 text-xs">
                <div className="grid gap-2 rounded-xl border border-border bg-muted/30 p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground flex items-center gap-1.5">
                      <Mail className="size-3.5" />
                      Auth Status
                    </span>
                    <Badge variant={selectedUser.auth_ready ? "emerald" : "outline"} className="text-[10px]">
                      {selectedUser.auth_ready ? "Supabase Auth Ready" : "Profile Only"}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Last Sign-In</span>
                    <span className="font-mono">
                      {selectedUser.last_sign_in_at ? selectedUser.last_sign_in_at.slice(0, 16).replace("T", " ") : "Never"}
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">Created</span>
                    <span className="font-mono">{selectedUser.created_at.slice(0, 10)}</span>
                  </div>
                </div>

                <div className="grid gap-1.5">
                  <Label>Assigned Role</Label>
                  <Select
                    value={editRole}
                    disabled={isSelectedSeed}
                    onValueChange={(v) => setEditRole(v as "admin" | "demo")}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="admin">Admin (Full Access)</SelectItem>
                      <SelectItem value="demo">Demo (Read-Only, PII Masked)</SelectItem>
                    </SelectContent>
                  </Select>
                  {isSelectedSeed && (
                    <p className="text-[11px] text-muted-foreground">
                      System seed accounts cannot change role or be deleted.
                    </p>
                  )}
                </div>

                {(confirmRemove || (editRole === "admin" && editRole !== selectedUser.role)) && !isSelectedSeed && (
                  <div className="grid gap-1.5 rounded-xl border border-border bg-muted/30 p-3">
                    <Label htmlFor="manage-admin-password" className="flex items-center gap-1.5 text-xs">
                      <KeyRound className="size-3.5 text-primary" />
                      Your Current Admin Password
                    </Label>
                    <Input
                      id="manage-admin-password"
                      type="password"
                      placeholder="Confirm your Admin password"
                      value={manageAdminPassword}
                      onChange={(e) => setManageAdminPassword(e.target.value)}
                    />
                  </div>
                )}

                {manageError && (
                  <p className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {manageError}
                  </p>
                )}

                {!confirmRemove ? (
                  <DialogFooter className="gap-2 sm:justify-between pt-2">
                    <Button
                      type="button"
                      variant="ghost"
                      className="text-destructive hover:text-destructive hover:bg-destructive/10"
                      disabled={isSelectedSeed}
                      onClick={() => setConfirmRemove(true)}
                    >
                      <Trash2 className="size-3.5" />
                      Remove User
                    </Button>
                    <Button
                      type="button"
                      disabled={savingRole || isSelectedSeed || editRole === selectedUser.role}
                      onClick={handleSaveRole}
                    >
                      {savingRole ? <Loader2 className="size-3.5 animate-spin" /> : null}
                      Save Role
                    </Button>
                  </DialogFooter>
                ) : (
                  <div className="space-y-3 rounded-xl border border-destructive/40 bg-destructive/10 p-3">
                    <p className="text-xs text-destructive font-medium">
                      Confirm removing <strong>{selectedUser.email}</strong> from Auth &amp; Database?
                    </p>
                    <div className="flex justify-end gap-2">
                      <Button type="button" size="sm" variant="outline" onClick={() => setConfirmRemove(false)}>
                        Cancel
                      </Button>
                      <Button type="button" size="sm" variant="destructive" onClick={handleDeleteUser}>
                        Confirm Remove
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
