import { createClient } from "@/lib/supabase-server";
import { ServerCard } from "@/components/server-card";
import { BrowseFilters } from "@/components/browse-filters";
import Link from "next/link";
import type { Server, Semester } from "@/lib/types";

const PAGE_SIZE = 24;

type SearchParams = {
  tab?: string;
  search?: string;
  category?: string;
  dept?: string;
  course?: string;
  semester?: string;
  archived?: string;
  page?: string;
};

function escapeSearchTerm(s: string): string {
  return s.replace(/[{}%_,]/g, "");
}

export default async function Home({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = await searchParams;
  const tab = params.tab === "class" ? "class" : params.tab === "community" ? "community" : "all";
  const showArchived = params.archived === "true";
  const page = Math.max(0, parseInt(params.page ?? "0", 10) || 0);
  const start = page * PAGE_SIZE;
  const end = start + PAGE_SIZE - 1;

  const supabase = await createClient();

  const { data: semesters } = await supabase
    .from("semesters")
    .select("*")
    .order("start_date", { ascending: true })
    .order("end_date", { ascending: false });

  let query = supabase
    .from("servers")
    .select(
      "id, name, description, icon_url, member_count, server_type, status, category, tags, department, course_number, section, semester, submitted_at, is_archived",
      { count: "exact" }
    )
    .eq("status", "approved");

  if (tab !== "all") query = query.eq("server_type", tab);

  if (!showArchived) query = query.eq("is_archived", false);

  if (params.search) {
    const escaped = escapeSearchTerm(params.search);
    if (escaped) {
      query = query.or(
        `name.ilike.%${escaped}%,description.ilike.%${escaped}%,tags.cs.{${escaped}}`
      );
    }
  }

  if (tab === "community" && params.category) query = query.eq("category", params.category);
  if (tab === "class") {
    if (params.dept) query = query.eq("department", params.dept.toUpperCase());
    if (params.course) query = query.ilike("course_number", `%${params.course}%`);
    if (params.semester) query = query.eq("semester", params.semester);
  }

  const [{ data: servers, count }] = await Promise.all([
    query.order("member_count", { ascending: false, nullsFirst: false }).range(start, end),
    supabase.auth.getUser(),
  ]);

  const totalCount = count ?? 0;
  const totalPages = Math.ceil(totalCount / PAGE_SIZE);

  const today = new Date().toISOString().split("T")[0];
  const semesterMap = Object.fromEntries(
    (semesters || []).map((s: Semester) => [s.name, s])
  );

  const enrichedServers = (servers || []).map((server) => ({
    ...server,
    semester_data: server.semester ? semesterMap[server.semester] : undefined,
    is_semester_archived:
      server.server_type === "class" && server.semester
        ? (semesterMap[server.semester]?.end_date ?? "9999") < today
        : false,
  }));

  // When a specific semester is selected the user explicitly wants those servers,
  // so skip the semester-archive filter. Manual archive is already excluded at DB level.
  const visibleServers = showArchived
    ? enrichedServers
    : enrichedServers.filter((s) => params.semester || !s.is_semester_archived);

  const hasFilters =
    params.search || params.category || params.dept || params.course || params.semester;

  const paginationBase = new URLSearchParams();
  if (params.tab) paginationBase.set("tab", params.tab);
  if (params.search) paginationBase.set("search", params.search);
  if (params.category) paginationBase.set("category", params.category);
  if (params.dept) paginationBase.set("dept", params.dept);
  if (params.course) paginationBase.set("course", params.course);
  if (params.semester) paginationBase.set("semester", params.semester);
  if (params.archived) paginationBase.set("archived", params.archived);

  function pageUrl(p: number): string {
    const qs = new URLSearchParams(paginationBase);
    if (p > 0) qs.set("page", String(p));
    const s = qs.toString();
    return s ? `/?${s}` : "/";
  }

  return (
    <main className="flex-1 max-w-7xl mx-auto w-full px-4 py-8">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">CPP Discord Directory</h1>
        <p className="text-muted-foreground mt-1">
          Find Discord servers for Cal Poly Pomona students
        </p>
      </div>

      <BrowseFilters
        key={tab}
        tab={tab}
        semesters={semesters || []}
        currentParams={params}
      />

      {visibleServers.length === 0 ? (
        <div className="text-center py-20 text-muted-foreground">
          {hasFilters
            ? "No servers match your filters."
            : tab === "community"
            ? "No community servers yet. Be the first to submit one!"
            : tab === "class"
            ? "No class servers yet. Submit yours!"
            : "No servers yet. Be the first to submit one!"}
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mt-6">
            {visibleServers.map((server) => (
              <ServerCard
                key={server.id}
                server={server as Server}
              />
            ))}
          </div>
          {totalPages > 1 && (
            <div className="flex items-center justify-between mt-8 pt-4 border-t">
              {page > 0 ? (
                <Link
                  href={pageUrl(page - 1)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs text-muted-foreground">
                Page {page + 1} of {totalPages}
              </span>
              {page < totalPages - 1 ? (
                <Link
                  href={pageUrl(page + 1)}
                  className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                >
                  Next →
                </Link>
              ) : (
                <span />
              )}
            </div>
          )}
        </>
      )}
    </main>
  );
}
