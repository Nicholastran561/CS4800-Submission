"use client";

import { useRouter, usePathname } from "next/navigation";
import { useTransition, useState, useEffect } from "react";
import { Search } from "lucide-react";
import { Tabs, TabsList, TabsTrigger } from "./ui/tabs";
import { Input } from "./ui/input";
import { Button } from "./ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "./ui/select";
import type { Semester } from "@/lib/types";

const CATEGORIES = ["clubs", "housing", "social", "academics", "misc"];

interface BrowseFiltersProps {
  tab: string;
  semesters: Semester[];
  currentParams: Record<string, string | undefined>;
}

export function BrowseFilters({ tab, semesters, currentParams }: BrowseFiltersProps) {
  const router = useRouter();
  const pathname = usePathname();
  const [, startTransition] = useTransition();

  const [search, setSearch] = useState(currentParams.search || "");
  const [dept, setDept] = useState(currentParams.dept || "");
  const [course, setCourse] = useState(currentParams.course || "");

  useEffect(() => { setSearch(currentParams.search || ""); }, [currentParams.search]);
  useEffect(() => { setDept(currentParams.dept || ""); }, [currentParams.dept]);
  useEffect(() => { setCourse(currentParams.course || ""); }, [currentParams.course]);

  const navigate = (updates: Record<string, string | undefined>) => {
    const merged = { ...currentParams, ...updates, page: undefined };
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(merged)) {
      if (value) params.set(key, value);
    }
    startTransition(() => {
      router.push(`${pathname}?${params.toString()}`);
    });
  };

  const handleSearchSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    navigate({
      search: search || undefined,
      dept: tab === "class" ? dept.toUpperCase() || undefined : undefined,
      course: tab === "class" ? course || undefined : undefined,
    });
  };

  return (
    <div className="space-y-4">
      <Tabs
        value={tab}
        onValueChange={(v) =>
          navigate({
            tab: v,
            category: undefined,
            dept: undefined,
            course: undefined,
            semester: undefined,
            archived: undefined,
            search: undefined,
          })
        }
      >
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="community">Community</TabsTrigger>
          <TabsTrigger value="class">Class</TabsTrigger>
        </TabsList>
      </Tabs>

      <form onSubmit={handleSearchSubmit} className="flex flex-wrap gap-3 items-center">
        <div className="flex gap-2">
          <Input
            name="search"
            placeholder="Search name, description, tags..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-72"
          />
          <Button type="submit" size="icon" variant="secondary">
            <Search className="h-4 w-4" />
          </Button>
        </div>

        {tab === "community" && (
          <div className="flex flex-wrap gap-1.5">
            {["all", ...CATEGORIES].map((c) => {
              const active = (currentParams.category || "all") === c;
              return (
                <button
                  key={c}
                  type="button"
                  onClick={() => navigate({ category: c === "all" ? undefined : c })}
                  className={`px-3 py-1 rounded-full text-sm font-medium transition-colors ${
                    active
                      ? "bg-primary text-primary-foreground"
                      : "bg-muted text-muted-foreground hover:text-foreground hover:bg-muted/80"
                  }`}
                >
                  {c === "all" ? "All" : c.charAt(0).toUpperCase() + c.slice(1)}
                </button>
              );
            })}
          </div>
        )}

        {tab === "class" && (
          <>
            <Input
              name="dept"
              placeholder="Dept (e.g. CS)"
              value={dept}
              onChange={(e) => setDept(e.target.value)}
              className="w-36"
            />
            <Input
              name="course"
              placeholder="Course # (e.g. 3560)"
              value={course}
              onChange={(e) => setCourse(e.target.value)}
              className="w-40"
            />
            <Select
              value={currentParams.semester || "all"}
              onValueChange={(v) => navigate({ semester: v == null || v === "all" ? undefined : v })}
            >
              <SelectTrigger className="w-auto min-w-[260px] gap-1.5">
                <span className="text-muted-foreground shrink-0">Semester:</span>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All</SelectItem>
                {semesters.map((s) => (
                  <SelectItem key={s.id} value={s.name}>
                    {s.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(!currentParams.semester || currentParams.semester === "all") && (
              <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={currentParams.archived === "true"}
                  onChange={(e) =>
                    navigate({ archived: e.target.checked ? "true" : undefined })
                  }
                />
                Show archived
              </label>
            )}
          </>
        )}
      </form>
    </div>
  );
}
