"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Users, Trash2, Search, ArrowRightLeft, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { deleteServer, transferServerOwnership, refreshMemberCount } from "./actions";
import type { Server } from "@/lib/types";

function ServerRow({ server }: { server: Server }) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");

  const [refreshLoading, setRefreshLoading] = useState(false);
  const [refreshedCount, setRefreshedCount] = useState<number | null>(null);
  const [refreshError, setRefreshError] = useState("");

  const [transferring, setTransferring] = useState(false);
  const [transferEmail, setTransferEmail] = useState("");
  const [transferError, setTransferError] = useState("");
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferDone, setTransferDone] = useState(false);

  if (done) return null;

  async function handleDelete() {
    setLoading(true);
    try {
      await deleteServer(server.id);
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
      setConfirming(false);
    }
  }

  async function handleRefreshCount() {
    setRefreshLoading(true);
    setRefreshError("");
    try {
      await refreshMemberCount(server.id);
      setRefreshedCount(Date.now()); // trigger re-render indicator
    } catch (e: unknown) {
      setRefreshError(e instanceof Error ? e.message : "Refresh failed");
    } finally {
      setRefreshLoading(false);
    }
  }

  async function handleTransfer() {
    if (!transferEmail.trim()) return;
    setTransferLoading(true);
    setTransferError("");
    try {
      await transferServerOwnership(server.id, transferEmail);
      setTransferDone(true);
      setTransferring(false);
    } catch (e: unknown) {
      setTransferError(e instanceof Error ? e.message : "Transfer failed");
      setTransferLoading(false);
    }
  }

  return (
    <div className="rounded-lg border p-4 flex items-start gap-3">
      {server.icon_url ? (
        <Image
          src={server.icon_url}
          alt={server.name}
          width={40}
          height={40}
          className="rounded-full shrink-0"
        />
      ) : (
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold shrink-0">
          {server.name?.[0] || "?"}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link href={`/servers/${server.id}`} className="font-medium text-sm hover:underline">{server.name}</Link>
          <Badge variant="outline" className="text-xs">{server.server_type}</Badge>
          {server.status === "approved" && (
            <Badge variant="secondary" className="text-xs bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200">
              Approved
            </Badge>
          )}
          {server.status === "rejected" && (
            <Badge variant="secondary" className="text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200">
              Rejected
            </Badge>
          )}
          {server.server_type === "community" && server.category && (
            <Badge variant="secondary" className="text-xs capitalize">{server.category}</Badge>
          )}
          {server.server_type === "class" && (
            <Badge variant="secondary" className="text-xs">
              {server.department} {server.course_number}.{server.section?.padStart(2, "0")} — {server.semester}
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
          <Users className="h-3 w-3" />
          {server.member_count?.toLocaleString() ?? "—"} members
          {refreshedCount && <span className="text-green-600">✓ updated</span>}
        </p>
        {error && <p className="text-xs text-destructive mt-1">{error}</p>}
        {refreshError && <p className="text-xs text-destructive mt-1">{refreshError}</p>}
        {transferDone && <p className="text-xs text-muted-foreground italic mt-1">Ownership transferred.</p>}
        {transferring && (
          <div className="flex items-center gap-2 mt-2 flex-wrap">
            <Input
              value={transferEmail}
              onChange={(e) => setTransferEmail(e.target.value)}
              placeholder="New owner's email…"
              className="h-7 text-xs w-48"
              onKeyDown={(e) => e.key === "Enter" && handleTransfer()}
              autoFocus
            />
            <Button size="sm" onClick={handleTransfer} disabled={transferLoading || !transferEmail.trim()}>
              {transferLoading ? "Transferring…" : "Confirm"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => { setTransferring(false); setTransferError(""); setTransferEmail(""); }} disabled={transferLoading}>
              Cancel
            </Button>
            {transferError && <p className="text-xs text-destructive w-full">{transferError}</p>}
          </div>
        )}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {!transferring && (
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground gap-1"
            onClick={handleRefreshCount}
            disabled={refreshLoading}
            title="Refresh member count from Discord"
          >
            <RefreshCw className={`h-4 w-4 ${refreshLoading ? "animate-spin" : ""}`} />
          </Button>
        )}
        {!transferring && (
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground gap-1"
            onClick={() => { setConfirming(false); setTransferring(true); }}
          >
            <ArrowRightLeft className="h-4 w-4" />
            Transfer
          </Button>
        )}
        {confirming ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Delete?</span>
            <Button size="sm" variant="destructive" onClick={handleDelete} disabled={loading}>
              {loading ? "Deleting…" : "Confirm"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={loading}>
              Cancel
            </Button>
          </div>
        ) : (
          !transferring && (
            <Button
              size="sm"
              variant="ghost"
              className="text-destructive gap-1"
              onClick={() => setConfirming(true)}
            >
              <Trash2 className="h-4 w-4" />
              Delete
            </Button>
          )
        )}
      </div>
    </div>
  );
}

export function AllServersTable({ servers }: { servers: Server[] }) {
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "approved" | "rejected">("all");

  const filtered = servers.filter((s) => {
    if (statusFilter !== "all" && s.status !== statusFilter) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      s.name?.toLowerCase().includes(q) ||
      s.department?.toLowerCase().includes(q) ||
      s.course_number?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name, department, or course…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex rounded-md border text-sm overflow-hidden shrink-0">
          {(["all", "approved", "rejected"] as const).map((s) => (
            <button
              key={s}
              onClick={() => setStatusFilter(s)}
              className={`px-3 py-1.5 capitalize transition-colors ${
                statusFilter === s
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          {servers.length === 0 ? "No approved or rejected servers." : "No results match your search."}
        </div>
      ) : (
        filtered.map((server) => (
          <ServerRow key={server.id} server={server} />
        ))
      )}
    </div>
  );
}
