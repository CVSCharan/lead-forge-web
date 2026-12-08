"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

interface ClaimSiteButtonProps {
  leadSlug: string;
  brandName: string;
  bookingEmail: string | null;
}

export function ClaimSiteButton({ leadSlug, brandName, bookingEmail }: ClaimSiteButtonProps) {
  const [open, setOpen] = useState(false);
  const [sent, setSent] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleClaim() {
    setLoading(true);
    try {
      await fetch("/api/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ lead_slug: leadSlug }),
      });
      setSent(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <ShieldCheck className="size-3.5" />
          Claim this site
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Claim {brandName}&apos;s Site</DialogTitle>
          <DialogDescription>
            {!sent
              ? `We'll send a single-use 24-hour verification link to ${bookingEmail ?? "the contact address on file"} so you can customize this page and connect your domain.`
              : `Verification request logged for /preview/${leadSlug}. Check your inbox or reply directly to our message to go live on your custom domain.`}
          </DialogDescription>
        </DialogHeader>
        {sent && (
          <div className="flex items-center gap-2 rounded-lg border border-emerald-500/30 bg-emerald-500/10 p-3 text-xs text-emerald-400">
            <CheckCircle2 className="size-4 shrink-0" />
            <span>Single-use 24h claim token request recorded.</span>
          </div>
        )}
        <DialogFooter>
          {!sent ? (
            <>
              <Button variant="outline" size="sm" onClick={() => setOpen(false)}>
                Cancel
              </Button>
              <Button size="sm" disabled={loading} onClick={handleClaim}>
                {loading && <Loader2 className="size-3.5 animate-spin" />}
                {loading ? "Generating token..." : "Send Verification Link"}
              </Button>
            </>
          ) : (
            <Button size="sm" onClick={() => setOpen(false)}>
              Done
            </Button>
          )}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
