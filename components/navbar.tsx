import Link from "next/link";
import { createClient } from "@/lib/supabase-server";
import { SignInButton, SignOutButton } from "./auth-button";
import { Avatar, AvatarFallback, AvatarImage } from "./ui/avatar";
import { ThemeToggle } from "./theme-toggle";

export async function Navbar() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = user
    ? await supabase.from("users").select("role").eq("id", user.id).single()
    : { data: null };

  return (
    <header
      className="sticky top-0 z-50 border-b"
      style={{
        background: "color-mix(in oklab, var(--background) 85%, transparent)",
        backdropFilter: "saturate(140%) blur(10px)",
        WebkitBackdropFilter: "saturate(140%) blur(10px)",
      }}
    >
      <div className="max-w-screen-xl mx-auto h-16 px-6 flex items-center justify-between gap-6">
        {/* Brand */}
        <Link href="/" className="inline-flex items-center gap-2.5 shrink-0">
          <div
            className="relative h-9 w-9 rounded-[10px] flex items-center justify-center text-[13px] font-extrabold tracking-tighter shrink-0"
            style={{
              background: "var(--logo-bg)",
              color: "var(--logo-fg)",
              fontFamily: "var(--font-display)",
              border: "1px solid var(--logo-border)",
            }}
          >
            BB
            <span
              className="absolute top-1 right-1 h-1 w-1 rounded-full"
              style={{ background: "var(--logo-dot)" }}
            />
          </div>
          <div className="flex flex-col leading-none gap-0.5">
            <span
              className="font-bold text-base tracking-tight"
              style={{ fontFamily: "var(--font-display)", color: "var(--brand-name-color)" }}
            >
              BroncoBoard
              <span style={{ color: "var(--brand-tld-color)" }}>.org</span>
            </span>
            <span
              className="text-[9px] font-semibold tracking-[0.12em] uppercase"
              style={{ color: "var(--fg-muted)" }}
            >
              Cal Poly Pomona
            </span>
          </div>
        </Link>

        {/* Nav actions */}
        <nav className="flex items-center gap-1">
          <Link
            href="/"
            className="text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-md hover:bg-muted transition-colors"
          >
            Browse
          </Link>
          <Link
            href="/about"
            className="text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-md hover:bg-muted transition-colors"
          >
            About
          </Link>
          <Link
            href="/submit"
            className="text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-md hover:bg-muted transition-colors"
          >
            Submit
          </Link>
          {user ? (
            <>
              {profile?.role === "admin" && (
                <Link
                  href="/admin"
                  className="text-sm text-muted-foreground hover:text-foreground px-3 py-2 rounded-md hover:bg-muted transition-colors"
                >
                  Admin
                </Link>
              )}
              <Link href={`/profile/${user.id}`} className="ml-1">
                <Avatar className="h-8 w-8">
                  <AvatarImage src={user.user_metadata?.avatar_url} />
                  <AvatarFallback className="text-xs font-semibold">
                    {user.email?.[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </Link>
              <SignOutButton />
            </>
          ) : (
            <SignInButton />
          )}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}
