"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown, ChevronUp } from "lucide-react";
import {
  CheckCircle, XCircle, Send, Flag, UserPlus, UserMinus,
  Trash2, ArrowRightLeft, Pencil, Archive, ArchiveRestore, X, Unlink,
} from "lucide-react";

type EventType =
  | "submitted"
  | "approved"
  | "rejected"
  | "reported"
  | "joined"
  | "left"
  | "deleted"
  | "transferred"
  | "edited"
  | "archived"
  | "unarchived"
  | "dismissed"
  | "cpp_unlinked";

interface ActivityEvent {
  id: string;
  type: EventType;
  timestamp: string;
  actor: string | null;
  serverName: string;
  serverId: string | null;
  metadata?: Record<string, unknown>;
}

const EVENT_CONFIG: Record<EventType, { icon: React.ElementType; label: string; color: string }> = {
  submitted:    { icon: Send,           label: "submitted",              color: "text-blue-500" },
  approved:     { icon: CheckCircle,    label: "approved",               color: "text-green-500" },
  rejected:     { icon: XCircle,        label: "rejected",               color: "text-red-500" },
  reported:     { icon: Flag,           label: "reported",               color: "text-yellow-500" },
  joined:       { icon: UserPlus,       label: "joined",                 color: "text-purple-500" },
  left:         { icon: UserMinus,      label: "left",                   color: "text-orange-500" },
  deleted:      { icon: Trash2,         label: "deleted",                color: "text-red-500" },
  transferred:  { icon: ArrowRightLeft, label: "transferred",            color: "text-purple-500" },
  edited:       { icon: Pencil,         label: "edited",                 color: "text-blue-500" },
  archived:     { icon: Archive,        label: "archived",               color: "text-muted-foreground" },
  unarchived:   { icon: ArchiveRestore, label: "unarchived",             color: "text-muted-foreground" },
  dismissed:    { icon: X,             label: "dismissed report on",    color: "text-yellow-500" },
  cpp_unlinked: { icon: Unlink,         label: "unlinked CPP email for", color: "text-orange-500" },
};

function timeAgo(iso: string) {
  const diff = Date.now() - new Date(iso).getTime();
  const mins  = Math.floor(diff / 60_000);
  const hours = Math.floor(diff / 3_600_000);
  const days  = Math.floor(diff / 86_400_000);
  if (mins < 1)   return "just now";
  if (mins < 60)  return `${mins}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7)   return `${days}d ago`;
  return new Date(iso).toLocaleDateString();
}

function truncate(s: string | null, max = 60): string {
  if (!s) return "—";
  return s.length > max ? s.slice(0, max) + "…" : s;
}

function ActivityLogRow({ event }: { event: ActivityEvent }) {
  const [open, setOpen] = useState(false);
  const { icon: Icon, label, color } = EVENT_CONFIG[event.type];

  const changes = event.metadata?.changes as Record<string, { from: string | null; to: string | null }> | undefined;
  const hasChanges = event.type === "edited";
  const changeEntries = changes ? Object.entries(changes) : [];

  return (
    <div className="rounded-lg px-3 py-2.5 hover:bg-muted/50 transition-colors">
      <div className="flex items-start gap-3">
        <Icon className={`h-4 w-4 mt-0.5 shrink-0 ${color}`} />
        <div className="flex-1 min-w-0 text-sm">
          <span className="font-medium">{event.actor ?? "Someone"}</span>
          {" "}{label}{" "}
          {event.type === "cpp_unlinked" ? (
            <span className="font-medium">
              {(event.metadata?.target_display_name as string | null) ?? "a user"}
            </span>
          ) : event.serverId ? (
            <Link href={`/servers/${event.serverId}`} className="font-medium hover:underline">
              {event.serverName}
            </Link>
          ) : (
            <span className="font-medium">{event.serverName}</span>
          )}
          {event.type === "transferred" && typeof event.metadata?.to_user === "string" && (
            <> to <span className="font-medium">{event.metadata.to_user}</span></>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          <span
            className="text-xs text-muted-foreground mt-0.5"
            title={new Date(event.timestamp).toLocaleString()}
          >
            {timeAgo(event.timestamp)}
          </span>
          {hasChanges && (
            <button
              onClick={() => setOpen((v) => !v)}
              className="text-muted-foreground hover:text-foreground transition-colors ml-1"
              aria-label={open ? "Collapse changes" : "Expand changes"}
            >
              {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
            </button>
          )}
        </div>
      </div>

      {hasChanges && open && (
        <div className="mt-2 ml-7 rounded border overflow-hidden text-xs">
          {changeEntries.length === 0 ? (
            <p className="px-3 py-2 text-muted-foreground">No recorded changes</p>
          ) : (
            <table className="w-full">
              <thead>
                <tr className="border-b bg-muted/50">
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground w-24">Field</th>
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">Before</th>
                  <th className="text-left px-3 py-1.5 font-medium text-muted-foreground">After</th>
                </tr>
              </thead>
              <tbody>
                {changeEntries.map(([field, { from, to }]) => (
                  <tr key={field} className="border-b last:border-0">
                    <td className="px-3 py-1.5 text-muted-foreground capitalize">{field}</td>
                    <td className="px-3 py-1.5 text-muted-foreground">{truncate(from)}</td>
                    <td className="px-3 py-1.5">{truncate(to)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export function ActivityLog({ events }: { events: ActivityEvent[] }) {
  if (events.length === 0) {
    return (
      <p className="text-center py-20 text-muted-foreground text-sm">
        No activity yet.
      </p>
    );
  }

  return (
    <div className="space-y-1">
      {events.map((event) => (
        <ActivityLogRow key={event.id} event={event} />
      ))}
    </div>
  );
}

export type { ActivityEvent };
