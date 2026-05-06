"use client";

import { useState, useMemo } from "react";
import Image from "next/image";
import Link from "next/link";
import { ExternalLink, ChevronDown, ChevronUp, X, Trash2, Archive, UserX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { dismissServerReports, deleteServer } from "./actions";
import { setServerArchived, setJoinsDisabled } from "@/app/profile/actions";
import type { Report } from "@/lib/types";

interface ServerGroup {
  serverId: string;
  reports: Report[];
}

function ServerReportCard({ group }: { group: ServerGroup }) {
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  const server = group.reports[0]?.server;
  const [isArchived, setIsArchived] = useState(server?.is_archived ?? false);
  const [joinsDisabled, setJoinsDisabledState] = useState(server?.joins_disabled ?? false);

  if (done) return null;

  const count = group.reports.length;

  async function handleDismissAll() {
    setLoading(true);
    try {
      await dismissServerReports(group.serverId);
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
    }
  }

  async function handleDelete() {
    if (!server) return;
    setLoading(true);
    try {
      await deleteServer(server.id);
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
      setConfirmDelete(false);
    }
  }

  async function handleArchive() {
    if (!server) return;
    setLoading(true);
    try {
      await setServerArchived(server.id, !isArchived);
      setIsArchived((v) => !v);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  async function handleToggleJoins() {
    if (!server) return;
    setLoading(true);
    try {
      await setJoinsDisabled(server.id, !joinsDisabled);
      setJoinsDisabledState((v) => !v);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      {/* Server header */}
      <div className="flex items-start gap-3">
        {server?.icon_url ? (
          <Image
            src={server.icon_url}
            alt={server.name}
            width={40}
            height={40}
            className="rounded-full shrink-0"
          />
        ) : (
          <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold shrink-0">
            {server?.name?.[0] || "?"}
          </div>
        )}

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {server ? (
              <Link
                href={`/servers/${server.id}`}
                className="font-semibold text-sm hover:underline"
              >
                {server.name}
              </Link>
            ) : (
              <span className="font-semibold text-sm text-muted-foreground">
                [deleted server]
              </span>
            )}
            {server?.server_type && (
              <Badge variant="outline" className="text-xs">
                {server.server_type}
              </Badge>
            )}
            {isArchived && (
              <Badge variant="outline" className="text-xs">Archived</Badge>
            )}
            {joinsDisabled && (
              <Badge variant="outline" className="text-xs text-orange-600 dark:text-orange-400">Joins disabled</Badge>
            )}
            <span className="text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 px-2 py-0.5 rounded-full font-medium">
              {count} {count === 1 ? "report" : "reports"}
            </span>
          </div>

          {server?.invite_link && (
            <a
              href={server.invite_link}
              target="_blank"
              rel="noopener noreferrer"
              className="text-xs text-muted-foreground hover:text-foreground flex items-center gap-1 mt-0.5 w-fit"
            >
              <ExternalLink className="h-3 w-3" />
              {server.invite_link}
            </a>
          )}
        </div>

        {/* Expand toggle */}
        <button
          onClick={() => setExpanded((v) => !v)}
          className="text-muted-foreground hover:text-foreground shrink-0"
          aria-label={expanded ? "Collapse reports" : "Expand reports"}
        >
          {expanded ? (
            <ChevronUp className="h-4 w-4" />
          ) : (
            <ChevronDown className="h-4 w-4" />
          )}
        </button>
      </div>

      {/* Expanded report list */}
      {expanded && (
        <div className="space-y-2 pl-[52px]">
          {group.reports.map((report) => (
            <div key={report.id} className="rounded bg-muted/50 px-3 py-2 text-sm">
              <p>{report.reason}</p>
              <p className="text-xs text-muted-foreground mt-1">
                {report.reporter ? (
                  <Link
                    href={`/profile/${report.reporter.id}`}
                    className="underline hover:text-foreground"
                  >
                    {report.reporter.display_name || report.reporter.email}
                  </Link>
                ) : (
                  "a user"
                )}{" "}
                · {new Date(report.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}

      {error && <p className="text-xs text-destructive">{error}</p>}

      {/* Actions */}
      {confirmDelete ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">
            Delete server permanently?
          </span>
          <Button
            size="sm"
            variant="destructive"
            onClick={handleDelete}
            disabled={loading}
          >
            {loading ? "Deleting…" : "Confirm"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setConfirmDelete(false)}
            disabled={loading}
          >
            Cancel
          </Button>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <Button
            size="sm"
            variant="outline"
            onClick={handleDismissAll}
            disabled={loading}
            className="gap-1"
          >
            <X className="h-4 w-4" /> Dismiss All
          </Button>
          {server && (
            <>
              <Button
                size="sm"
                variant="outline"
                onClick={handleArchive}
                disabled={loading}
                className="gap-1"
              >
                <Archive className="h-4 w-4" /> {isArchived ? "Unarchive" : "Archive"}
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={handleToggleJoins}
                disabled={loading}
                className="gap-1"
              >
                <UserX className="h-4 w-4" /> {joinsDisabled ? "Enable Joins" : "Disable Joins"}
              </Button>
              <Button
                size="sm"
                variant="destructive"
                onClick={() => setConfirmDelete(true)}
                disabled={loading}
                className="gap-1"
              >
                <Trash2 className="h-4 w-4" /> Delete Server
              </Button>
            </>
          )}
        </div>
      )}
    </div>
  );
}

export function ReportsTable({ reports }: { reports: Report[] }) {
  const groups = useMemo<ServerGroup[]>(() => {
    const map = new Map<string, Report[]>();
    for (const report of reports) {
      const existing = map.get(report.server_id) ?? [];
      existing.push(report);
      map.set(report.server_id, existing);
    }
    return Array.from(map.entries())
      .sort((a, b) => b[1].length - a[1].length)
      .map(([serverId, rpts]) => ({ serverId, reports: rpts }));
  }, [reports]);

  if (groups.length === 0) {
    return (
      <div className="text-center py-20 text-muted-foreground">No reports.</div>
    );
  }

  return (
    <div className="space-y-4">
      {groups.map((group) => (
        <ServerReportCard key={group.serverId} group={group} />
      ))}
    </div>
  );
}
