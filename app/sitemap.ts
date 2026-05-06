import type { MetadataRoute } from "next";
import { createAdminClient } from "@/lib/supabase-admin";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const admin = createAdminClient();
  const { data: servers } = await admin
    .from("servers")
    .select("id")
    .eq("status", "approved");

  return [
    {
      url: "https://broncoboard.org",
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
    },
    ...(servers ?? []).map((server) => ({
      url: `https://broncoboard.org/servers/${server.id}`,
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
