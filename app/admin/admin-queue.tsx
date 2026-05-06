"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Users, Check, X, Trash2, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { approveServer, rejectServer, deleteServer } from "./actions";
import type { Server } from "@/lib/types";

type ServerWithSubmitter = Server & {
  submitter?: { id: string; display_name: string | null; email: string } | null;
};

function ServerRow({ server }: { server: ServerWithSubmitter }) {
  const [rejecting, setRejecting] = useState(false);
  const [reason, setReason] = useState("");
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState("");
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (done) return null;

  async function handleApprove() {
    setLoading(true);
    try {
      await approveServer(server.id);
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
    }
  }

  async function handleDelete() {
    setLoading(true);
    try {
      await deleteServer(server.id);
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
    }
  }

  async function handleReject() {
    if (!reason.trim()) return;
    setLoading(true);
    try {
      await rejectServer(server.id, reason.trim());
      setDone(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "An error occurred");
      setLoading(false);
    }
  }

  return (
    <div className="rounded-lg border p-4 space-y-3">
      <div className="flex items-start gap-3">
        {server.icon_url ? (
          <Image
            src={server.icon_url}
            alt={server.name}
            width={48}
            height={48}
            className="rounded-full shrink-0"
          />
        ) : (
          <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold shrink-0">
            {server.name?.[0] || "?"}
          </div>
        )}
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/servers/${server.id}`} className="font-semibold hover:underline">{server.name}</Link>
            <Badge variant="outline">{server.server_type}</Badge>
            {server.server_type === "community" && server.category && (
              <Badge variant="secondary" className="capitalize">
                {server.category}
              </Badge>
            )}
            {server.server_type === "class" && (
              <Badge variant="secondary">
                {server.department} {server.course_number}.{server.section?.padStart(2, "0")} —{" "}
                {server.semester}
              </Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground mt-1">
            {server.description || "No description."}
          </p>
          <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1">
            <Users className="h-3 w-3" />
            {server.member_count?.toLocaleString() ?? "—"} members ·{" "}
            <a
              href={server.invite_link}
              target="_blank"
              rel="noopener noreferrer"
              className="underline"
            >
              {server.invite_link}
            </a>
          </p>
          <p className="text-xs text-muted-foreground">
            Submitted {new Date(server.submitted_at).toLocaleDateString()}
            {server.submitter && (
              <>
                {" · "}
                <Link
                  href={`/profile/${server.submitter.id}`}
                  className="underline hover:text-foreground"
                  target="_blank"
                >
                  {server.submitter.display_name || server.submitter.email}
                </Link>
                {" · "}
                {server.submitter.email}
              </>
            )}
          </p>
        </div>
      </div>

      {error && <p className="text-sm text-destructive">{error}</p>}

      {!rejecting && !confirmDelete ? (
        <div className="flex gap-2 flex-wrap">
          <Button size="sm" onClick={handleApprove} disabled={loading} className="gap-1">
            <Check className="h-4 w-4" /> Approve
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => setRejecting(true)}
            disabled={loading}
            className="gap-1"
          >
            <X className="h-4 w-4" /> Reject
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => setConfirmDelete(true)}
            disabled={loading}
            className="gap-1 text-destructive"
          >
            <Trash2 className="h-4 w-4" /> Delete
          </Button>
        </div>
      ) : confirmDelete ? (
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Permanently delete?</span>
          <Button size="sm" variant="destructive" onClick={handleDelete} disabled={loading}>
            {loading ? "Deleting…" : "Confirm"}
          </Button>
          <Button size="sm" variant="outline" onClick={() => setConfirmDelete(false)} disabled={loading}>
            Cancel
          </Button>
        </div>
      ) : (
        <div className="space-y-2">
          <Textarea
            placeholder="Reason for rejection (required)"
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            rows={2}
          />
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="destructive"
              onClick={handleReject}
              disabled={loading || !reason.trim()}
            >
              Confirm Reject
            </Button>
            <Button
              size="sm"
              variant="outline"
              onClick={() => {
                setRejecting(false);
                setReason("");
              }}
              disabled={loading}
            >
              Cancel
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

export function AdminQueue({ servers }: { servers: ServerWithSubmitter[] }) {
  const [query, setQuery] = useState("");

  const filtered = query.trim()
    ? servers.filter((s) => {
        const q = query.toLowerCase();
        return (
          s.name?.toLowerCase().includes(q) ||
          s.department?.toLowerCase().includes(q) ||
          s.course_number?.toLowerCase().includes(q)
        );
      })
    : servers;

  return (
    <div className="space-y-4">
      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
        <Input
          placeholder="Search by name, department, or course…"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          className="pl-9"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          {servers.length === 0 ? "No pending submissions." : "No results match your search."}
        </div>
      ) : (
        filtered.map((server) => (
          <ServerRow key={server.id} server={server} />
        ))
      )}
    </div>
  );
}
