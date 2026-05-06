import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");

  if (code) {
    const cookieStore = await cookies();
    const supabase = createServerClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      {
        cookies: {
          getAll() {
            return cookieStore.getAll();
          },
          setAll(cookiesToSet) {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          },
        },
      }
    );

    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      const rawReturn = cookieStore.get("auth_return_to")?.value;
      const returnPath =
        rawReturn &&
        decodeURIComponent(rawReturn).match(/^\/[^/]/)
          ? decodeURIComponent(rawReturn)
          : "/";

      const response = NextResponse.redirect(`${origin}${returnPath}`);
      response.cookies.delete("auth_return_to");
      return response;
    }
  }

  return NextResponse.redirect(`${origin}/`);
}
