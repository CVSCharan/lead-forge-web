"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CheckCircle2, KeyRound, Loader2, LogIn } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { validatePasswordStrength } from "@/lib/password";

export default function ResetPasswordPage() {
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const pwCheck = useMemo(() => validatePasswordStrength(password), [password]);

  useEffect(() => {
    const hash = window.location.hash.replace(/^#/, "");
    const params = new URLSearchParams(hash);
    const accessToken = params.get("access_token");
    if (accessToken) {
      queueMicrotask(() => setToken(accessToken));
    }
  }, []);

  async function handleReset(e: React.FormEvent) {
    e.preventDefault();
    if (!pwCheck.valid) {
      setError(pwCheck.error || "Password does not meet security requirements.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/reset", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ access_token: token, password }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not update password.");
        return;
      }
      setDone(true);
    } catch {
      setError("Network error.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-8 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <BrandLogo size="md" />

        <Card>
          <CardHeader>
            <CardTitle className="text-lg sm:text-xl">Set New Password</CardTitle>
            <CardDescription>Choose a strong password (minimum 8 characters) for your Admin account.</CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="grid gap-4">
            {!done ? (
              <form onSubmit={handleReset} className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="new-password">New Password</Label>
                  <Input
                    id="new-password"
                    type="password"
                    required
                    minLength={8}
                    placeholder="Strong password (8+ chars)"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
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
                  <Label htmlFor="confirm-new-password">Confirm New Password</Label>
                  <Input
                    id="confirm-new-password"
                    type="password"
                    required
                    placeholder="Re-enter new password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                  />
                </div>
                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {error}
                  </div>
                )}
                <Button type="submit" disabled={loading || !token} className="w-full">
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <KeyRound className="size-4" />}
                  {token ? "Update Password" : "Missing Recovery Token"}
                </Button>
              </form>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span>Password updated! You can now sign in as Admin.</span>
              </div>
            )}

            <Button variant="ghost" size="sm" asChild className="w-full">
              <Link href="/login">
                <LogIn className="size-3.5" />
                Go to Sign In
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
