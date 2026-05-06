"use client";

import { useState } from "react";
import Image from "next/image";
import { createClient } from "@/lib/supabase";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Users, Loader2, CheckCircle, AlertCircle } from "lucide-react";
import type { Semester } from "@/lib/types";
import { checkDuplicateServer } from "./actions";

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

const CATEGORIES = [
  "academics",
  "clubs",
  "housing",
  "misc",
  "social",
] as const;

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

interface DuplicateServer {
  id: string;
  name: string;
  icon_url: string | null;
  status: string;
}

export function SubmitForm({
  userId,
  semesters,
}: {
  userId: string;
  semesters: Semester[];
}) {
  const [inviteInput, setInviteInput] = useState("");
  const [fetchState, setFetchState] = useState<"idle" | "loading" | "error">(
    "idle"
  );
  const [fetchError, setFetchError] = useState("");
  const [preview, setPreview] = useState<DiscordPreview | null>(null);
  const [duplicate, setDuplicate] = useState<DuplicateServer | null>(null);

  const [serverType, setServerType] = useState<"community" | "class">(
    "community"
  );
  const [category, setCategory] = useState("");
  const [tags, setTags] = useState("");
  const [description, setDescription] = useState("");
  const [department, setDepartment] = useState("");
  const [courseNumber, setCourseNumber] = useState("");
  const [section, setSection] = useState("");
  const [semester, setSemester] = useState("");

  const [submitState, setSubmitState] = useState<
    "idle" | "loading" | "success" | "error"
  >("idle");
  const [submitError, setSubmitError] = useState("");

  async function handleFetch() {
    const code = extractInviteCode(inviteInput);
    if (!code) return;
    setFetchState("loading");
    setFetchError("");
    setPreview(null);
    setDuplicate(null);
    try {
      const res = await fetch(`/api/py/discord/invite/${code}`);
      if (!res.ok) {
        const err = await res.json();
        setFetchError(
          err.detail || "Could not fetch invite. Check the link and try again."
        );
        setFetchState("error");
        return;
      }
      const data: DiscordPreview = await res.json();

      const existing = await checkDuplicateServer(data.guild_id);
      if (existing) {
        setDuplicate(existing);
        setFetchState("idle");
        return;
      }

      setPreview(data);
      setDescription(data.description || "");
      setFetchState("idle");
    } catch {
      setFetchError("Network error. Is the API server running?");
      setFetchState("error");
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!preview) return;

    if (serverType === "class") {
      if (!department || !courseNumber || !section || !semester) {
        setSubmitError(
          "Please fill in department, course number, section, and semester."
        );
        return;
      }
    }

    setSubmitState("loading");
    setSubmitError("");

    const inviteCode = extractInviteCode(inviteInput);
    const inviteLink = `https://discord.gg/${inviteCode}`;

    const record: Record<string, unknown> = {
      name: preview.name,
      description: description || null,
      invite_link: inviteLink,
      discord_server_id: preview.guild_id,
      icon_url: preview.icon_url,
      member_count: preview.member_count,
      status: "pending",
      server_type: serverType,
      submitted_by: userId,
    };

    if (serverType === "community") {
      record.category = category || null;
      const parsedTags = tags
        ? tags.split(",").map((t) => t.trim()).filter(Boolean)
        : null;
      if (parsedTags) {
        if (parsedTags.length > 10) {
          setSubmitError("Too many tags — maximum 10 allowed.");
          setSubmitState("idle");
          return;
        }
        const longTag = parsedTags.find((t) => t.length > 30);
        if (longTag) {
          setSubmitError(`Tag "${longTag}" is too long — maximum 30 characters per tag.`);
          setSubmitState("idle");
          return;
        }
      }
      record.tags = parsedTags;
    } else {
      record.department = department;
      record.course_number = courseNumber;
      record.section = section;
      record.semester = semester;
    }

    const supabase = createClient();
    const { data: inserted, error } = await supabase
      .from("servers")
      .insert(record)
      .select("id")
      .single();

    if (error) {
      setSubmitError(error.message);
      setSubmitState("error");
      return;
    }

    // Auto-join the submitter as a member
    if (inserted?.id) {
      await supabase.from("server_members").insert({ user_id: userId, server_id: inserted.id });
      await supabase.from("member_events").insert({ user_id: userId, server_id: inserted.id, event: "joined" });
    }

    setSubmitState("success");
  }

  if (submitState === "success") {
    return (
      <div className="flex flex-col items-center justify-center py-20 gap-4 text-center">
        <CheckCircle className="h-12 w-12 text-green-500" />
        <h2 className="text-xl font-semibold">Server submitted!</h2>
        <p className="text-muted-foreground">
          Your submission is pending review. An admin will approve it shortly.
        </p>
        <Button
          variant="outline"
          onClick={() => {
            setSubmitState("idle");
            setPreview(null);
            setInviteInput("");
            setDescription("");
            setCategory("");
            setTags("");
            setDepartment("");
            setCourseNumber("");
            setSection("");
            setSemester("");
          }}
        >
          Submit another
        </Button>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Invite link */}
      <div className="space-y-2">
        <Label htmlFor="invite">Discord Invite Link</Label>
        <div className="flex gap-2">
          <Input
            id="invite"
            placeholder="https://discord.gg/abc123  or just the code"
            value={inviteInput}
            onChange={(e) => {
              setInviteInput(e.target.value);
              setPreview(null);
              setDuplicate(null);
              setFetchError("");
            }}
            className="flex-1"
          />
          <Button
            type="button"
            variant="outline"
            onClick={handleFetch}
            disabled={!inviteInput.trim() || fetchState === "loading"}
          >
            {fetchState === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              "Fetch"
            )}
          </Button>
        </div>
        {fetchError && (
          <p className="text-sm text-destructive">{fetchError}</p>
        )}
        <p className="text-xs text-muted-foreground">
          Tip: use a limited-use or regularly-rotated invite link. BroncoBoard shares it only with verified CPP students, but verified students could still forward it to others.
        </p>
      </div>

      {/* Duplicate notice */}
      {duplicate && (
        <div className="rounded-lg border border-yellow-500/30 bg-yellow-500/5 p-4 space-y-3">
          <div className="flex items-center gap-2 text-yellow-600 dark:text-yellow-400">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <p className="text-sm font-medium">
              This server is already in BroncoBoard
              {duplicate.status === "pending" && " (pending review)"}
              {duplicate.status === "rejected" && " (previously rejected)"}
            </p>
          </div>
          <div className="flex items-center gap-3">
            {duplicate.icon_url ? (
              <Image
                src={duplicate.icon_url}
                alt={duplicate.name}
                width={40}
                height={40}
                className="rounded-full shrink-0"
              />
            ) : (
              <div className="h-10 w-10 rounded-full bg-muted flex items-center justify-center text-sm font-bold shrink-0">
                {duplicate.name?.[0] || "?"}
              </div>
            )}
            <span className="font-medium">{duplicate.name}</span>
            {duplicate.status === "approved" && (
              <a
                href={`/servers/${duplicate.id}`}
                className="ml-auto text-sm text-primary underline underline-offset-2 shrink-0"
              >
                View server →
              </a>
            )}
          </div>
        </div>
      )}

      {/* Preview */}
      {preview && (
        <div className="rounded-lg border p-4 flex items-center gap-4 bg-muted/30">
          {preview.icon_url ? (
            <Image
              src={preview.icon_url}
              alt={preview.name}
              width={56}
              height={56}
              className="rounded-full shrink-0"
            />
          ) : (
            <div className="h-14 w-14 rounded-full bg-muted flex items-center justify-center text-xl font-bold shrink-0">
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
          <Badge variant="secondary" className="text-green-600 shrink-0">
            Found
          </Badge>
        </div>
      )}

      {/* Rest of form — only after fetch */}
      {preview && (
        <>
          {/* Description */}
          <div className="space-y-2">
            <Label htmlFor="description">Description</Label>
            <Textarea
              id="description"
              placeholder="What's this server about?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
            />
          </div>

          {/* Server type toggle */}
          <div className="space-y-2">
            <Label>Server Type</Label>
            <div className="flex gap-2">
              <Button
                type="button"
                variant={serverType === "community" ? "default" : "outline"}
                onClick={() => setServerType("community")}
                className="flex-1"
              >
                Community
              </Button>
              <Button
                type="button"
                variant={serverType === "class" ? "default" : "outline"}
                onClick={() => setServerType("class")}
                className="flex-1"
              >
                Class
              </Button>
            </div>
          </div>

          {/* Community fields */}
          {serverType === "community" && (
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
                  <span className="text-muted-foreground text-xs">
                    (optional, comma-separated)
                  </span>
                </Label>
                <Input
                  id="tags"
                  placeholder="e.g. tutoring, study group, cs"
                  value={tags}
                  onChange={(e) => setTags(e.target.value)}
                />
              </div>
            </>
          )}

          {/* Class fields */}
          {serverType === "class" && (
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
                    placeholder="e.g. 3560"
                    value={courseNumber}
                    inputMode="numeric"
                    onChange={(e) => setCourseNumber(e.target.value.replace(/\D/g, "").slice(0, 4))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="section">Section</Label>
                  <Input
                    id="section"
                    placeholder="e.g. 01"
                    value={section}
                    inputMode="numeric"
                    onChange={(e) => setSection(e.target.value.replace(/\D/g, "").slice(0, 2))}
                    onBlur={() => {
                      const n = section.trim();
                      if (n) setSection(n.padStart(2, "0"));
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

          {submitError && (
            <p className="text-sm text-destructive">{submitError}</p>
          )}

          <Button
            type="submit"
            className="w-full"
            disabled={submitState === "loading"}
          >
            {submitState === "loading" ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Submitting...
              </>
            ) : (
              "Submit for Review"
            )}
          </Button>
        </>
      )}
    </form>
  );
}
