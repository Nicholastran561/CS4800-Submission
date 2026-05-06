"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { setServerArchived } from "@/app/profile/actions";

interface ArchiveServerButtonProps {
  serverId: string;
  isArchived: boolean;
}

export function ArchiveServerButton({ serverId, isArchived }: ArchiveServerButtonProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleToggle() {
    setLoading(true);
    try {
      await setServerArchived(serverId, !isArchived);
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
      {loading ? "…" : isArchived ? "Unarchive" : "Archive"}
    </button>
  );
}
