"use server";

import { createAdminClient } from "@/lib/supabase-admin";

export async function checkDuplicateServer(guildId: string) {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("servers")
    .select("id, name, icon_url, status")
    .eq("discord_server_id", guildId)
    .maybeSingle();
  return data as { id: string; name: string; icon_url: string | null; status: string } | null;
}
