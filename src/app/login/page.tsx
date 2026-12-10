"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Eye, Home, Loader2, Lock, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, turnstileToken }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Sign in failed.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Network error while signing in.");
    } finally {
      setLoading(false);
    }
  }

  async function enterRole(role: "admin" | "demo") {
    setError("");
    const res = await fetch("/api/auth/role", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ role }),
    });
    const data = (await res.json()) as { ok?: boolean; error?: string };
    if (!res.ok || !data.ok) {
      setError(data.error || "Role switch blocked.");
      return;
    }
    router.push("/");
    router.refresh();
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <BrandLogo size="md" />
          <Badge variant="outline">
            <Lock className="size-3" />
            Admin &amp; Demo Auth
          </Badge>
        </div>

        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">Sign in to Lead Forge</CardTitle>
            <CardDescription>
              Admin credentials unlock live scraping, full PII, CRM edits, and CSV/JSON exports.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="grid gap-4">
            <form onSubmit={handleAdminLogin} className="grid gap-4">
              <div className="grid gap-1.5">
                <Label htmlFor="admin-email">Admin Email</Label>
                <Input
                  id="admin-email"
                  type="email"
                  required
                  placeholder="admin@yourdomain.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                />
              </div>
              <div className="grid gap-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="admin-password">Password</Label>
                  <Link href="/forgot-password" className="text-xs font-medium text-primary hover:underline">
                    Forgot password?
                  </Link>
                </div>
                <Input
                  id="admin-password"
                  type="password"
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
              </div>

              <TurnstileWidget onToken={setTurnstileToken} />

              {error && (
                <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                  {error}
                </div>
              )}

              <Button type="submit" disabled={loading} className="w-full">
                {loading ? <Loader2 className="size-4 animate-spin" /> : <LogIn className="size-4" />}
                Sign In as Admin
              </Button>
            </form>

            <Separator />

            <Button
              type="button"
              variant="outline"
              className="h-auto min-h-9 w-full whitespace-normal py-2 text-center"
              onClick={() => enterRole("demo")}
            >
              <Eye className="size-4 shrink-0 text-primary" />
              <span>Try Demo Account (Read-Only, PII Masked)</span>
            </Button>

            <Button variant="ghost" size="sm" className="w-full" onClick={() => enterRole("admin")}>
              <Home className="size-3.5" />
              Go to Home Workspace
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
