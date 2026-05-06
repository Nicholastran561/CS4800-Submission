"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Users, Loader2, AlertCircle } from "lucide-react";
import { updateServer, transferServerOwnershipSelf } from "@/app/profile/actions";
import type { Server, Semester } from "@/lib/types";

const CPP_DEPARTMENTS = [
  "ABM", "ACC", "AG", "AGS", "AH", "AHS", "AMM", "ANT", "ARC", "ARO",
  "AST", "BIO", "BUS", "CE", "CHE", "CHM", "CHN", "CIS", "COM", "CRM",
  "CS", "DAN", "EC", "EBZ", "ECI", "ECE", "ECS", "EDL", "EDU", "EGR",
  "EMM", "EMT", "ENG", "ENV", "ERA", "ETE", "FRE", "FRL", "FST", "GEO",
  "GER", "GSC", "HRT", "HST", "IBM", "IE", "IGE", "IME", "KIN", "LA",
  "LS", "MAE", "MAT", "ME", "MFE", "MHR", "MSL", "MU", "NTR", "PHL",
  "PHY", "PLS", "PSY", "RS", "SCI", "SE", "SOC", "SPN", "STA", "STS",
  "SW", "TH", "TOM", "URP", "VCD",
].sort();

const CATEGORIES = ["academics", "clubs", "housing", "misc", "social"] as const;

function extractInviteCode(input: string): string {
  const match = input.match(/discord\.(?:gg|com\/invite)\/([a-zA-Z0-9-]+)/);
  return match ? match[1] : input.trim();
}

interface DiscordPreview {
  guild_id: string;
  name: string;
  description: string | null;
  member_count: number;
  icon_url: string | null;
}

export function EditForm({
  server,
  semesters,
  isOwner,
}: {
  server: Server;
  semesters: Semester[];
  isOwner: boolean;
}) {
  const router = useRouter();

  const [inviteInput, setInviteInput] = useState(server.invite_link);
  const [preview, setPreview] = useState<DiscordPreview | null>(null);
  const [fetchState, setFetchState] = useState<"idle" | "loading" | "error">("idle");
  const [fetchError, setFetchError] = useState("");

  const [description, setDescription] = useState(server.description || "");
  const [category, setCategory] = useState(server.category || "");
  const [tags, setTags] = useState(server.tags?.join(", ") || "");
  const [department, setDepartment] = useState(server.department || "");
  const [courseNumber, setCourseNumber] = useState(server.course_number || "");
  const [section, setSection] = useState(server.section || "");
  const [semester, setSemester] = useState(server.semester || "");

  const [saveState, setSaveState] = useState<"idle" | "loading" | "error">("idle");
  const [saveError, setSaveError] = useState("");

  const [transferEmail, setTransferEmail] = useState("");
  const [transferConfirming, setTransferConfirming] = useState(false);
  const [transferLoading, setTransferLoading] = useState(false);
  const [transferError, setTransferError] = useState("");

  const inviteChanged = inviteInput.trim() !== server.invite_link;
  const needsFetch = inviteChanged && !preview;
  const willRequeue = inviteChanged || server.status === "rejected";

  async function handleFetch() {
    const code = extractInviteCode(inviteInput);
    if (!code) return;
    setFetchState("loading");
    setFetchError("");
    setPreview(null);
    try {
      const res = await fetch(`/api/py/discord/invite/${code}`);
      if (!res.ok) {
        const err = await res.json();
        setFetchError(err.detail || "Could not fetch invite. Check the link and try again.");
        setFetchState("error");
        return;
      }
      const data: DiscordPreview = await res.json();
      setPreview(data);
      setFetchState("idle");
    } catch {
      setFetchError("Network error.");
      setFetchState("error");
    }
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (needsFetch) return;
    setSaveState("loading");
    setSaveError("");
    const tagsArray = tags ? tags.split(",").map((t) => t.trim()).filter(Boolean) : null;
    try {
      await updateServer(server.id, {
        inviteLink: inviteInput.trim(),
        description: description || null,
        category: category || null,
        tags: tagsArray,
        department: department || null,
        courseNumber: courseNumber || null,
        section: section || null,
        semester: semester || null,
        ...(preview
          ? {
              name: preview.name,
              iconUrl: preview.icon_url,
              memberCount: preview.member_count,
              discordServerId: preview.guild_id,
            }
          : {}),
      });
      router.push(`/servers/${server.id}`);
    } catch (e) {
      setSaveError(e instanceof Error ? e.message : "Failed to save");
      setSaveState("error");
    }
  }

  async function handleTransfer() {
    setTransferLoading(true);
    setTransferError("");
    try {
      await transferServerOwnershipSelf(server.id, transferEmail);
      router.push(`/servers/${server.id}`);
    } catch (e) {
      setTransferError(e instanceof Error ? e.message : "Transfer failed");
      setTransferLoading(false);
      setTransferConfirming(false);
    }
  }

  return (
    <>
      <form onSubmit={handleSave} className="space-y-5">
        {willRequeue && (
          <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-3 flex items-start gap-2 text-sm text-yellow-700 dark:text-yellow-400">
            <AlertCircle className="h-4 w-4 mt-0.5 shrink-0" />
            <span>
              {server.status === "rejected"
                ? "Saving will re-submit this server for admin review."
                : "Changing the invite link will re-submit this server for admin review."}
            </span>
          </div>
        )}

        {/* Invite link */}
        <div className="space-y-2">
          <Label>Invite Link</Label>
          <div className="flex gap-2">
            <Input
              value={inviteInput}
              onChange={(e) => {
                setInviteInput(e.target.value);
                setPreview(null);
                setFetchError("");
              }}
              placeholder="https://discord.gg/..."
              className="flex-1"
            />
            <Button
              type="button"
              variant="outline"
              onClick={handleFetch}
              disabled={!inviteInput.trim() || fetchState === "loading" || !inviteChanged}
            >
              {fetchState === "loading" ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                "Refresh"
              )}
            </Button>
          </div>
          {fetchError && <p className="text-sm text-destructive">{fetchError}</p>}
          {needsFetch && (
            <p className="text-sm text-muted-foreground flex items-center gap-1.5">
              <AlertCircle className="h-4 w-4 text-yellow-500 shrink-0" />
              Click Refresh to verify the new invite link before saving.
            </p>
          )}
        </div>

        {/* New Discord preview */}
        {preview && (
          <div className="rounded-lg border p-4 flex items-center gap-4 bg-muted/30">
            {preview.icon_url ? (
              <Image
                src={preview.icon_url}
                alt={preview.name}
                width={48}
                height={48}
                className="rounded-full shrink-0"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold shrink-0">
                {preview.name?.[0] || "?"}
              </div>
            )}
            <div className="flex-1 min-w-0">
              <p className="font-semibold">{preview.name}</p>
              <p className="text-sm text-muted-foreground flex items-center gap-1">
                <Users className="h-3 w-3" />
                {preview.member_count?.toLocaleString()} members
              </p>
            </div>
            <Badge variant="secondary" className="text-yellow-600 dark:text-yellow-400 shrink-0">
              Re-approval needed
            </Badge>
          </div>
        )}

        {/* Description */}
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={3}
          />
        </div>

        {/* Community fields */}
        {server.server_type === "community" && (
          <>
            <div className="space-y-2">
              <Label>Category</Label>
              <Select value={category} onValueChange={(v) => setCategory(v ?? "")}>
                <SelectTrigger className="w-full gap-1.5">
                  <span className="text-muted-foreground shrink-0">Category:</span>
                  <SelectValue placeholder="Select" />
                </SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c} className="capitalize">
                      {c}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="tags">
                Tags{" "}
                <span className="text-muted-foreground text-xs">(comma-separated)</span>
              </Label>
              <Input
                id="tags"
                value={tags}
                onChange={(e) => setTags(e.target.value)}
                placeholder="e.g. tutoring, study group, cs"
              />
            </div>
          </>
        )}

        {/* Class fields */}
        {server.server_type === "class" && (
          <>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Department</Label>
                <Select value={department} onValueChange={(v) => setDepartment(v ?? "")}>
                  <SelectTrigger className="w-full gap-1.5">
                    <span className="text-muted-foreground shrink-0">Dept:</span>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {CPP_DEPARTMENTS.map((d) => (
                      <SelectItem key={d} value={d}>
                        {d}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="course">Course Number</Label>
                <Input
                  id="course"
                  value={courseNumber}
                  inputMode="numeric"
                  onChange={(e) =>
                    setCourseNumber(e.target.value.replace(/\D/g, "").slice(0, 4))
                  }
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="section">Section</Label>
                <Input
                  id="section"
                  value={section}
                  inputMode="numeric"
                  onChange={(e) =>
                    setSection(e.target.value.replace(/\D/g, "").slice(0, 2))
                  }
                  onBlur={() => {
                    if (section.trim()) setSection(section.trim().padStart(2, "0"));
                  }}
                />
              </div>
              <div className="space-y-2">
                <Label>Semester</Label>
                <Select value={semester} onValueChange={(v) => setSemester(v ?? "")}>
                  <SelectTrigger className="w-full gap-1.5">
                    <span className="text-muted-foreground shrink-0">Semester:</span>
                    <SelectValue placeholder="Select" />
                  </SelectTrigger>
                  <SelectContent>
                    {semesters.map((s) => (
                      <SelectItem key={s.id} value={s.name}>
                        {s.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
          </>
        )}

        {saveError && <p className="text-sm text-destructive">{saveError}</p>}

        <Button
          type="submit"
          disabled={saveState === "loading" || needsFetch}
          className="w-full"
        >
          {saveState === "loading" ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin mr-2" />
              Saving…
            </>
          ) : (
            "Save Changes"
          )}
        </Button>
      </form>

      {isOwner && (
        <>
          <Separator />
          <div className="space-y-3">
            <div>
              <h2 className="text-lg font-semibold">Transfer Ownership</h2>
              <p className="text-muted-foreground text-sm mt-1">
                Hand this server to another BroncoBoard user. You will lose edit access immediately.
              </p>
            </div>
            {!transferConfirming ? (
              <div className="flex gap-2">
                <Input
                  value={transferEmail}
                  onChange={(e) => setTransferEmail(e.target.value)}
                  placeholder="new-owner@email.com"
                  className="flex-1"
                />
                <Button
                  variant="outline"
                  onClick={() => {
                    if (transferEmail.trim()) setTransferConfirming(true);
                  }}
                  disabled={!transferEmail.trim()}
                >
                  Transfer
                </Button>
              </div>
            ) : (
              <div className="rounded-lg border p-4 space-y-3">
                <p className="text-sm">
                  Transfer ownership to <strong>{transferEmail}</strong>? This cannot be undone by you — only an admin can reverse it.
                </p>
                {transferError && (
                  <p className="text-sm text-destructive">{transferError}</p>
                )}
                <div className="flex gap-2">
                  <Button
                    variant="destructive"
                    onClick={handleTransfer}
                    disabled={transferLoading}
                  >
                    {transferLoading ? "Transferring…" : "Confirm Transfer"}
                  </Button>
                  <Button
                    variant="ghost"
                    onClick={() => {
                      setTransferConfirming(false);
                      setTransferError("");
                    }}
                    disabled={transferLoading}
                  >
                    Cancel
                  </Button>
                </div>
              </div>
            )}
          </div>
        </>
      )}
    </>
  );
}
