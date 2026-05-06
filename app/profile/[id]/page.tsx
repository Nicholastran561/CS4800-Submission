import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { createClient } from "@/lib/supabase-server";
import { ServerCard } from "@/components/server-card";
import type { Server } from "@/lib/types";

export default async function PublicProfilePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: profile } = await supabase
    .from("users")
    .select("*")
    .eq("id", id)
    .single();

  if (!profile) notFound();

  // Viewer state for JoinButton
  const {
    data: { user: viewer },
  } = await supabase.auth.getUser();

  const isOwnProfile = viewer?.id === id;

  // Approved submissions and joined server IDs in parallel
  const [{ data: submissions }, { data: memberships }] = await Promise.all([
    supabase
      .from("servers")
      .select("*")
      .eq("submitted_by", id)
      .eq("status", "approved")
      .order("submitted_at", { ascending: false }),
    supabase.from("server_members").select("server_id").eq("user_id", id),
  ]);

  const joinedServerIds = (memberships || []).map((m) => m.server_id);
  let joinedServers: Server[] = [];
  if (joinedServerIds.length > 0) {
    const { data } = await supabase
      .from("servers")
      .select("*")
      .in("id", joinedServerIds)
      .eq("status", "approved");
    joinedServers = (data || []) as Server[];
  }


  const hasContent =
    (submissions && submissions.length > 0) || joinedServers.length > 0;

  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-8">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div className="flex items-center gap-4">
          {profile.avatar_url ? (
            <Image
              src={profile.avatar_url}
              alt={profile.display_name || profile.email}
              width={64}
              height={64}
              className="rounded-full"
            />
          ) : (
            <div className="h-16 w-16 rounded-full bg-muted flex items-center justify-center text-2xl font-bold">
              {profile.email?.[0]?.toUpperCase() || "?"}
            </div>
          )}
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold">
                {profile.display_name || "Anonymous"}
              </h1>
              {profile.cpp_email_verified && (
                <span
                  className="inline-flex items-center gap-1 text-xs font-medium px-2 py-0.5 rounded-full"
                  style={{ background: "var(--color-cpp-green-100)", color: "var(--color-cpp-green-600)" }}
                  title={`Verified CPP student (${profile.cpp_email})`}
                >
                  <ShieldCheck className="h-3 w-3" />
                  CPP Verified
                </span>
              )}
            </div>
            {profile.bio && (
              <p className="text-muted-foreground text-sm mt-1 max-w-xs">
                {profile.bio}
              </p>
            )}
          </div>
        </div>
        {isOwnProfile && (
          <Link
            href="/profile"
            className="text-sm text-muted-foreground underline shrink-0"
          >
            Edit profile
          </Link>
        )}
      </div>

      {/* Social links */}
      {(profile.github_url || profile.linkedin_url || profile.website_url) && (
        <div className="flex gap-4 text-sm">
          {profile.github_url && (
            <a
              href={profile.github_url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-muted-foreground hover:text-foreground"
            >
              GitHub
            </a>
          )}
          {profile.linkedin_url && (
            <a
              href={profile.linkedin_url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-muted-foreground hover:text-foreground"
            >
              LinkedIn
            </a>
          )}
          {profile.website_url && (
            <a
              href={profile.website_url}
              target="_blank"
              rel="noopener noreferrer"
              className="underline text-muted-foreground hover:text-foreground"
            >
              Website
            </a>
          )}
        </div>
      )}

      {/* Submitted servers */}
      {submissions && submissions.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Submitted Servers</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {submissions.map((s) => (
              <ServerCard
                key={s.id}
                server={s as Server}
              />
            ))}
          </div>
        </div>
      )}

      {/* Joined servers */}
      {joinedServers.length > 0 && (
        <div>
          <h2 className="text-lg font-semibold mb-3">Joined Servers</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {joinedServers.map((s) => (
              <ServerCard
                key={s.id}
                server={s}
              />
            ))}
          </div>
        </div>
      )}

      {!hasContent && (
        <p className="text-muted-foreground text-sm">No activity yet.</p>
      )}
    </main>
  );
}
