# Database Schema

## servers
```sql
id uuid, name text, description text, invite_link text,
discord_server_id text, icon_url text, member_count int,
status text (pending|approved|rejected),
server_type text (community|class),
submitted_by uuid -> users.id, reviewed_by uuid -> users.id,
submitted_at timestamptz, reviewed_at timestamptz, rejection_reason text,
-- community only --
category text, tags text[],
-- class only --
department text, course_number text, section text, semester text
```

## users
```sql
id uuid, email text, display_name text, avatar_url text, bio text,
github_url text, linkedin_url text, website_url text,
role text (user|admin), show_in_member_lists boolean DEFAULT true,
created_at timestamptz
```

## semesters
```sql
id uuid, name text, start_date date, end_date date
```

## server_members
```sql
id uuid, user_id uuid -> users.id, server_id uuid -> servers.id,
joined_at timestamptz
-- UNIQUE(user_id, server_id)
-- RLS: public SELECT, INSERT where user_id = auth.uid(), DELETE where user_id = auth.uid()
```

## reports
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
server_id uuid REFERENCES servers(id) ON DELETE CASCADE NOT NULL,
reported_by uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
reason text NOT NULL,
created_at timestamptz DEFAULT now() NOT NULL,
UNIQUE(server_id, reported_by)
-- RLS: INSERT where reported_by = auth.uid(); SELECT/DELETE via service role only
```

## member_events
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
server_id uuid REFERENCES servers(id) ON DELETE CASCADE NOT NULL,
event text NOT NULL CHECK (event IN ('joined', 'left')),
created_at timestamptz DEFAULT now() NOT NULL
-- RLS: INSERT where user_id = auth.uid(); SELECT via service role only
```

## activity_log
```sql
id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
type text NOT NULL,
  -- values: deleted | transferred | edited | archived | unarchived | dismissed | cpp_unlinked
actor_id uuid REFERENCES users(id) ON DELETE SET NULL,
server_id uuid REFERENCES servers(id) ON DELETE SET NULL,
  -- null when the referenced server has been deleted
metadata jsonb NOT NULL DEFAULT '{}',
  -- deleted:      { server_name, deleted_by_role ('admin'|'owner') }
  -- transferred:  { server_name, from_user, to_user }
  -- edited:       { server_name }
  -- archived:     { server_name }
  -- unarchived:   { server_name }
  -- dismissed:    { server_name, report_reason }
  -- cpp_unlinked: { target_display_name, target_email }
created_at timestamptz NOT NULL DEFAULT now()
-- No RLS; service role only. Indexed on (created_at DESC) and (type).
```

## CPP Department Codes
Agriculture: ABM, AG, AGS, AHS, AMM, FST, NTR, PLS
Business: ACC, BUS, EC, EBZ, FRL, IBM, MHR, TOM
Education: ECI, ECS, EDL, EDU, EMM, SW
Engineering: ARO, CE, CHE, ECE, EGR, EMT, ETE, IE, IME, MAE, ME, MFE, SE
Environmental Design: ARC, ENV, LA, URP, VCD
Letters/Arts/Social Sciences: AH, ANT, CHN, COM, CRM, DAN, ENG, ERA, FRE, GEO, GER, HST, MU, MSL, PHL, PSY, RS, SOC, SPN, TH
Science: AST, BIO, CHM, CIS, CS, GSC, KIN, MAT, PHY, SCI, STA, STS
Hospitality: HRT
Other: IGE, LS
