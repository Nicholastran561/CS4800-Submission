"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { logActivity } from "@/lib/activity-log";

async function getAuthUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated");
  return { supabase, user };
}

export async function getOwnedServers() {
  const { user } = await getAuthUser();
  const admin = createAdminClient();
  const { data } = await admin
    .from("servers")
    .select("*")
    .or(`owner_id.eq.${user.id},and(owner_id.is.null,submitted_by.eq.${user.id})`)
    .order("submitted_at", { ascending: false });
  return data ?? [];
}

export async function joinServer(serverId: string): Promise<{ inviteLink: string }> {
  const { supabase, user } = await getAuthUser();

  const { data: serverCheck } = await supabase
    .from("servers")
    .select("joins_disabled, invite_link")
    .eq("id", serverId)
    .single();
  if (!serverCheck) throw new Error("Server not found");
  if (serverCheck.joins_disabled) throw new Error("Joins are disabled for this server");

  const { error } = await supabase.from("server_members").upsert(
    { user_id: user.id, server_id: serverId },
    { onConflict: "user_id,server_id" }
  );
  if (error) throw new Error(error.message);
  await supabase.from("member_events").insert({ user_id: user.id, server_id: serverId, event: "joined" });
  revalidatePath("/profile");
  return { inviteLink: serverCheck.invite_link };
}

export async function leaveServer(serverId: string) {
  const { supabase, user } = await getAuthUser();
  const { error } = await supabase
    .from("server_members")
    .delete()
    .eq("user_id", user.id)
    .eq("server_id", serverId);
  if (error) throw new Error(error.message);
  await supabase.from("member_events").insert({ user_id: user.id, server_id: serverId, event: "left" });
  revalidatePath("/profile");
}

export async function updateServer(
  serverId: string,
  data: {
    inviteLink: string;
    description: string | null;
    category: string | null;
    tags: string[] | null;
    department: string | null;
    courseNumber: string | null;
    section: string | null;
    semester: string | null;
    name?: string;
    iconUrl?: string | null;
    memberCount?: number | null;
    discordServerId?: string | null;
  }
) {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("id, name, submitted_by, owner_id, invite_link, status, description, category, tags, department, course_number, section, semester")
    .eq("id", serverId)
    .single();

  if (!server) throw new Error("Server not found");

  const { data: profile } = await admin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  const currentOwner = server.owner_id ?? server.submitted_by;
  if (currentOwner !== user.id && profile?.role !== "admin") {
    throw new Error("Not authorized");
  }

  if (data.tags) {
    const trimmed = data.tags.map((t) => t.trim()).filter(Boolean);
    if (trimmed.length > 10) throw new Error("Too many tags — maximum 10 allowed.");
    const longTag = trimmed.find((t) => t.length > 30);
    if (longTag) throw new Error(`Tag "${longTag}" is too long — maximum 30 characters.`);
    data.tags = trimmed;
  }

  const inviteLinkChanged = data.inviteLink !== server.invite_link;
  const isRejected = server.status === "rejected";
  const shouldRequeue = inviteLinkChanged || isRejected;

  const update: Record<string, unknown> = {
    description: data.description || null,
    category: data.category || null,
    tags: data.tags?.length ? data.tags : null,
    department: data.department || null,
    course_number: data.courseNumber || null,
    section: data.section || null,
    semester: data.semester || null,
    invite_link: data.inviteLink,
  };

  if (shouldRequeue) {
    update.status = "pending";
    update.reviewed_by = null;
    update.reviewed_at = null;
    update.rejection_reason = null;
  }

  if (inviteLinkChanged) {
    if (data.discordServerId) {
      const { data: existing } = await admin
        .from("servers")
        .select("id")
        .eq("discord_server_id", data.discordServerId)
        .neq("id", serverId)
        .maybeSingle();
      if (existing) throw new Error("This Discord server is already listed on BroncoBoard");
    }
    update.name = data.name;
    update.icon_url = data.iconUrl;
    update.member_count = data.memberCount;
    update.discord_server_id = data.discordServerId;
  }

  const { error } = await admin.from("servers").update(update).eq("id", serverId);
  if (error) throw new Error(error.message);

  // Build diff for activity log
  type FieldChange = { from: string | null; to: string | null };
  const changes: Record<string, FieldChange> = {};
  const track = (key: string, from: unknown, to: unknown) => {
    const f = Array.isArray(from) ? from.join(", ") : String(from ?? "");
    const t = Array.isArray(to) ? to.join(", ") : String(to ?? "");
    if (f !== t) changes[key] = { from: f || null, to: t || null };
  };
  track("description", server.description, data.description);
  track("category", server.category, data.category);
  track("tags", server.tags, data.tags);
  track("department", server.department, data.department);
  track("course", server.course_number, data.courseNumber);
  track("section", server.section, data.section);
  track("semester", server.semester, data.semester);
  if (inviteLinkChanged) track("invite link", server.invite_link, data.inviteLink);

  await logActivity("edited", user.id, serverId, { server_name: server.name, changes });

  revalidatePath(`/servers/${serverId}`);
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function transferServerOwnershipSelf(serverId: string, newOwnerEmail: string) {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("id, name, submitted_by, owner_id")
    .eq("id", serverId)
    .single();

  if (!server) throw new Error("Server not found");

  const currentOwner = server.owner_id ?? server.submitted_by;
  if (currentOwner !== user.id) throw new Error("Server not found or not owned by you");

  const { data: newOwner } = await admin
    .from("users")
    .select("id, display_name")
    .eq("email", newOwnerEmail.trim().toLowerCase())
    .single();

  if (!newOwner) throw new Error("No account found with that email address");
  if (newOwner.id === user.id) throw new Error("You already own this server");

  const { error } = await admin
    .from("servers")
    .update({ owner_id: newOwner.id, owner_since: new Date().toISOString() })
    .eq("id", serverId);

  if (error) throw new Error(error.message);

  await logActivity("transferred", user.id, serverId, {
    server_name: server.name,
    from_user: null,
    to_user: newOwner.display_name ?? newOwnerEmail,
  });

  revalidatePath(`/servers/${serverId}`);
  revalidatePath("/profile");
}

export async function setServerArchived(serverId: string, archived: boolean) {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("name, submitted_by, owner_id")
    .eq("id", serverId)
    .single();

  if (!server) throw new Error("Server not found");

  const { data: profile } = await admin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  const currentOwner = server.owner_id ?? server.submitted_by;
  if (currentOwner !== user.id && profile?.role !== "admin") {
    throw new Error("Not authorized");
  }

  const { error } = await admin
    .from("servers")
    .update({ is_archived: archived })
    .eq("id", serverId);

  if (error) throw new Error(error.message);

  await logActivity(archived ? "archived" : "unarchived", user.id, serverId, {
    server_name: server.name,
  });

  revalidatePath(`/servers/${serverId}`);
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function setJoinsDisabled(serverId: string, disabled: boolean) {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("name, submitted_by, owner_id")
    .eq("id", serverId)
    .single();

  if (!server) throw new Error("Server not found");

  const { data: profile } = await admin
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  const currentOwner = server.owner_id ?? server.submitted_by;
  if (currentOwner !== user.id && profile?.role !== "admin") {
    throw new Error("Not authorized");
  }

  const { error } = await admin
    .from("servers")
    .update({ joins_disabled: disabled })
    .eq("id", serverId);

  if (error) throw new Error(error.message);

  revalidatePath(`/servers/${serverId}`);
  revalidatePath("/profile");
  revalidatePath("/");
}

export async function deleteOwnAccount() {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: adminUser } = await admin
    .from("users")
    .select("id")
    .eq("role", "admin")
    .single();
  const adminId = adminUser?.id ?? null;

  // Transfer explicit ownership to admin
  if (adminId) {
    await admin.from("servers").update({ owner_id: adminId }).eq("owner_id", user.id);
    // Transfer implicit ownership (submitted_by is owner when owner_id is null)
    await admin
      .from("servers")
      .update({ owner_id: adminId })
      .eq("submitted_by", user.id)
      .is("owner_id", null);
  } else {
    await admin.from("servers").update({ owner_id: null }).eq("owner_id", user.id);
  }
  // Clear submitted_by FK reference regardless
  await admin.from("servers").update({ submitted_by: null }).eq("submitted_by", user.id);

  // Delete public profile row
  await admin.from("users").delete().eq("id", user.id);

  // Delete auth account
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) throw new Error(error.message);
}

export async function deleteOwnServer(serverId: string) {
  const { user } = await getAuthUser();
  const admin = createAdminClient();

  const { data: server } = await admin
    .from("servers")
    .select("id, name, submitted_by, owner_id")
    .eq("id", serverId)
    .single();

  if (!server) throw new Error("Server not found");

  const currentOwner = server.owner_id ?? server.submitted_by;
  if (currentOwner !== user.id) throw new Error("Server not found or not owned by you");

  const { error } = await admin.from("servers").delete().eq("id", serverId);
  if (error) throw new Error(error.message);

  await logActivity("deleted", user.id, null, {
    server_name: server.name,
    deleted_by_role: "owner",
  });

  revalidatePath("/profile");
  revalidatePath("/");
}
