import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase-server";
import { createAdminClient } from "@/lib/supabase-admin";
import { AdminQueue } from "./admin-queue";
import { AllServersTable } from "./all-servers-table";
import { ReportsTable } from "./reports-table";
import { ActivityLog } from "./activity-log";
import { AnalyticsDashboard } from "./analytics";
import { UsersTable } from "./users-table";
import type { Server, Report } from "@/lib/types";
import type { ActivityEvent } from "./activity-log";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; logPage?: string; logType?: string; logRange?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) redirect("/");

  const { data: profile } = await supabase
    .from("users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (profile?.role !== "admin") redirect("/");

  const { tab, logPage: logPageParam, logType, logRange } = await searchParams;
  const activeTab = tab === "all" ? "all" : tab === "reports" ? "reports" : tab === "log" ? "log" : tab === "analytics" ? "analytics" : tab === "users" ? "users" : "pending";
  const logPage = Math.max(0, parseInt(logPageParam ?? "0", 10) || 0);
  const LOG_PAGE_SIZE = 50;
  const logOffset = logPage * LOG_PAGE_SIZE;

  const VALID_LOG_TYPES = [
    "submitted", "approved", "rejected", "reported", "joined", "left",
    "deleted", "transferred", "edited", "archived", "unarchived", "dismissed", "cpp_unlinked",
  ] as const;
  type LogType = typeof VALID_LOG_TYPES[number];
  const activeLogType: LogType | "all" = VALID_LOG_TYPES.includes(logType as LogType) ? (logType as LogType) : "all";

  const RANGE_DAYS: Record<string, number> = { today: 1, week: 7, month: 30 };
  const activeLogRange = logRange && RANGE_DAYS[logRange] ? logRange : "all";
  const rangeStart = activeLogRange !== "all"
    ? new Date(Date.now() - RANGE_DAYS[activeLogRange] * 86_400_000).toISOString()
    : null;

  const admin = createAdminClient();

  const [{ data: pendingServers }, { data: allServers }, { data: reports }, { data: allUsers }, logEvents] =
    await Promise.all([
      admin
        .from("servers")
        .select("*, submitter:users!submitted_by(id, display_name, email)")
        .eq("status", "pending")
        .order("submitted_at", { ascending: true }),
      activeTab === "all"
        ? admin
            .from("servers")
            .select("*")
            .in("status", ["approved", "rejected"])
            .order("submitted_at", { ascending: false })
        : { data: [] },
      activeTab === "reports"
        ? admin
            .from("reports")
            .select("*, server:servers(*), reporter:users!reported_by(*)")
            .order("created_at", { ascending: false })
        : { data: [] },
      activeTab === "users"
        ? admin
            .from("users")
            .select("id, email, display_name, avatar_url, cpp_email, cpp_email_verified, created_at")
            .order("created_at", { ascending: false })
        : { data: [] },
      activeTab === "log"
        ? (async (): Promise<{ events: ActivityEvent[]; hasNext: boolean }> => {
            const fetch = LOG_PAGE_SIZE + 1; // fetch one extra to detect next page
            const skip = (type: LogType) =>
              activeLogType !== "all" && activeLogType !== type;

            const applyRange = (q: any, col: string) =>
              rangeStart ? q.gte(col, rangeStart) : q;

            const NEW_TYPES: LogType[] = ["deleted", "transferred", "edited", "archived", "unarchived", "dismissed", "cpp_unlinked"];
            const skipNewTypes = NEW_TYPES.every((t) => skip(t));

            const [
              { data: submissions },
              { data: reviews },
              { data: reportRows },
              { data: joins },
              { data: logRows },
            ] = await Promise.all([
              skip("submitted") ? { data: [] } : applyRange(admin.from("servers").select("id, name, submitted_at, submitter:users!submitted_by(display_name)").order("submitted_at", { ascending: false }), "submitted_at").range(logOffset, logOffset + fetch - 1),
              (skip("approved") && skip("rejected")) ? { data: [] } : applyRange(admin.from("servers").select("id, name, status, reviewed_at, reviewer:users!reviewed_by(display_name)").not("reviewed_at", "is", null).in("status", activeLogType === "approved" ? ["approved"] : activeLogType === "rejected" ? ["rejected"] : ["approved", "rejected"]).order("reviewed_at", { ascending: false }), "reviewed_at").range(logOffset, logOffset + fetch - 1),
              skip("reported") ? { data: [] } : applyRange(admin.from("reports").select("id, created_at, server:servers(id, name), reporter:users!reported_by(display_name)").order("created_at", { ascending: false }), "created_at").range(logOffset, logOffset + fetch - 1),
              (skip("joined") && skip("left")) ? { data: [] } : applyRange(
                admin.from("member_events").select("id, event, created_at, server:servers(id, name), member:users!user_id(display_name)")
                  .in("event", activeLogType === "joined" ? ["joined"] : activeLogType === "left" ? ["left"] : ["joined", "left"])
                  .order("created_at", { ascending: false }),
                "created_at"
              ).range(logOffset, logOffset + fetch - 1),
              skipNewTypes ? { data: [] } : applyRange(
                admin.from("activity_log").select("id, type, created_at, metadata, actor:users!actor_id(display_name), server:servers!server_id(id, name)")
                  .in("type", activeLogType === "all" ? NEW_TYPES : NEW_TYPES.filter((t) => !skip(t)))
                  .order("created_at", { ascending: false }),
                "created_at"
              ).range(logOffset, logOffset + fetch - 1),
            ]);

            const all: ActivityEvent[] = [
              ...(submissions ?? []).map((s: any) => ({ id: `sub-${s.id}`, type: "submitted" as const, timestamp: s.submitted_at, actor: s.submitter?.display_name ?? null, serverName: s.name, serverId: s.id })),
              ...(reviews ?? []).map((s: any) => ({ id: `rev-${s.id}`, type: s.status as "approved" | "rejected", timestamp: s.reviewed_at, actor: s.reviewer?.display_name ?? null, serverName: s.name, serverId: s.id })),
              ...(reportRows ?? []).map((r: any) => ({ id: `rep-${r.id}`, type: "reported" as const, timestamp: r.created_at, actor: r.reporter?.display_name ?? null, serverName: r.server?.name ?? "Unknown server", serverId: r.server?.id ?? "" })),
              ...(joins ?? []).map((j: any) => ({ id: `me-${j.id}`, type: j.event as "joined" | "left", timestamp: j.created_at, actor: j.member?.display_name ?? null, serverName: j.server?.name ?? "Unknown server", serverId: j.server?.id ?? "" })),
              ...(logRows ?? []).map((r: any) => ({ id: `al-${r.id}`, type: r.type as LogType, timestamp: r.created_at, actor: r.actor?.display_name ?? null, serverName: r.server?.name ?? (r.metadata?.server_name as string) ?? "Unknown server", serverId: r.server?.id ?? null, metadata: r.metadata ?? {} })),
            ].sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

            return { events: all.slice(0, LOG_PAGE_SIZE), hasNext: all.length > LOG_PAGE_SIZE };
          })()
        : Promise.resolve({ events: [] as ActivityEvent[], hasNext: false }),
    ]);

  const pendingCount = pendingServers?.length ?? 0;
  const reportCount =
    activeTab === "reports"
      ? (reports?.length ?? 0)
      : await admin
          .from("reports")
          .select("id", { count: "exact", head: true })
          .then(({ count }) => count ?? 0);

  const analytics = activeTab === "analytics"
    ? await (async () => {
        const [
          { count: approvedCount },
          { count: rejectedCount },
          { count: userCount },
          { data: memberRows },
          { data: allApproved },
          { data: recentUsers },
        ] = await Promise.all([
          admin.from("servers").select("id", { count: "exact", head: true }).eq("status", "approved"),
          admin.from("servers").select("id", { count: "exact", head: true }).eq("status", "rejected"),
          admin.from("users").select("id", { count: "exact", head: true }),
          admin.from("server_members").select("server_id"),
          admin.from("servers").select("id, name, server_type, department").eq("status", "approved"),
          admin.from("users").select("id, display_name, email, avatar_url, created_at").order("created_at", { ascending: false }).limit(10),
        ]);

        const joinMap = new Map<string, number>();
        for (const r of memberRows ?? []) {
          joinMap.set(r.server_id, (joinMap.get(r.server_id) ?? 0) + 1);
        }

        const approved = approvedCount ?? 0;
        const rejected = rejectedCount ?? 0;
        const reviewed = approved + rejected;

        const topServers = (allApproved ?? [])
          .map((s: any) => ({ id: s.id, name: s.name, joins: joinMap.get(s.id) ?? 0 }))
          .filter((s: any) => s.joins > 0)
          .sort((a: any, b: any) => b.joins - a.joins)
          .slice(0, 5);

        const deadServers = (allApproved ?? [])
          .filter((s: any) => !joinMap.has(s.id))
          .map((s: any) => ({ id: s.id, name: s.name }));

        const deptMap = new Map<string, number>();
        for (const s of allApproved ?? []) {
          if ((s as any).server_type === "class" && (s as any).department) {
            const dept = (s as any).department as string;
            deptMap.set(dept, (deptMap.get(dept) ?? 0) + 1);
          }
        }
        const classCoverage = [...deptMap.entries()]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([dept, count]) => ({ dept, count }));

        return {
          approvedCount: approved,
          rejectedCount: rejected,
          userCount: userCount ?? 0,
          totalJoins: memberRows?.length ?? 0,
          pendingCount,
          approvalRate: reviewed > 0 ? (approved / reviewed) * 100 : 0,
          topServers,
          deadServers,
          recentUsers: (recentUsers ?? []).map((u: any) => ({
            id: u.id as string,
            displayName: (u.display_name ?? u.email ?? null) as string | null,
            avatarUrl: (u.avatar_url ?? null) as string | null,
            createdAt: (u.created_at ?? null) as string | null,
          })),
          classCoverage,
        };
      })()
    : null;

  return (
    <main className="flex-1 max-w-3xl mx-auto w-full px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Admin Dashboard</h1>
      </div>

      {/* Tabs */}
      <div className="flex gap-1 border-b mb-6">
        <Link
          href="/admin"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "pending"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Pending
          {pendingCount > 0 && (
            <span className="ml-2 text-xs bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200 px-1.5 py-0.5 rounded-full">
              {pendingCount}
            </span>
          )}
        </Link>
        <Link
          href="/admin?tab=all"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "all"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          All Servers
        </Link>
        <Link
          href="/admin?tab=reports"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "reports"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Reports
          {reportCount > 0 && (
            <span className="ml-2 text-xs bg-red-100 text-red-800 dark:bg-red-900 dark:text-red-200 px-1.5 py-0.5 rounded-full">
              {reportCount}
            </span>
          )}
        </Link>
        <Link
          href="/admin?tab=log"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "log"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Log
        </Link>
        <Link
          href="/admin?tab=analytics"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "analytics"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Analytics
        </Link>
        <Link
          href="/admin?tab=users"
          className={`px-4 py-2 text-sm font-medium border-b-2 -mb-px transition-colors ${
            activeTab === "users"
              ? "border-foreground text-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          }`}
        >
          Users
        </Link>
      </div>

      {activeTab === "pending" && (
        <>
          <p className="text-muted-foreground text-sm mb-4">
            {pendingCount} pending{" "}
            {pendingCount === 1 ? "submission" : "submissions"}
          </p>
          <AdminQueue servers={(pendingServers as Server[]) || []} />
        </>
      )}

      {activeTab === "all" && (
        <>
          <p className="text-muted-foreground text-sm mb-4">
            {allServers?.length ?? 0} approved or rejected{" "}
            {allServers?.length === 1 ? "server" : "servers"}
          </p>
          <AllServersTable servers={(allServers as Server[]) || []} />
        </>
      )}

      {activeTab === "reports" && (
        <>
          <p className="text-muted-foreground text-sm mb-4">
            {reports?.length ?? 0}{" "}
            {reports?.length === 1 ? "report" : "reports"}
          </p>
          <ReportsTable reports={(reports as Report[]) || []} />
        </>
      )}

      {activeTab === "log" && (() => {
        const logBase = `/admin?tab=log${activeLogType !== "all" ? `&logType=${activeLogType}` : ""}${activeLogRange !== "all" ? `&logRange=${activeLogRange}` : ""}`;
        const typeChips = [
          "all", "submitted", "approved", "rejected", "reported", "joined", "left",
          "deleted", "transferred", "edited", "archived", "unarchived", "dismissed", "cpp_unlinked",
        ] as const;
        const chipLabel = (t: string) =>
          t === "cpp_unlinked" ? "CPP unlinked" : t.charAt(0).toUpperCase() + t.slice(1);
        const rangeChips = [
          { value: "all", label: "All time" },
          { value: "today", label: "Today" },
          { value: "week", label: "This week" },
          { value: "month", label: "This month" },
        ];
        return (
          <>
            {/* Type filter */}
            <div className="flex flex-wrap gap-1.5 mb-3">
              {typeChips.map((t) => (
                <Link
                  key={t}
                  href={`/admin?tab=log${t !== "all" ? `&logType=${t}` : ""}${activeLogRange !== "all" ? `&logRange=${activeLogRange}` : ""}`}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    activeLogType === t
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {chipLabel(t)}
                </Link>
              ))}
            </div>
            {/* Date range filter */}
            <div className="flex flex-wrap gap-1.5 mb-4">
              {rangeChips.map(({ value, label }) => (
                <Link
                  key={value}
                  href={`/admin?tab=log${activeLogType !== "all" ? `&logType=${activeLogType}` : ""}${value !== "all" ? `&logRange=${value}` : ""}`}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors ${
                    activeLogRange === value
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {label}
                </Link>
              ))}
            </div>
            <p className="text-muted-foreground text-sm mb-4">
              Page {logPage + 1}
            </p>
            <ActivityLog events={logEvents.events} />
            <div className="flex items-center justify-between mt-6 pt-4 border-t">
              {logPage > 0 ? (
                <Link href={`${logBase}&logPage=${logPage - 1}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  ← Newer
                </Link>
              ) : <span />}
              {logEvents.hasNext && (
                <Link href={`${logBase}&logPage=${logPage + 1}`} className="text-sm text-muted-foreground hover:text-foreground transition-colors">
                  Older →
                </Link>
              )}
            </div>
          </>
        );
      })()}

      {activeTab === "analytics" && analytics && (
        <AnalyticsDashboard data={analytics} />
      )}

      {activeTab === "users" && (
        <>
          <p className="text-muted-foreground text-sm mb-4">
            {allUsers?.length ?? 0} {allUsers?.length === 1 ? "user" : "users"}
          </p>
          <UsersTable users={(allUsers as any) || []} />
        </>
      )}
    </main>
  );
}
