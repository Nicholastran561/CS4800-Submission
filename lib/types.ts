export type ServerStatus = "pending" | "approved" | "rejected";
export type ServerType = "community" | "class";
export type UserRole = "user" | "admin";
export type CommunityCategory =
  | "clubs"
  | "housing"
  | "social"
  | "academics"
  | "misc";

export interface User {
  id: string;
  email: string;
  display_name: string | null;
  avatar_url: string | null;
  bio: string | null;
  github_url: string | null;
  linkedin_url: string | null;
  website_url: string | null;
  role: UserRole;
  show_in_member_lists: boolean;
  cpp_email: string | null;
  cpp_email_verified: boolean;
  created_at: string;
}

export interface Semester {
  id: string;
  name: string;
  start_date: string;
  end_date: string;
}

export interface ServerMember {
  id: string;
  user_id: string;
  server_id: string;
  joined_at: string;
}

export interface Report {
  id: string;
  server_id: string;
  reported_by: string;
  reason: string;
  created_at: string;
  // joined
  server?: Server;
  reporter?: User;
}

export interface Server {
  id: string;
  name: string;
  description: string;
  invite_link: string;
  discord_server_id: string | null;
  icon_url: string | null;
  member_count: number | null;
  status: ServerStatus;
  server_type: ServerType;
  submitted_by: string;
  reviewed_by: string | null;
  submitted_at: string;
  reviewed_at: string | null;
  rejection_reason: string | null;
  // community only
  category: CommunityCategory | null;
  tags: string[] | null;
  // class only
  department: string | null;
  course_number: string | null;
  section: string | null;
  semester: string | null;
  joins_disabled: boolean;
  owner_id: string | null;
  owner_since: string | null;
  // joined / computed
  submitter?: User;
  owner?: User;
  semester_data?: Semester;
  is_archived: boolean;
  is_semester_archived?: boolean;
}
