"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { ServerCard } from "@/components/server-card";
import { Separator } from "@/components/ui/separator";
import { Loader2, Trash2, Pencil, Archive, ArchiveRestore } from "lucide-react";
import { deleteOwnServer, setServerArchived, getOwnedServers, deleteOwnAccount } from "./actions";
import type { User, Server } from "@/lib/types";

export default function ProfilePage() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [servers, setServers] = useState<Server[]>([]);
  const [joinedServers, setJoinedServers] = useState<Server[]>([]);
  const [loading, setLoading] = useState(true);

  const [displayName, setDisplayName] = useState("");
  const [bio, setBio] = useState("");
  const [githubUrl, setGithubUrl] = useState("");
  const [linkedinUrl, setLinkedinUrl] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [showInMemberLists, setShowInMemberLists] = useState(true);

  const [saveState, setSaveState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [saveError, setSaveError] = useState("");

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [archivingId, setArchivingId] = useState<string | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [deletingAccount, setDeletingAccount] = useState(false);

  async function handleArchiveToggle(serverId: string, currentArchived: boolean) {
    setArchivingId(serverId);
    try {
      await setServerArchived(serverId, !currentArchived);
      setServers((prev) =>
        prev.map((s) => (s.id === serverId ? { ...s, is_archived: !currentArchived } : s))
      );
    } finally {
      setArchivingId(null);
    }
  }

  async function handleDeleteAccount() {
    setDeletingAccount(true);
    try {
      await deleteOwnAccount();
      const supabase = createClient();
      await supabase.auth.signOut();
      router.push("/");
    } catch {
      setDeletingAccount(false);
      setConfirmDeleteAccount(false);
    }
  }

  async function handleDeleteOwn(serverId: string) {
    setDeletingId(serverId);
    try {
      await deleteOwnServer(serverId);
      setServers((prev) => prev.filter((s) => s.id !== serverId));
    } finally {
      setDeletingId(null);
      setConfirmDeleteId(null);
    }
  }

  useEffect(() => {
    async function load() {
      const supabase = createClient();
      const {
        data: { user: authUser },
      } = await supabase.auth.getUser();

      if (!authUser) {
        router.push("/");
        return;
      }

      const { data: profile } = await supabase
        .from("users")
        .select("*")
        .eq("id", authUser.id)
        .single();

      if (profile) {
        setUser(profile);
        setDisplayName(profile.display_name || "");
        setBio(profile.bio || "");
        setGithubUrl(profile.github_url || "");
        setLinkedinUrl(profile.linkedin_url || "");
        setWebsiteUrl(profile.website_url || "");
        setShowInMemberLists(profile.show_in_member_lists ?? true);
      }

      const [myServers, { data: memberships }] = await Promise.all([
        getOwnedServers(),
        supabase
          .from("server_members")
          .select("server_id")
          .eq("user_id", authUser.id),
      ]);

      setServers(myServers as Server[]);

      if (memberships && memberships.length > 0) {
        const ids = memberships.map((m) => m.server_id);
        const { data: joined } = await supabase
          .from("servers")
          .select("*")
          .in("id", ids)
          .eq("status", "approved");
        setJoinedServers(joined || []);
      }

      setLoading(false);
    }
    load();
  }, [router]);

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setSaveState("loading");
    setSaveError("");

    const supabase = createClient();
    const { error } = await supabase
      .from("users")
      .update({
        display_name: displayName || null,
        bio: bio || null,
        github_url: githubUrl || null,
        linkedin_url: linkedinUrl || null,
        website_url: websiteUrl || null,
        show_in_member_lists: showInMemberLists,
      })
      .eq("id", user.id);

    if (error) {
      setSaveError(error.message);
      setSaveState("error");
      return;
    }

    setSaveState("success");
    setTimeout(() => setSaveState("idle"), 2000);
  }

  if (loading) {
    return (
      <main className="flex-1 flex items-center justify-center">
        <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
      </main>
    );
  }

  if (!user) return null;

  const approved = servers.filter((s) => s.status === "approved");
  const pending = servers.filter((s) => s.status === "pending");
  const rejected = servers.filter((s) => s.status === "rejected");

  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          {user.avatar_url ? (
            <Image
              src={user.avatar_url}
              alt={user.display_name || user.email}
              width={64}
              height={64}
              className="rounded-full"
            />
          ) : (
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-2xl font-bold">
              {user.email?.[0]?.toUpperCase() || "?"}
            </div>
          )}
          <div>
            <h1 className="text-2xl font-bold">
              {user.display_name || user.email}
            </h1>
            <p className="text-muted-foreground text-sm">{user.email}</p>
          </div>
        </div>
        <Link
          href={`/profile/${user.id}`}
          className="text-sm text-muted-foreground underline shrink-0"
        >
          View public profile
        </Link>
      </div>

      {/* Edit form */}
      <form onSubmit={handleSave} className="space-y-4">
        <h2 className="text-lg font-semibold">Edit Profile</h2>
        <div className="space-y-2">
          <Label htmlFor="displayName">Display Name</Label>
          <Input
            id="displayName"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
            placeholder="Your name"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="bio">Bio</Label>
          <Textarea
            id="bio"
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Tell us a bit about yourself"
            rows={3}
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="github">GitHub URL</Label>
          <Input
            id="github"
            value={githubUrl}
            onChange={(e) => setGithubUrl(e.target.value)}
            placeholder="https://github.com/username"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="linkedin">LinkedIn URL</Label>
          <Input
            id="linkedin"
            value={linkedinUrl}
            onChange={(e) => setLinkedinUrl(e.target.value)}
            placeholder="https://linkedin.com/in/username"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="website">Website</Label>
          <Input
            id="website"
            value={websiteUrl}
            onChange={(e) => setWebsiteUrl(e.target.value)}
            placeholder="https://yoursite.com"
          />
        </div>
        <div className="flex items-center gap-2 pt-1">
          <input
            type="checkbox"
            id="showInMemberLists"
            checked={showInMemberLists}
            onChange={(e) => setShowInMemberLists(e.target.checked)}
            className="h-4 w-4 rounded border-border accent-primary cursor-pointer"
          />
          <Label htmlFor="showInMemberLists" className="cursor-pointer font-normal">
            Show me in server member lists
          </Label>
        </div>
        {saveError && <p className="text-sm text-destructive">{saveError}</p>}
        <Button type="submit" disabled={saveState === "loading"}>
          {saveState === "loading" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" /> Saving...
            </>
          ) : saveState === "success" ? (
            "Saved!"
          ) : (
            "Save Changes"
          )}
        </Button>
      </form>

      <Separator />

      {/* Submitted servers */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">My Submissions</h2>

        {servers.length === 0 && (
          <p className="text-muted-foreground text-sm">
            You haven&apos;t submitted any servers yet.
          </p>
        )}

        {pending.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              Pending Review ({pending.length})
            </h3>
            <div className="space-y-2">
              {pending.map((s) => (
                <div
                  key={s.id}
                  className="rounded border p-3 flex items-center gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{s.name}</p>
                    <p className="text-xs text-muted-foreground">
                      Submitted{" "}
                      {new Date(s.submitted_at).toLocaleDateString()}
                    </p>
                  </div>
                  {confirmDeleteId === s.id ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">Delete?</span>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={deletingId === s.id}
                        onClick={() => handleDeleteOwn(s.id)}
                      >
                        {deletingId === s.id ? "Deleting…" : "Confirm"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={deletingId === s.id}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 px-2 py-0.5 rounded-full">
                        Pending
                      </span>
                      <Link
                        href={`/servers/${s.id}/edit`}
                        className="inline-flex items-center justify-center h-7 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive h-7 px-2"
                        onClick={() => setConfirmDeleteId(s.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {rejected.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              Rejected ({rejected.length})
            </h3>
            <div className="space-y-2">
              {rejected.map((s) => (
                <div
                  key={s.id}
                  className="rounded border border-destructive/30 p-3 flex items-start gap-3"
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-medium text-sm">{s.name}</p>
                    {s.rejection_reason && (
                      <p className="text-xs text-muted-foreground mt-1">
                        Reason: {s.rejection_reason}
                      </p>
                    )}
                  </div>
                  {confirmDeleteId === s.id ? (
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs text-muted-foreground">Delete?</span>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={deletingId === s.id}
                        onClick={() => handleDeleteOwn(s.id)}
                      >
                        {deletingId === s.id ? "Deleting…" : "Confirm"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={deletingId === s.id}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1 shrink-0">
                      <Link
                        href={`/servers/${s.id}/edit`}
                        className="inline-flex items-center justify-center h-7 px-2 rounded-md text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive h-7 px-2"
                        onClick={() => setConfirmDeleteId(s.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {approved.length > 0 && (
          <div>
            <h3 className="text-sm font-medium text-muted-foreground mb-2">
              Approved ({approved.length})
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {approved.map((s) => (
                <div key={s.id} className="space-y-1">
                  <ServerCard server={s} />
                  {confirmDeleteId === s.id ? (
                    <div className="flex items-center gap-2 px-1">
                      <span className="text-xs text-muted-foreground">Delete this server?</span>
                      <Button
                        size="sm"
                        variant="destructive"
                        disabled={deletingId === s.id}
                        onClick={() => handleDeleteOwn(s.id)}
                      >
                        {deletingId === s.id ? "Deleting…" : "Confirm"}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => setConfirmDeleteId(null)}
                        disabled={deletingId === s.id}
                      >
                        Cancel
                      </Button>
                    </div>
                  ) : (
                    <div className="flex items-center gap-1">
                      <Link
                        href={`/servers/${s.id}/edit`}
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground h-7 px-2 rounded-md hover:text-foreground hover:bg-accent transition-colors"
                      >
                        <Pencil className="h-3.5 w-3.5" /> Edit
                      </Link>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-muted-foreground h-7 px-2 gap-1"
                        onClick={() => handleArchiveToggle(s.id, s.is_archived)}
                        disabled={archivingId === s.id}
                        title={s.is_archived ? "Unarchive server" : "Archive server"}
                      >
                        {s.is_archived
                          ? <ArchiveRestore className="h-3.5 w-3.5" />
                          : <Archive className="h-3.5 w-3.5" />}
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive h-7 px-2 gap-1"
                        onClick={() => setConfirmDeleteId(s.id)}
                      >
                        <Trash2 className="h-3.5 w-3.5" /> Delete
                      </Button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {joinedServers.length > 0 && (
        <>
          <Separator />
          <div className="space-y-3">
            <h2 className="text-lg font-semibold">Joined Servers</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {joinedServers.map((s) => (
                <ServerCard key={s.id} server={s} />
              ))}
            </div>
          </div>
        </>
      )}

      <Separator />

      <div className="space-y-3">
        <h2 className="text-lg font-semibold">Danger Zone</h2>
        <div className="rounded-lg border border-destructive/40 p-4 space-y-3">
          <div>
            <p className="font-medium text-sm">Delete Account</p>
            <p className="text-xs text-muted-foreground mt-1">
              Permanently deletes your account and sign-in access. Your submitted servers will remain on BroncoBoard but will no longer have an owner. This cannot be undone.
            </p>
          </div>
          {confirmDeleteAccount ? (
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted-foreground">Delete your account?</span>
              <Button
                size="sm"
                variant="destructive"
                onClick={handleDeleteAccount}
                disabled={deletingAccount}
              >
                {deletingAccount ? "Deleting…" : "Confirm"}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setConfirmDeleteAccount(false)}
                disabled={deletingAccount}
              >
                Cancel
              </Button>
            </div>
          ) : (
            <Button
              size="sm"
              variant="destructive"
              onClick={() => setConfirmDeleteAccount(true)}
            >
              Delete Account
            </Button>
          )}
        </div>
      </div>
    </main>
  );
}
