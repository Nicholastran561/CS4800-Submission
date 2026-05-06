import { createAdminClient } from "@/lib/supabase-admin";

export type ActivityLogType =
  | "deleted"
  | "transferred"
  | "edited"
  | "archived"
  | "unarchived"
  | "dismissed"
  | "cpp_unlinked";

export async function logActivity(
  type: ActivityLogType,
  actorId: string | null,
  serverId: string | null,
  metadata: Record<string, unknown> = {}
): Promise<void> {
  try {
    const admin = createAdminClient();
    await admin.from("activity_log").insert({ type, actor_id: actorId, server_id: serverId, metadata });
  } catch {
    // Intentionally silent — logging must never block the main action.
  }
}
