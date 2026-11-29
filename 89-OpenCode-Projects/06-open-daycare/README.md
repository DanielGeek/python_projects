# Open DayCare

A communication platform for daycares. Staff share each child's day (feed, posts, photos, notices, daily summaries) with their families. Parents receive invitations via email and can activate their accounts to follow their children.

## Stack

- **Framework:** Next.js 16 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS 4 via `@tailwindcss/turbopack`
- **Database:** Supabase (Postgres + Auth)
- **Email:** Resend + React Email
- **Package manager:** npm

## Prerequisites

Before you start, make sure you have:

- **Node.js** 18+ and npm
- **Supabase account** — create a project at [supabase.com](https://supabase.com)
- **Supabase CLI** — install globally for local development and migrations:
  ```bash
  npm install -g supabase
  ```
- **Resend account** — create one at [resend.com](https://resend.com) for sending invitation emails
- **A verified domain in Resend** (or use your Resend account email for testing)

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Set up Supabase project

1. Create a new project at [supabase.com](https://supabase.com)
2. Go to **Settings → API** and copy:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** (anon key) → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
   - **Secret key** (service_role) → `SUPABASE_SERVICE_ROLE_KEY`
3. Apply the database migrations:
   ```bash
   # Option A: Using Supabase CLI (recommended)
   supabase login
   supabase link --project-ref <your-project-ref>
   supabase db push

   # Option B: Copy each migration file from migrations/ into the SQL Editor in Supabase Dashboard
   ```

### 3. Set up Resend

1. Create an account at [resend.com](https://resend.com)
2. Go to **API Keys** and copy your API key → `RESEND_API_KEY`
3. Add a verified domain in Resend (Settings → Domains) or use your account email for testing
4. Set the sender email → `EMAIL_FROM`

### 4. Configure environment variables

Copy the template and fill in your values:

```bash
cp .env.template .env
```

Edit `.env` with your values:

```env
SUPABSE_DB_PASSWORD=your_supabase_password_here
NEXT_PUBLIC_SUPABASE_URL=https://<your-project>.supabase.co
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
SUPABASE_SERVICE_ROLE_KEY=sb_secret_...
RESEND_API_KEY=re_...
EMAIL_FROM=noreply@yourdomain.com
```

**Important:** `.env` is git-ignored. Never commit real credentials.

### 5. Run the development server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to see the app.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server with Turbopack |
| `npm run build` | Build for production |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

## Project Structure

```
app/                          # Next.js App Router
  (staff)/                    # Staff-only routes (feed, children, notices)
  activate-account/           # Parent registration page
  login/                      # Login page
components/                   # Reusable UI components
lib/
  actions/                    # Server actions
  email/                      # Resend client and email templates
  queries/                    # Database query helpers
  validations/                # Zod schemas for validation
migrations/                   # Supabase SQL migrations (sequential numbering)
specs/                        # Feature specifications
utils/supabase/               # Supabase client helpers (server, client, middleware)
```

## Database Migrations

Migrations are stored in `migrations/` with sequential numbering:

```
001_create_daycares.sql
002_create_users.sql
003_create_rooms.sql
004_create_children.sql
005_create_enums.sql
006_create_parent_invitations.sql
007_create_parent_children.sql
008_parent_rls_policies.sql
```

To apply migrations:

```bash
# Using Supabase CLI
supabase login
supabase link --project-ref <your-project-ref>
supabase db push

# Or copy-paste into Supabase Dashboard → SQL Editor
```

All migrations are idempotent (use `IF NOT EXISTS`, `CREATE OR REPLACE`, etc.) so they can be re-run safely.

## Supabase MCP Setup

This project uses the Supabase MCP server for AI-assisted development. To configure it:

### 1. Install Supabase CLI

```bash
npm install -g supabase
```

### 2. Authenticate with Supabase

```bash
supabase login
```

This opens a browser window to authenticate with your Supabase account. Your token is saved locally.

### 3. Link to your project

```bash
supabase link --project-ref <your-project-ref>
```

Find your project ref in the Supabase Dashboard URL: `https://supabase.com/dashboard/project/<ref>`

### 4. Configure MCP authentication in OpenCode

Authenticate the Supabase MCP server:

```bash
opencode mcp auth supabase
```

This connects OpenCode to your Supabase project so the AI assistant can run migrations, execute queries, and manage your database.

### 5. Team setup

For each team member, run:
1. `npm install -g supabase`
2. `supabase login`
3. `supabase link --project-ref <project-ref>`
4. `opencode mcp auth supabase`

## Features

### For Staff
- View children by room
- Create and manage child profiles
- Send posts and photos to families
- Invite parents to link with their children
- Send daily summaries

### For Parents
- Receive invitation emails with activation codes
- Create accounts and follow their children
- View their child's feed and daily summaries

## Contributing

This project uses a spec-driven workflow:

1. Create a spec: `/spec <feature-name>`
2. Get it approved
3. Implement: `/spec-impl <NN-slug>`
4. Verify: spec-verify subagent

See `specs/` for existing specs and `.agents/skills/spec/SKILL.md` for the workflow.

## License

Private project. All rights reserved.
