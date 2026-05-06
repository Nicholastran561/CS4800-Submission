import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { EditForm } from "./edit-form";
import type { Server, Semester } from "@/lib/types";

export default async function EditServerPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const admin = createAdminClient();
  const { data: server } = await admin
    .from("servers")
    .select("*")
    .eq("id", id)
    .single();

  if (!server) notFound();

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  const isOwner = server.submitted_by === user.id;
  const isAdmin = profile?.role === "admin";

  if (!isOwner && !isAdmin) redirect(`/servers/${id}`);

  const { data: semesters } = await admin
    .from("semesters")
    .select("*")
    .order("start_date", { ascending: true })
    .order("end_date", { ascending: false });

  return (
    <main className="flex-1 max-w-2xl mx-auto w-full px-4 py-8 space-y-6">
      <div className="flex items-start justify-between">
        <div>
          <h1 className="text-2xl font-bold">Edit Server</h1>
          <p className="text-muted-foreground text-sm mt-1">
            {server.name}
          </p>
        </div>
        <Link
          href={server.status === "approved" ? `/servers/${id}` : "/profile"}
          className="text-sm text-muted-foreground underline shrink-0"
        >
          Cancel
        </Link>
      </div>
      <EditForm
        server={server as Server}
        semesters={(semesters || []) as Semester[]}
        isOwner={isOwner}
      />
    </main>
  );
}
