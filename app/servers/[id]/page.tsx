import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Users, ArrowLeft } from "lucide-react";
import { JoinButton } from "@/components/join-button";
import { DeleteServerButton } from "@/components/delete-server-button";
import { ArchiveServerButton } from "@/components/archive-server-button";
import { DisableJoinsButton } from "@/components/disable-joins-button";
import { DeleteOwnServerButton } from "@/components/delete-own-server-button";
import { ReportButton } from "@/components/report-button";

export default async function ServerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: server } = await supabase
    .from("servers")
    .select("*, submitter:users!submitted_by(id, display_name), owner:users!owner_id(id, display_name)")
    .eq("id", id)
    .eq("status", "approved")
    .single();

  if (!server) notFound();

  const today = new Date().toISOString().split("T")[0];
  let isSemesterArchived = false;

  if (server.semester) {
    const { data: sem } = await supabase
      .from("semesters")
      .select("end_date")
      .eq("name", server.semester)
      .single();
    isSemesterArchived = sem ? sem.end_date < today : false;
  }

  // Viewer auth state
  const {
    data: { user: viewer },
  } = await supabase.auth.getUser();

  let isJoined = false;
  let isAdmin = false;
  let cppVerified = false;
  let isOwner = false;

  if (viewer) {
    const [{ data: member }, { data: profile }] = await Promise.all([
      supabase
        .from("server_members")
        .select("id")
        .eq("user_id", viewer.id)
        .eq("server_id", id)
        .maybeSingle(),
      supabase.from("users").select("role, cpp_email_verified").eq("id", viewer.id).single(),
    ]);
    isJoined = !!member;
    isAdmin = profile?.role === "admin";
    cppVerified = profile?.cpp_email_verified ?? false;
    const currentOwner = (server.owner_id as string | null) ?? server.submitted_by;
    isOwner = currentOwner === viewer.id;
  }

  // Opted-in members visible on this page
  const { data: memberRows } = await supabase
    .from("server_members")
    .select("user:users!inner(id, display_name, avatar_url, show_in_member_lists)")
    .eq("server_id", id)
    .order("joined_at", { ascending: true });

  type MemberUser = { id: string; display_name: string | null; avatar_url: string | null; show_in_member_lists: boolean };
  const visibleMembers: MemberUser[] = (memberRows ?? [])
    .map((r) => r.user as unknown as MemberUser)
    .filter((u) => u.show_in_member_lists !== false);

  const submitter = server.submitter as unknown as { id: string; display_name: string | null } | null;
  const owner = server.owner as unknown as { id: string; display_name: string | null } | null;

  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" /> Back to browse
        </Link>
        <div className="flex items-center gap-2">
          {isOwner && !isAdmin && <DeleteOwnServerButton serverId={server.id} />}
          {isAdmin && <DeleteServerButton serverId={server.id} />}
        </div>
      </div>

      <div className="flex items-center gap-4 mb-6">
        {server.icon_url ? (
          <Image
            src={server.icon_url}
            alt={server.name}
            width={72}
            height={72}
            className="rounded-full"
          />
        ) : (
          <div
            className="rounded-full bg-muted flex items-center justify-center text-2xl font-bold"
            style={{ width: 72, height: 72 }}
          >
            {server.name?.[0] || "?"}
          </div>
        )}
        <div>
          <h1 className="text-3xl font-bold">{server.name}</h1>
          <div className="flex flex-wrap gap-2 mt-1">
            {server.server_type === "community" && server.category && (
              <Badge variant="secondary" className="capitalize">
                {server.category}
              </Badge>
            )}
            {server.server_type === "class" && (
              <Badge variant="secondary">
                {server.department} {server.course_number}.{server.section?.padStart(2, "0")}
              </Badge>
            )}
            {server.is_archived && <Badge variant="outline">Archived</Badge>}
            {isSemesterArchived && <Badge variant="outline">Past Semester</Badge>}
            {(server as any).joins_disabled && (
              <Badge variant="outline" className="text-orange-600 dark:text-orange-400">Joins Disabled</Badge>
            )}
          </div>
        </div>
      </div>

      <p className="text-muted-foreground mb-6">
        {server.description || "No description provided."}
      </p>

      <div className="flex items-center justify-between mb-6">
        <span className="text-sm text-muted-foreground flex items-center gap-1">
          <Users className="h-4 w-4" />
          {server.member_count?.toLocaleString() ?? "—"} members
        </span>
        <JoinButton
          serverId={server.id}
          inviteLink={isJoined ? server.invite_link : undefined}
          initialJoined={isJoined}
          userId={viewer?.id ?? null}
          cppVerified={cppVerified}
          joinsDisabled={(server as any).joins_disabled ?? false}
        />
      </div>

      {server.server_type === "class" && (
        <div className="space-y-2">
          <h2 className="text-sm font-semibold">Class Info</h2>
        <div className="rounded-lg border p-4 text-sm">
          <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-muted-foreground">
            <dt>Department</dt>
            <dd className="text-foreground">{server.department}</dd>
            <dt>Course</dt>
            <dd className="text-foreground">{server.course_number}</dd>
            <dt>Section</dt>
            <dd className="text-foreground">{server.section?.padStart(2, "0")}</dd>
            <dt>Semester</dt>
            <dd className="text-foreground">{server.semester}</dd>
          </dl>
        </div>
        </div>
      )}

      {server.server_type === "community" &&
        server.tags &&
        server.tags.length > 0 && (
          <div className="mt-4 flex flex-wrap gap-2">
            {server.tags.map((tag: string) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}

      <p className="text-xs text-muted-foreground mt-8">
        Submitted {new Date(server.submitted_at).toLocaleDateString()}
        {submitter && (
          <>
            {" by "}
            <Link
              href={`/profile/${submitter.id}`}
              className="underline hover:text-foreground"
            >
              {submitter.display_name || "a user"}
            </Link>
          </>
        )}
      </p>
      {(() => {
        const currentOwner = (server as any).owner_id ? owner : submitter;
        const ownedSince = (server as any).owner_id
          ? new Date((server as any).owner_since).toLocaleDateString()
          : new Date(server.submitted_at).toLocaleDateString();
        return currentOwner ? (
          <p className="text-xs text-muted-foreground mt-1">
            This post is owned by{" "}
            <Link
              href={`/profile/${currentOwner.id}`}
              className="underline hover:text-foreground"
            >
              {currentOwner.display_name || "a user"}
            </Link>
          </p>
        ) : null;
      })()}

      {visibleMembers.length > 0 && (
        <div className="mt-8 pt-6 border-t">
          <h2 className="text-sm font-semibold mb-4 text-muted-foreground uppercase tracking-wide flex items-center gap-2">
            Viewable Members on {server.name}
            <Badge variant="secondary" className="normal-case tracking-normal font-semibold tabular-nums -mt-px" style={{ fontFamily: "var(--font-mono)" }}>
              {visibleMembers.length}
            </Badge>
          </h2>
          <div className="flex flex-wrap gap-3">
            {visibleMembers.map((member) => (
              <Link
                key={member.id}
                href={`/profile/${member.id}`}
                className="flex items-center gap-2 rounded-lg px-3 py-2 hover:bg-muted transition-colors"
              >
                <Avatar className="h-7 w-7">
                  <AvatarImage src={member.avatar_url ?? undefined} />
                  <AvatarFallback className="text-xs font-semibold">
                    {(member.display_name ?? "?")[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
                <span className="text-sm font-medium">{member.display_name ?? "Bronco"}</span>
              </Link>
            ))}
          </div>
        </div>
      )}

      {(isOwner || isAdmin) && (
        <div className="mt-6 pt-6 border-t flex items-center gap-4">
          <Link
            href={`/servers/${server.id}/edit`}
            className="text-sm text-muted-foreground underline hover:text-foreground"
          >
            Edit
          </Link>
          <ArchiveServerButton serverId={server.id} isArchived={server.is_archived} />
          <DisableJoinsButton serverId={server.id} joinsDisabled={(server as any).joins_disabled ?? false} />
        </div>
      )}

      <div className="mt-6 pt-6 border-t">
        <ReportButton serverId={server.id} userId={viewer?.id ?? null} />
      </div>
    </main>
  );
}
