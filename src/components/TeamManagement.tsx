"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Loader2, Lock, Plus, RefreshCw, ShieldCheck, Trash2, UserPlus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";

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
  const [creating, setCreating] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<"admin" | "demo">("admin");
  const [confirmDelete, setConfirmDelete] = useState<ManagedUser | null>(null);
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

  async function handleCreateUser(e: React.FormEvent) {
    e.preventDefault();
    setCreating(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, role }),
      });
      const data = (await res.json()) as { ok?: boolean; user?: ManagedUser; error?: string };
      if (res.ok && data.ok && data.user) {
        setUsers((prev) => [data.user!, ...prev.filter((u) => u.email !== data.user!.email)]);
        setEmail("");
        setPassword("");
        setFeedback({ type: "ok", text: `Created ${data.user.email} (${data.user.role}). They can sign in immediately.` });
      } else {
        setFeedback({ type: "err", text: data.error || "Could not create user." });
      }
    } finally {
      setCreating(false);
    }
  }

  async function handleRoleChange(id: string, nextRole: "admin" | "demo") {
    setFeedback(null);
    const res = await fetch("/api/users", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, role: nextRole }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok && data.ok) {
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: nextRole } : u)));
      setFeedback({ type: "ok", text: "Updated user role." });
    } else {
      setFeedback({ type: "err", text: data.error || "Failed to update role." });
    }
  }

  async function handleDelete(id: string, userEmail: string) {
    setFeedback(null);
    const res = await fetch(`/api/users?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (res.ok && data.ok) {
      setUsers((prev) => prev.filter((u) => u.id !== id));
      setFeedback({ type: "ok", text: `Removed ${userEmail}.` });
    } else {
      setFeedback({ type: "err", text: data.error || "Could not remove user." });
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

  return (
    <div className="grid gap-6 lg:grid-cols-12 items-start">
      <Card className="lg:col-span-4">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <UserPlus className="size-4 text-primary" />
            Add Team Member
          </CardTitle>
          <CardDescription>
            Creates a Supabase Auth user + synced <code>user_profiles</code> record.
          </CardDescription>
        </CardHeader>
        <Separator />
        <CardContent>
          <form onSubmit={handleCreateUser} className="grid gap-4">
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
              <Input
                id="new-user-password"
                type="password"
                required
                minLength={8}
                placeholder="Minimum 8 characters"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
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

            <Button type="submit" disabled={creating} className="w-full">
              {creating ? <Loader2 className="size-4 animate-spin" /> : <Plus className="size-4" />}
              Create User
            </Button>
          </form>
        </CardContent>
      </Card>

      <Card className="lg:col-span-8">
        <CardHeader className="flex-row items-center justify-between gap-4">
          <div>
            <CardTitle className="flex items-center gap-2 text-base">
              <ShieldCheck className="size-4 text-primary" />
              Platform Users ({users.length})
            </CardTitle>
            <CardDescription>Manage roles and access for Lead Forge admins and demo viewers.</CardDescription>
          </div>
          <Button type="button" variant="outline" size="sm" onClick={fetchUsers} disabled={loading}>
            <RefreshCw className={`size-3.5 ${loading ? "animate-spin" : ""}`} />
            Refresh
          </Button>
        </CardHeader>
        <Separator />
        <CardContent className="grid gap-4">
          {feedback && (
            <div
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs ${
                feedback.type === "ok"
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                  : "border-destructive/40 bg-destructive/10 text-destructive"
              }`}
            >
              <CheckCircle2 className="size-4 shrink-0" />
              <span>{feedback.text}</span>
            </div>
          )}

          {users.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              {loading ? "Loading users..." : "No user profiles found."}
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Email</TableHead>
                  <TableHead>Role</TableHead>
                  <TableHead>Auth Status</TableHead>
                  <TableHead className="text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {users.map((u) => {
                  const isSeed = u.email === "demo@leadforge.local" || u.email === "admin@leadforge.local";
                  return (
                    <TableRow key={u.id}>
                      <TableCell className="font-mono text-xs">{u.email}</TableCell>
                      <TableCell>
                        <Select
                          value={u.role}
                          disabled={isSeed}
                          onValueChange={(v) => handleRoleChange(u.id, v as "admin" | "demo")}
                        >
                          <SelectTrigger className="h-8 w-28 text-xs">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="admin">Admin</SelectItem>
                            <SelectItem value="demo">Demo</SelectItem>
                          </SelectContent>
                        </Select>
                      </TableCell>
                      <TableCell>
                        {u.auth_ready ? (
                          <Badge variant="emerald" className="text-[10px]">
                            {u.last_sign_in_at ? `Active · ${u.last_sign_in_at.slice(0, 10)}` : "Auth Ready"}
                          </Badge>
                        ) : (
                          <Badge variant="outline" className="text-[10px]">
                            Profile Only
                          </Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted-foreground hover:text-destructive"
                          disabled={isSeed}
                          onClick={() => setConfirmDelete(u)}
                          title={isSeed ? "System seed account" : `Remove ${u.email}`}
                        >
                          <Trash2 className="size-3.5" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <Dialog open={Boolean(confirmDelete)} onOpenChange={(open) => !open && setConfirmDelete(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Remove Team Member</DialogTitle>
            <DialogDescription>
              Are you sure you want to remove <strong>{confirmDelete?.email}</strong>? This revokes their access in
              Supabase Auth and <code>user_profiles</code>.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="gap-2 sm:gap-0">
            <Button type="button" variant="outline" onClick={() => setConfirmDelete(null)}>
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={async () => {
                if (!confirmDelete) return;
                const target = confirmDelete;
                setConfirmDelete(null);
                await handleDelete(target.id, target.email);
              }}
            >
              Remove User
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
