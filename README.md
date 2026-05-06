# BroncoBoard — CPP Discord Directory

**Live at [broncoboard.org](https://broncoboard.org)**

> **Note:** This is a source code submission for academic review — not the production repository. The live site is deployed separately and is not connected to this repo. See [What's Not in This Repo](#whats-not-in-this-repo) for what's required to run it locally.

> **Warning:** This app will not load any pages — not even static ones — without a valid `.env.local` file. The Next.js middleware (`proxy.ts`) runs on every request and immediately crashes if the Supabase credentials are missing. See the [Local Setup](#local-setup) section before attempting to run it.

A full-stack web application for Cal Poly Pomona students to discover, submit, and join Discord servers for their classes and campus community. Think Discord's server discovery page, but scoped to CPP.

---

## Overview

BroncoBoard solves a real problem: CPP students have no central place to find Discord servers for their classes or clubs. Servers are shared informally through group chats or physical flyers, meaning students often miss out entirely. BroncoBoard provides a searchable, categorized, moderated directory — verified to CPP students only.

### Key Features

- **Browse & Search** — filter servers by type (Community / Class), category, department, course number, and semester
- **Submit servers** — any signed-in user can submit a Discord server for admin review; Discord metadata (name, icon, member count) is fetched automatically
- **CPP email verification** — joining a server requires a verified `@cpp.edu` email address (6-digit code sent to the CPP inbox)
- **Invite link security** — the actual Discord invite link is never exposed in page source; it's returned server-side only after a successful join
- **Ownership & transfer** — server owners can edit details, archive their server, disable new joins, or transfer ownership to another user
- **Admin dashboard** — approve/reject submissions, manage reports, view an activity log, and see analytics (approval rates, top servers, department coverage)
- **Report system** — any logged-in user can report a server; admins can dismiss or delete
- **Dark mode** — full light/dark theme with CPP brand palette
- **SEO** — dynamic sitemap, Open Graph image, `robots.txt`

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router) + TypeScript + Tailwind CSS v4 + shadcn/ui |
| Backend | FastAPI (Python) deployed as Vercel serverless functions |
| Database | Supabase (PostgreSQL) with Row Level Security |
| Auth | Supabase Auth + Google OAuth |
| Discord data | Discord public invite API — fetches server name, icon, member count |
| Email | Supabase SMTP — sends CPP verification codes |
| Deployment | Vercel (frontend + API) + Supabase (database + auth) |

---

## Project Structure

```
broncoboard/
├── app/                        # Next.js App Router pages & server actions
│   ├── page.tsx                # Browse page (homepage)
│   ├── about/                  # About + FAQ page
│   ├── admin/                  # Admin dashboard (6 tabs)
│   ├── profile/                # Own profile + public profile pages
│   ├── servers/[id]/           # Server detail, edit, report
│   ├── submit/                 # Server submission flow
│   └── verify-cpp/             # CPP email verification actions
├── components/                 # Reusable React components
├── lib/                        # Supabase clients, types, utilities, email
├── api/
│   └── index.py                # FastAPI — Discord invite metadata endpoint
├── docs/
│   └── schema.md               # Full database schema
├── public/                     # Static assets
├── package.json
├── requirements.txt
└── vercel.json
```

---

## Database

The full schema is documented in [docs/schema.md](docs/schema.md).

Core tables:
- **`servers`** — Discord server listings (community or class type, status, owner, metadata)
- **`users`** — user profiles with optional CPP email verification
- **`semesters`** — academic calendar (name, start/end date; used to auto-archive past-semester class servers)
- **`server_members`** — join state per user per server (unique constraint)
- **`member_events`** — append-only join/leave history
- **`reports`** — user-submitted reports (one per user per server)
- **`activity_log`** — admin audit trail (approvals, deletions, transfers, etc.)

Row Level Security is enabled on all tables. Sensitive operations (approvals, user management) use a service role client that bypasses RLS only from server-side actions.

---

## Architecture Notes

### Two-tier backend
Next.js server actions handle all database operations via the Supabase SDK (runs in Vercel serverless). FastAPI handles Discord invite resolution separately — keeping the Python and Node environments cleanly separated.

### Invite link security
`joinServer()` is a server action that records the join in the DB, then returns the invite link in its response. The link is stored in client state and never appears in the initial page HTML — unauthenticated users and non-members cannot scrape it from source.

### Semester archiving
`is_semester_archived` is not a DB column — it's computed at query time by comparing `semesters.end_date` against today. This keeps the DB clean and ensures browse results automatically reflect the current academic calendar without any cron jobs.

### CPP verification flow
1. User enters their `@cpp.edu` address in the verify dialog
2. A 6-digit code is emailed via Supabase SMTP
3. User enters the code; the server action validates it and sets `cpp_email_verified = true` on the user row
4. One CPP email per account enforced by a unique DB constraint

---

## What's Not in This Repo

The following are excluded and must be set up separately to run the project:

| Excluded | Reason |
|---|---|
| `.env.local` | Contains secrets — Supabase keys, service role key, admin email. Never committed. See `.env.example` for the required variables. |
| `node_modules/` | Generated by `npm install` — not committed per standard practice |
| `venv/` | Python virtual environment — generated by `python -m venv venv` |
| `.next/` | Next.js build output — generated by `npm run build` |

### External services required
- **Supabase project** — database + auth. Free tier works. You need the project URL, anon key, and service role key. The database schema is in [docs/schema.md](docs/schema.md); tables must be created manually in the Supabase SQL editor before the app will function.
- **Google OAuth** — for sign-in. Requires a Google Cloud Console project with OAuth 2.0 credentials. The callback URL (`/auth/callback`) must be added as an authorized redirect URI.
- **Supabase SMTP** — for sending CPP verification emails. Configured in the Supabase dashboard under Authentication → SMTP settings.
- **Vercel** — for deployment. The `vercel.json` config handles routing, the Python runtime for `api/index.py`, and security headers.

---

## Local Setup

### Prerequisites
- Node.js v18+
- Python 3.13+
- A Supabase project (free tier works)
- Google OAuth credentials (for sign-in)

### 1. Install dependencies

```bash
npm install
python -m venv venv
source venv/Scripts/activate   # Windows
# source venv/bin/activate     # Mac/Linux
pip install -r requirements.txt
```

### 2. Environment variables

Copy `.env.example` to `.env.local` and fill in your values:

```bash
cp .env.example .env.local
```

```
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<anon key>
SUPABASE_SERVICE_ROLE_KEY=<service role key>
NEXT_PUBLIC_SITE_URL=http://localhost:3000
ADMIN_EMAIL=<your email>
```

### 3. Run locally

```bash
# Terminal 1 — Next.js
npm run dev

# Terminal 2 — FastAPI (needed for server submission)
source venv/Scripts/activate
uvicorn api.index:app --reload
```

Open [http://localhost:3000](http://localhost:3000).

---

## Deployment

Deployed to **Vercel** with Supabase as the database/auth backend. `vercel.json` configures the Python serverless runtime for `api/index.py`, security headers (CSP, X-Frame-Options, etc.), and CORS for the FastAPI endpoint.
