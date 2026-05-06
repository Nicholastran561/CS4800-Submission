"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck, Search, Unlink, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { unlinkCppVerification, adminDeleteUser } from "./actions";

interface AdminUser {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  cpp_email: string | null;
  cpp_email_verified: boolean;
  created_at: string;
}

function UserRow({ user }: { user: AdminUser }) {
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);
  const [unlinked, setUnlinked] = useState(false);
  const [error, setError] = useState("");
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleted, setDeleted] = useState(false);

  async function handleUnlink() {
    setLoading(true);
    setError("");
    try {
      await unlinkCppVerification(user.id);
      setUnlinked(true);
      setConfirming(false);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to unlink");
      setLoading(false);
      setConfirming(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    setError("");
    try {
      await adminDeleteUser(user.id);
      setDeleted(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to delete user");
      setDeleting(false);
      setConfirmingDelete(false);
    }
  }

  const isVerified = user.cpp_email_verified && !unlinked;

  if (deleted) return null;

  return (
    <div className="rounded-lg border p-4 flex items-center gap-3">
      {user.avatar_url ? (
        <Image
          src={user.avatar_url}
          alt={user.display_name || user.email}
          width={40}
          height={40}
          className="rounded-full shrink-0"
        />
      ) : (
        <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold shrink-0">
          {user.email?.[0]?.toUpperCase() || "?"}
        </div>
      )}

      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 flex-wrap">
          <Link
            href={`/profile/${user.id}`}
            className="font-medium text-sm hover:underline"
          >
            {user.display_name || user.email}
          </Link>
          {isVerified ? (
            <Badge
              variant="secondary"
              className="text-xs gap-1 bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200"
            >
              <ShieldCheck className="h-3 w-3" />
              CPP Verified
            </Badge>
          ) : (
            <Badge variant="outline" className="text-xs text-muted-foreground">
              Unverified
            </Badge>
          )}
        </div>
        <p className="text-xs text-muted-foreground mt-0.5">{user.email}</p>
        {isVerified && user.cpp_email && (
          <p className="text-xs text-muted-foreground">
            CPP: {user.cpp_email}
          </p>
        )}
        {unlinked && (
          <p className="text-xs text-muted-foreground italic">Verification removed — user must re-verify to join servers.</p>
        )}
        {error && <p className="text-xs text-destructive mt-1">{error}</p>}
      </div>

      <div className="flex items-center gap-1 shrink-0">
        {isVerified && (
          confirming ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Unlink?</span>
              <Button size="sm" variant="destructive" onClick={handleUnlink} disabled={loading}>
                {loading ? "Unlinking…" : "Confirm"}
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setConfirming(false)} disabled={loading}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="ghost"
              className="text-muted-foreground hover:text-destructive gap-1"
              onClick={() => setConfirming(true)}
            >
              <Unlink className="h-4 w-4" />
              Unlink
            </Button>
          )
        )}
        {confirmingDelete ? (
          <div className="flex items-center gap-2">
            <span className="text-xs text-muted-foreground">Delete user?</span>
            <Button size="sm" variant="destructive" onClick={handleDelete} disabled={deleting}>
              {deleting ? "Deleting…" : "Confirm"}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmingDelete(false)} disabled={deleting}>
              Cancel
            </Button>
          </div>
        ) : (
          <Button
            size="sm"
            variant="ghost"
            className="text-muted-foreground hover:text-destructive gap-1"
            onClick={() => setConfirmingDelete(true)}
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        )}
      </div>
    </div>
  );
}

export function UsersTable({ users }: { users: AdminUser[] }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<"all" | "verified" | "unverified">("all");

  const filtered = users.filter((u) => {
    if (filter === "verified" && !u.cpp_email_verified) return false;
    if (filter === "unverified" && u.cpp_email_verified) return false;
    if (!query.trim()) return true;
    const q = query.toLowerCase();
    return (
      u.email?.toLowerCase().includes(q) ||
      u.display_name?.toLowerCase().includes(q) ||
      u.cpp_email?.toLowerCase().includes(q)
    );
  });

  return (
    <div className="space-y-3">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
          <Input
            placeholder="Search by name, email, or CPP email…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex rounded-md border text-sm overflow-hidden shrink-0">
          {(["all", "verified", "unverified"] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 capitalize transition-colors ${
                filter === f
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {f}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          {users.length === 0 ? "No users yet." : "No results match your search."}
        </div>
      ) : (
        filtered.map((user) => <UserRow key={user.id} user={user} />)
      )}
    </div>
  );
}
