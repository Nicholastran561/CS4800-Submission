"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setJoinsDisabled } from "@/app/profile/actions";

interface DisableJoinsButtonProps {
  serverId: string;
  joinsDisabled: boolean;
}

export function DisableJoinsButton({ serverId, joinsDisabled }: DisableJoinsButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try {
      await setJoinsDisabled(serverId, !joinsDisabled);
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleToggle}
      disabled={loading}
      className="text-sm text-muted-foreground underline hover:text-foreground disabled:opacity-50 transition-colors"
    >
      {loading ? "…" : joinsDisabled ? "Enable Joins" : "Disable Joins"}
    </button>
  );
}
