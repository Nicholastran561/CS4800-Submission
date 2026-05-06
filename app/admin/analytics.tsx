import Link from "next/link";
import Image from "next/image";

interface AnalyticsData {
  approvedCount: number;
  rejectedCount: number;
  userCount: number;
  totalJoins: number;
  pendingCount: number;
  approvalRate: number;
  topServers: { id: string; name: string; joins: number }[];
  deadServers: { id: string; name: string }[];
  classCoverage: { dept: string; count: number }[];
  recentUsers: { id: string; displayName: string | null; avatarUrl: string | null; createdAt: string | null }[];
}

export function AnalyticsDashboard({ data }: { data: AnalyticsData }) {
  const {
    approvedCount, rejectedCount, userCount, totalJoins,
    pendingCount, approvalRate, topServers, deadServers, classCoverage, recentUsers,
  } = data;

  return (
    <div className="space-y-8">
      {/* Summary cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[
          { label: "Approved Servers", value: approvedCount },
          { label: "Total Users", value: userCount },
          { label: "Total Joins", value: totalJoins },
          { label: "Pending Review", value: pendingCount },
        ].map(({ label, value }) => (
          <div key={label} className="rounded-lg border p-4">
            <p className="text-2xl font-bold tabular-nums">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      {/* Registered users */}
      <div>
        <h2 className="text-sm font-semibold mb-3">
          Recent Registrations
          <span className="ml-2 text-xs text-muted-foreground font-normal">{userCount} total</span>
        </h2>
        {recentUsers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No users yet.</p>
        ) : (
          <div className="rounded-lg border divide-y">
            {recentUsers.map((u) => (
              <div key={u.id} className="flex items-center gap-3 px-4 py-2.5">
                {u.avatarUrl ? (
                  <Image
                    src={u.avatarUrl}
                    alt={u.displayName ?? "User"}
                    width={28}
                    height={28}
                    className="rounded-full shrink-0"
                  />
                ) : (
                  <div className="h-7 w-7 rounded-full bg-muted flex items-center justify-center text-xs font-semibold shrink-0">
                    {(u.displayName ?? "?")[0].toUpperCase()}
                  </div>
                )}
                <Link href={`/profile/${u.id}`} className="text-sm font-medium flex-1 hover:underline truncate">
                  {u.displayName ?? "Anonymous"}
                </Link>
                <span
                  className="text-xs text-muted-foreground shrink-0"
                  title={u.createdAt ? new Date(u.createdAt).toLocaleString() : undefined}
                >
                  {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Approval rate */}
      <div className="rounded-lg border p-4 space-y-2">
        <div className="flex items-baseline justify-between">
          <p className="text-sm font-medium">Approval Rate</p>
          <p className="text-sm text-muted-foreground">
            {approvedCount} / {approvedCount + rejectedCount} reviewed
          </p>
        </div>
        <div className="h-2 rounded-full bg-muted overflow-hidden">
          <div
            className="h-full bg-primary rounded-full"
            style={{ width: `${approvalRate}%` }}
          />
        </div>
        <p className="text-xs text-muted-foreground">{approvalRate.toFixed(1)}%</p>
      </div>

      {/* Top 5 servers */}
      <div>
        <h2 className="text-sm font-semibold mb-3">Top Servers by Members</h2>
        {topServers.length === 0 ? (
          <p className="text-sm text-muted-foreground">No join data yet.</p>
        ) : (
          <div className="rounded-lg border divide-y">
            {topServers.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 px-4 py-2.5">
                <span className="text-sm text-muted-foreground tabular-nums w-4 shrink-0">{i + 1}</span>
                <Link href={`/servers/${s.id}`} className="text-sm font-medium flex-1 hover:underline truncate">
                  {s.name}
                </Link>
                <span className="text-sm text-muted-foreground shrink-0">{s.joins} member{s.joins !== 1 ? "s" : ""}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Dead servers */}
      <div>
        <h2 className="text-sm font-semibold mb-1">
          Dead Servers
          <span className="ml-2 text-xs text-muted-foreground font-normal">approved with 0 members</span>
        </h2>
        {deadServers.length === 0 ? (
          <p className="text-sm text-muted-foreground mt-2">None — every server has at least one member.</p>
        ) : (
          <div className="rounded-lg border divide-y mt-3">
            {deadServers.map((s) => (
              <div key={s.id} className="px-4 py-2.5">
                <Link href={`/servers/${s.id}`} className="text-sm font-medium hover:underline">
                  {s.name}
                </Link>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Class coverage by dept */}
      {classCoverage.length > 0 && (
        <div>
          <h2 className="text-sm font-semibold mb-3">
            Class Servers by Department
            <span className="ml-2 text-xs text-muted-foreground font-normal">{classCoverage.length} dept{classCoverage.length !== 1 ? "s" : ""}</span>
          </h2>
          <div className="flex flex-wrap gap-2">
            {classCoverage.map(({ dept, count }) => (
              <div key={dept} className="rounded-md border px-3 py-1.5 flex items-center gap-2">
                <span className="text-sm font-medium">{dept}</span>
                <span className="text-xs text-muted-foreground">{count}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
