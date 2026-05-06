"use client";

import { createClient } from "@/lib/supabase";

export function SignInPrompt() {
  const handleSignIn = async () => {
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=/submit`,
      },
    });
  };

  return (
    <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
      <p className="text-muted-foreground">You need to be signed in to submit a server.</p>
      <button
        onClick={handleSignIn}
        className="inline-flex items-center gap-2 rounded-md px-4 py-2 text-sm font-medium transition-colors"
        style={{
          background: "var(--primary)",
          color: "var(--primary-foreground)",
        }}
      >
        Sign in with Google
      </button>
    </div>
  );
}
