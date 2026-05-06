"use server";

import { createClient } from "@/lib/supabase-server";

export async function reportServer(serverId: string, reason: string) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) throw new Error("Not authenticated");

  const { error } = await supabase.from("reports").insert({
    server_id: serverId,
    reported_by: user.id,
    reason,
  });

  if (error) {
    if (error.code === "23505") throw new Error("already_reported");
    throw new Error(error.message);
  }
}
