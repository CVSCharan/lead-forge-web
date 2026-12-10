"use client";

import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Loader2, LogIn, Mail } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { TurnstileWidget } from "@/components/TurnstileWidget";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [turnstileToken, setTurnstileToken] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth/recover", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, turnstileToken }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setError(data.error || "Could not send recovery email.");
        return;
      }
      setSent(true);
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
            <CardTitle className="text-lg sm:text-xl">Reset Admin Password</CardTitle>
            <CardDescription>
              Enter your registered Admin email to receive a password recovery link. Demo accounts cannot reset
              passwords.
            </CardDescription>
          </CardHeader>
          <Separator />
          <CardContent className="grid gap-4">
            {!sent ? (
              <form onSubmit={handleSubmit} className="grid gap-4">
                <div className="grid gap-1.5">
                  <Label htmlFor="recover-email">Admin Email</Label>
                  <Input
                    id="recover-email"
                    type="email"
                    required
                    placeholder="admin@yourdomain.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                  />
                </div>
                <TurnstileWidget onToken={setTurnstileToken} />
                {error && (
                  <div className="rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive">
                    {error}
                  </div>
                )}
                <Button type="submit" disabled={loading} className="w-full">
                  {loading ? <Loader2 className="size-4 animate-spin" /> : <Mail className="size-4" />}
                  Send Recovery Link
                </Button>
              </form>
            ) : (
              <div className="flex items-start gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-4 text-sm text-emerald-600 dark:text-emerald-400">
                <CheckCircle2 className="size-4 shrink-0 mt-0.5" />
                <span>
                  Recovery email sent to <strong>{email}</strong>. Open the link to choose a new password.
                </span>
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
