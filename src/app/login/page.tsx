"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { ArrowLeft, Eye, Flame, Lock, Mail } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [sent, setSent] = useState(false);

  async function enterRole(role: "admin" | "demo") {
    await fetch("/api/auth/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    router.push("/");
    router.refresh();
  }

  function handleMagicLink(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSent(true);
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <Flame className="size-4" />
            </div>
            <span className="text-lg font-bold tracking-tight" style={{ fontFamily: "var(--font-display)" }}>
              Lead Forge
            </span>
          </div>
          <Badge variant="outline">
            <Lock className="size-3" />
            Admin Auth
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-xl">Sign in to Lead Forge</CardTitle>
            <CardDescription>
              Protected workspace for the Scraper Console, Leads CRM, and Settings. Public{" "}
              <code>/preview/[slug]</code> links remain open without login.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="grid gap-4">
            {!sent ? (
              <form onSubmit={handleMagicLink} className="grid gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="admin-email">Admin Email (in ADMIN_EMAILS allowlist)</Label>
                  <Input
                    id="admin-email"
                    type="email"
                    required
                    placeholder="you@yourdomain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <Button type="submit" className="w-full">
                  <Mail className="size-4" />
                  Send Magic Link (Supabase Auth)
                </Button>
              </form>
            ) : (
              <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400">
                Magic link preview triggered for <strong>{email}</strong>. Connect{" "}
                <code>NEXT_PUBLIC_SUPABASE_URL</code> + <code>ADMIN_EMAILS</code> in Settings to enable live OAuth &amp;
                cookie enforcement in <code>middleware.ts</code>.
              </div>
            )}

            <Separator />

            <Button type="button" variant="outline" className="w-full" onClick={() => enterRole("demo")}>
              <Eye className="size-4 text-primary" />
              Try Demo Account (Read-Only, PII Masked)
            </Button>

            <Button variant="ghost" size="sm" className="w-full" onClick={() => enterRole("admin")}>
              <ArrowLeft className="size-3.5" />
              Back to Local Admin Workspace
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
