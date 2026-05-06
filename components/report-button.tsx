"use client";

import { useState } from "react";
import { Flag } from "lucide-react";
import { Button } from "./ui/button";
import { Textarea } from "./ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import { reportServer } from "@/app/servers/[id]/actions";

const REPORT_REASONS = [
  "Broken or expired invite link",
  "Server is inactive or abandoned",
  "Incorrect server information",
  "Inappropriate content",
  "Spam or self-promotion",
  "Other",
];

interface ReportButtonProps {
  serverId: string;
  userId: string | null;
}

export function ReportButton({ serverId, userId }: ReportButtonProps) {
  const [open, setOpen] = useState(false);
  const [preset, setPreset] = useState("");
  const [details, setDetails] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  if (!userId) return null;

  if (done) {
    return (
      <p className="text-xs text-muted-foreground">
        Report submitted — thank you.
      </p>
    );
  }

  const reason = preset === "Other" && details.trim()
    ? `Other: ${details.trim()}`
    : preset;

  async function handleSubmit() {
    if (!preset) return;
    setLoading(true);
    setError("");
    try {
      await reportServer(serverId, reason);
      setDone(true);
    } catch (e: unknown) {
      if (e instanceof Error && e.message === "already_reported") {
        setError("You've already reported this server.");
      } else {
        setError("Something went wrong. Try again.");
      }
      setLoading(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
      >
        <Flag className="h-3 w-3" /> Report this server
      </button>
    );
  }

  return (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground flex items-center gap-1">
        <Flag className="h-3 w-3" /> Report this server
      </p>
      <Select value={preset} onValueChange={(v) => setPreset(v ?? "")}>
        <SelectTrigger className="w-full text-sm">
          <SelectValue placeholder="Select a reason…" />
        </SelectTrigger>
        <SelectContent>
          {REPORT_REASONS.map((r) => (
            <SelectItem key={r} value={r}>
              {r}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      {preset === "Other" && (
        <Textarea
          placeholder="Please describe the issue…"
          value={details}
          onChange={(e) => setDetails(e.target.value)}
          rows={2}
          className="text-sm w-full"
        />
      )}
      {error && <p className="text-xs text-destructive">{error}</p>}
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          disabled={loading || !preset || (preset === "Other" && !details.trim())}
          onClick={handleSubmit}
        >
          {loading ? "Submitting…" : "Submit Report"}
        </Button>
        <button
          onClick={() => { setOpen(false); setPreset(""); setDetails(""); setError(""); }}
          className="text-xs text-muted-foreground hover:text-foreground transition-colors"
        >
          Cancel
        </button>
      </div>
    </div>
  );
}
