import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase-server";

export async function GET(
  request: Request,
  { params }: { params: Promise<{ serverId: string }> }
) {
  const { serverId } = await params;
  const { origin } = new URL(request.url);
  const supabase = await createClient();

  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.redirect(`${origin}/`);
  }

  const { data: profile } = await supabase
    .from("users")
    .select("cpp_email_verified")
    .eq("id", user.id)
    .single();

  if (!profile?.cpp_email_verified) {
    return NextResponse.redirect(`${origin}/`);
  }

  const { data: server } = await supabase
    .from("servers")
    .select("invite_link")
    .eq("id", serverId)
    .eq("status", "approved")
    .single();

  if (!server) {
    return NextResponse.redirect(`${origin}/`);
  }

  return NextResponse.redirect(server.invite_link);
}
