"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { logActivity } from "@/lib/activity-log";

async function assertAdmin(): Promise<string> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") throw new Error("Not authorized");
  return user.id;
}

export async function approveServer(serverId: string) {
  const reviewerId = await assertAdmin();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("name, invite_link")
    .eq("id", serverId)
    .single();

  if (!server?.invite_link) throw new Error("Server not found");

  const inviteCode = server.invite_link.split("/").pop();
  if (!inviteCode) throw new Error("Invalid invite link format");

  const resp = await fetch(
    `https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`,
    { headers: { "User-Agent": "BroncoBoard/1.0" } }
  );
  if (resp.status === 404)
    throw new Error("Invite link is expired or invalid — ask the submitter to update it before approving.");
  if (!resp.ok)
    throw new Error("Could not verify invite link with Discord. Try again.");

  const data = await resp.json();
  const memberCount: unknown = data.approximate_member_count;

  const update: Record<string, unknown> = {
    status: "approved",
    reviewed_by: reviewerId,
    reviewed_at: new Date().toISOString(),
  };
  if (typeof memberCount === "number") update.member_count = memberCount;

  const { error } = await admin.from("servers").update(update).eq("id", serverId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function rejectServer(serverId: string, reason: string) {
  const reviewerId = await assertAdmin();
  const admin = createAdminClient();
  const { error } = await admin
    .from("servers")
    .update({
      status: "rejected",
      reviewed_by: reviewerId,
      reviewed_at: new Date().toISOString(),
      rejection_reason: reason,
    })
    .eq("id", serverId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function deleteServer(serverId: string) {
  const actorId = await assertAdmin();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("name")
    .eq("id", serverId)
    .single();

  const { error } = await admin.from("servers").delete().eq("id", serverId);
  if (error) throw new Error(error.message);

  await logActivity("deleted", actorId, null, {
    server_name: server?.name ?? "Unknown server",
    deleted_by_role: "admin",
  });

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function dismissReport(reportId: string) {
  const actorId = await assertAdmin();
  const admin = createAdminClient();

  const { data: report } = await admin
    .from("reports")
    .select("reason, server:servers(id, name)")
    .eq("id", reportId)
    .single();

  const { error } = await admin.from("reports").delete().eq("id", reportId);
  if (error) throw new Error(error.message);

  const reportServer = report?.server as unknown as { id: string; name: string } | null;
  await logActivity("dismissed", actorId, reportServer?.id ?? null, {
    server_name: reportServer?.name ?? "Unknown server",
    report_reason: report?.reason ?? "",
  });

  revalidatePath("/admin");
}

export async function dismissServerReports(serverId: string) {
  await assertAdmin();
  const admin = createAdminClient();
  const { error } = await admin.from("reports").delete().eq("server_id", serverId);
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}

export async function transferServerOwnership(serverId: string, newOwnerEmail: string) {
  const actorId = await assertAdmin();
  const admin = createAdminClient();

  const { data: serverRow } = await admin
    .from("servers")
    .select("name, submitted_by, owner_id, submitter:users!submitted_by(display_name), current_owner:users!owner_id(display_name)")
    .eq("id", serverId)
    .single();

  const { data: newOwner } = await admin
    .from("users")
    .select("id, display_name")
    .eq("email", newOwnerEmail.trim().toLowerCase())
    .single();
  if (!newOwner) throw new Error("No account found with that email address");

  const { error } = await admin
    .from("servers")
    .update({ owner_id: newOwner.id, owner_since: new Date().toISOString() })
    .eq("id", serverId);
  if (error) throw new Error(error.message);

  const fromUserRecord = (serverRow as any)?.owner_id
    ? (serverRow as any)?.current_owner as { display_name: string | null } | null
    : (serverRow as any)?.submitter as { display_name: string | null } | null;

  await logActivity("transferred", actorId, serverId, {
    server_name: serverRow?.name ?? "Unknown server",
    from_user: fromUserRecord?.display_name ?? null,
    to_user: newOwner.display_name ?? newOwnerEmail,
  });

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function refreshMemberCount(serverId: string) {
  await assertAdmin();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("invite_link")
    .eq("id", serverId)
    .single();

  if (!server?.invite_link) throw new Error("Server not found");

  const inviteCode = server.invite_link.split("/").pop();
  if (!inviteCode) throw new Error("Invalid invite link");

  const resp = await fetch(
    `https://discord.com/api/v10/invites/${inviteCode}?with_counts=true`,
    { headers: { "User-Agent": "BroncoBoard/1.0" } }
  );
  if (!resp.ok) throw new Error("Could not fetch Discord invite data");

  const data = await resp.json();
  const memberCount: unknown = data.approximate_member_count;
  if (typeof memberCount !== "number") throw new Error("Could not read member count");

  const { error } = await admin
    .from("servers")
    .update({ member_count: memberCount })
    .eq("id", serverId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
  revalidatePath("/");
}

export async function adminDeleteUser(userId: string) {
  const actorId = await assertAdmin();
  if (userId === actorId) throw new Error("Cannot delete your own account from the admin panel");

  const admin = createAdminClient();

  const { data: target } = await admin
    .from("users")
    .select("display_name, email, role")
    .eq("id", userId)
    .single();

  if (target?.role === "admin") throw new Error("Cannot delete another admin account");

  // Transfer explicit ownership to admin (actorId)
  await admin.from("servers").update({ owner_id: actorId }).eq("owner_id", userId);
  // Transfer implicit ownership (submitted_by is owner when owner_id is null)
  await admin
    .from("servers")
    .update({ owner_id: actorId })
    .eq("submitted_by", userId)
    .is("owner_id", null);
  // Clear submitted_by FK reference
  await admin.from("servers").update({ submitted_by: null }).eq("submitted_by", userId);

  await admin.from("users").delete().eq("id", userId);

  const { error } = await admin.auth.admin.deleteUser(userId);
  if (error) throw new Error(error.message);

  revalidatePath("/admin");
}

export async function unlinkCppVerification(userId: string) {
  const actorId = await assertAdmin();
  const admin = createAdminClient();

  const { data: targetUser } = await admin
    .from("users")
    .select("display_name, email")
    .eq("id", userId)
    .single();

  const { error } = await admin
    .from("users")
    .update({ cpp_email_verified: false, cpp_email: null })
    .eq("id", userId);
  if (error) throw new Error(error.message);

  await logActivity("cpp_unlinked", actorId, null, {
    target_display_name: targetUser?.display_name ?? null,
    target_email: targetUser?.email ?? null,
  });

  revalidatePath("/admin");
  revalidatePath("/");
  revalidatePath(`/profile/${userId}`);
}
