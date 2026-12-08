"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

interface BookingFormProps {
  leadSlug: string;
  brandName: string;
  offerings: string[];
}

export function BookingForm({ leadSlug, brandName, offerings }: BookingFormProps) {
  const options = offerings.length ? offerings : ["Live Concert", "Corporate Event", "Wedding"];
  const [name, setName] = useState("");
  const [contact, setContact] = useState("");
  const [eventType, setEventType] = useState(options[0]);
  const [details, setDetails] = useState("");
  const [status, setStatus] = useState<"idle" | "submitting" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setStatus("submitting");
    setMessage("");

    try {
      const submission_id = crypto.randomUUID();
      const res = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          submission_id,
          lead_slug: leadSlug,
          inquirer_name: name,
          inquirer_contact: contact,
          event_details: `${eventType}${details ? ` — ${details}` : ""}`,
        }),
      });

      const data = (await res.json()) as { ok?: boolean; mode?: string; error?: string };
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Could not submit booking request.");
      }

      setStatus("success");
      setMessage(
        data.mode === "n8n"
          ? `Inquiry sent! ${brandName}'s booking automation received your request.`
          : `Demo inquiry recorded for ${brandName} (connect N8N_BOOKING_WEBHOOK_URL for live alerts).`
      );
      setName("");
      setContact("");
      setDetails("");
    } catch (err) {
      setStatus("error");
      setMessage(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <Card>
      <form onSubmit={handleSubmit} className="grid gap-4">
        <div className="grid gap-2">
          <Label htmlFor="inquirer-name">Your Name / Organization</Label>
          <Input
            id="inquirer-name"
            required
            placeholder="e.g. Aarav / TechCorp Hyderabad"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <Label htmlFor="inquirer-contact">Email or WhatsApp Number</Label>
          <Input
            id="inquirer-contact"
            required
            placeholder="e.g. +91 98XXX XXXXX or you@company.com"
            value={contact}
            onChange={(e) => setContact(e.target.value)}
          />
        </div>

        <div className="grid gap-2">
          <Label>Event Type</Label>
          <Select value={eventType} onValueChange={setEventType}>
            <SelectTrigger>
              <SelectValue placeholder="Select event type" />
            </SelectTrigger>
            <SelectContent>
              {options.map((item) => (
                <SelectItem key={item} value={item}>
                  {item}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="grid gap-2">
          <Label htmlFor="event-details">Date, Venue &amp; Notes</Label>
          <Textarea
            id="event-details"
            rows={3}
            placeholder="Share tentative date, city/venue, and crowd size..."
            value={details}
            onChange={(e) => setDetails(e.target.value)}
          />
        </div>

        <Button type="submit" size="lg" disabled={status === "submitting"} className="w-full">
          {status === "submitting" ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Sending Inquiry...
            </>
          ) : (
            <>
              <Send className="size-4" />
              Request Booking with {brandName}
            </>
          )}
        </Button>

        {message && (
          <div
            className={`flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium ${
              status === "error"
                ? "border-destructive/40 bg-destructive/10 text-red-400"
                : "border-primary/40 bg-primary/10 text-primary"
            }`}
          >
            {status === "success" && <CheckCircle2 className="size-4 shrink-0" />}
            <span>{message}</span>
          </div>
        )}
      </form>
    </Card>
  );
}
