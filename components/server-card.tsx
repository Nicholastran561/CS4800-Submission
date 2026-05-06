import Image from "next/image";
import Link from "next/link";
import { Users } from "lucide-react";
import { Card, CardContent, CardFooter, CardHeader } from "./ui/card";
import { Badge } from "./ui/badge";
import type { Server } from "@/lib/types";

interface ServerCardProps {
  server: Server;
}

export function ServerCard({ server }: ServerCardProps) {
  return (
    <Link href={`/servers/${server.id}`} className="block group">
      <Card className="flex flex-col h-full group-hover:border-foreground/20 transition-colors">
        <CardHeader className="flex flex-row items-center gap-3 pb-2">
          {server.icon_url ? (
            <Image
              src={server.icon_url}
              alt={server.name}
              width={48}
              height={48}
              className="rounded-full shrink-0"
            />
          ) : (
            <div className="h-12 w-12 rounded-full bg-muted flex items-center justify-center text-lg font-bold shrink-0">
              {server.name?.[0] || "?"}
            </div>
          )}
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold truncate group-hover:underline">{server.name}</h3>
            {server.server_type === "community" && server.category && (
              <Badge variant="secondary" className="capitalize mt-1">
                {server.category}
              </Badge>
            )}
            {server.server_type === "class" && (
              <Badge variant="secondary" className="mt-1">
                {server.department} {server.course_number}.{server.section?.padStart(2, "0")}
              </Badge>
            )}
          </div>
        </CardHeader>
        <CardContent className="flex-1">
          <p className="text-sm text-muted-foreground line-clamp-2">
            {server.description || "No description provided."}
          </p>
          {server.is_archived && (
            <Badge variant="outline" className="mt-2">
              Archived
            </Badge>
          )}
          {server.is_semester_archived && (
            <Badge variant="outline" className="mt-2">
              Past Semester
            </Badge>
          )}
        </CardContent>
        <CardFooter className="pt-2">
          <span className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="h-3 w-3" />
            {server.member_count?.toLocaleString() ?? "—"} members
          </span>
        </CardFooter>
      </Card>
    </Link>
  );
}
