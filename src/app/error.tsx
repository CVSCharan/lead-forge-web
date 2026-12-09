"use client";

import Link from "next/link";
import { AlertTriangle, Home, RotateCcw } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="min-h-screen flex items-center justify-center bg-background px-6 py-12 text-foreground">
      <div className="w-full max-w-md space-y-6">
        <div className="flex justify-center">
          <BrandLogo size="lg" showSubtitle />
        </div>

        <Card className="border-destructive/40 shadow-lg text-center">
          <CardHeader className="items-center space-y-3">
            <Badge variant="outline" className="font-mono text-destructive border-destructive/40">
              500 · Unexpected Error
            </Badge>
            <div className="flex size-12 items-center justify-center rounded-2xl border border-destructive/30 bg-destructive/10">
              <AlertTriangle className="size-6 text-destructive" />
            </div>
            <CardTitle className="text-xl" style={{ fontFamily: "var(--font-display)" }}>
              Something went wrong
            </CardTitle>
            <CardDescription>
              {error.message || "An unexpected error occurred while loading this page."}
            </CardDescription>
          </CardHeader>
          <CardContent className="grid gap-2 sm:grid-cols-2">
            <Button type="button" onClick={reset}>
              <RotateCcw className="size-4" />
              Try Again
            </Button>
            <Button variant="outline" asChild>
              <Link href="/">
                <Home className="size-4" />
                Home Workspace
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
