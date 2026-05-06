"use client";

import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";

export function SignInButton() {
  const handleSignIn = async () => {
    const path = window.location.pathname + window.location.search;
    if (path !== "/") {
      document.cookie = `auth_return_to=${encodeURIComponent(path)}; path=/; max-age=300; SameSite=Lax`;
    }
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    });
  };

  return (
    <Button onClick={handleSignIn} size="sm">
      Sign in with Google
    </Button>
  );
}

export function SignOutButton() {
  const handleSignOut = async () => {
    const supabase = createClient();
    await supabase.auth.signOut();
    window.location.href = "/";
  };

  return (
    <Button onClick={handleSignOut} variant="ghost" size="sm">
      Sign out
    </Button>
  );
}
