"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check } from "lucide-react";
import { Button } from "./ui/button";
import { createClient } from "@/lib/supabase";
import { joinServer, leaveServer } from "@/app/profile/actions";
import { CppVerifyDialog } from "./cpp-verify-dialog";

interface JoinButtonProps {
  serverId: string;
  inviteLink?: string;
  initialJoined: boolean;
  userId: string | null;
  cppVerified?: boolean;
  joinsDisabled?: boolean;
  size?: "sm" | "default";
}

export function JoinButton({
  serverId,
  inviteLink,
  initialJoined,
  userId,
  cppVerified = false,
  joinsDisabled = false,
  size = "default",
}: JoinButtonProps) {
  const router = useRouter();
  const [joined, setJoined] = useState(initialJoined);
  const [resolvedInviteLink, setResolvedInviteLink] = useState(inviteLink);
  const [loading, setLoading] = useState(false);
  const [isVerified, setIsVerified] = useState(cppVerified);
  const [showVerifyDialog, setShowVerifyDialog] = useState(false);
  const [showSignInPrompt, setShowSignInPrompt] = useState(false);

  async function signIn() {
    const path = window.location.pathname + window.location.search;
    document.cookie = `auth_return_to=${encodeURIComponent(path)}; path=/; max-age=300; SameSite=Lax`;
    const supabase = createClient();
    await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback`,
      },
    });
  }

  async function proceedWithJoin() {
    if (!joined) {
      setLoading(true);
      try {
        const { inviteLink: link } = await joinServer(serverId);
        setJoined(true);
        setResolvedInviteLink(link);
      } finally {
        setLoading(false);
      }
    }
  }

  async function handleJoin() {
    if (!userId) {
      setShowSignInPrompt(true);
      return;
    }
    if (!isVerified) {
      setShowVerifyDialog(true);
      return;
    }
    await proceedWithJoin();
  }

  async function handleLeave(e: React.MouseEvent) {
    e.stopPropagation();
    if (!userId) return;
    setLoading(true);
    try {
      await leaveServer(serverId);
      setJoined(false);
    } finally {
      setLoading(false);
    }
  }

  async function handleVerified() {
    setIsVerified(true);
    setShowVerifyDialog(false);
    await proceedWithJoin();
    router.refresh();
  }

  if (showSignInPrompt) {
    return (
      <div className="rounded-lg border p-4 space-y-3 text-sm">
        <p className="font-medium">Sign in to join servers</p>
        <p className="text-muted-foreground text-xs">
          BroncoBoard requires a Google account and a verified CPP email to join servers.
        </p>
        <div className="flex items-center gap-2">
          <Button size="sm" onClick={signIn}>
            Continue with Google
          </Button>
          <button
            onClick={() => setShowSignInPrompt(false)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <CppVerifyDialog
        open={showVerifyDialog}
        onOpenChange={setShowVerifyDialog}
        onSuccess={handleVerified}
      />
      {joined && userId ? (
        <div className="flex items-center gap-1">
          <Button
            size={size}
            variant="secondary"
            onClick={() => resolvedInviteLink && window.open(resolvedInviteLink, "_blank", "noopener,noreferrer")}
            disabled={!resolvedInviteLink}
          >
            <Check className="h-3 w-3 mr-1" />
            {size === "sm" ? "Member" : "Member — Visit"}
          </Button>
          <Button
            size="sm"
            variant="ghost"
            onClick={handleLeave}
            disabled={loading}
            className="text-xs text-muted-foreground h-7 px-2"
          >
            Leave community
          </Button>
        </div>
      ) : joinsDisabled ? (
        <Button size={size} disabled>
          Joins Disabled
        </Button>
      ) : (
        <Button
          size={size}
          onClick={handleJoin}
          disabled={loading}
        >
          {!userId ? "Sign in to Join" : !isVerified ? "Verify to Join" : "Join"}
        </Button>
      )}
    </>
  );
}
