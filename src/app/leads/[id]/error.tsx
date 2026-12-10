"use client";

import Link from "next/link";
import { useEffect } from "react";
import { AlertTriangle, ArrowLeft, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

export default function LeadDetailError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    void fetch("/api/audit-logs", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        event: "ui.lead_detail_error",
        summary: error.message || "Unexpected error rendering lead detail view",
      }),
    }).catch(() => {});
  }, [error]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 text-foreground">
      <Card className="w-full max-w-md">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <AlertTriangle className="size-5 text-destructive" />
            Unable to Load Lead Details
          </CardTitle>
          <CardDescription>
            Something went wrong while rendering this lead profile. The incident has been recorded in the workspace
            audit log.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {error.message && (
            <div className="rounded-lg border border-border bg-muted/50 px-3 py-2 font-mono text-xs text-muted-foreground">
              {error.message}
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={reset}>
              <RotateCcw className="size-4" />
              Try Again
            </Button>
            <Button asChild variant="outline">
              <Link href="/?tab=leads">
                <ArrowLeft className="size-4" />
                Browse Leads
              </Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </main>
  );
}
