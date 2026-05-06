"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Trash2 } from "lucide-react";
import { Button } from "./ui/button";
import { deleteOwnServer } from "@/app/profile/actions";

export function DeleteOwnServerButton({ serverId }: { serverId: string }) {
  const router = useRouter();
  const [confirming, setConfirming] = useState(false);
  const [loading, setLoading] = useState(false);

  if (confirming) {
    return (
      <div className="flex items-center gap-2">
        <span className="text-sm text-muted-foreground">Delete this server?</span>
        <Button
          size="sm"
          variant="destructive"
          disabled={loading}
          onClick={async () => {
            setLoading(true);
            await deleteOwnServer(serverId);
            router.push("/");
          }}
        >
          {loading ? "Deleting…" : "Confirm"}
        </Button>
        <Button
          size="sm"
          variant="ghost"
          onClick={() => setConfirming(false)}
          disabled={loading}
        >
          Cancel
        </Button>
      </div>
    );
  }

  return (
    <Button
      size="sm"
      variant="ghost"
      onClick={() => setConfirming(true)}
      className="text-destructive gap-1"
    >
      <Trash2 className="h-4 w-4" />
      Delete
    </Button>
  );
}
