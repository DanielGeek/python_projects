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

## OpenSpec Workflow

[OpenSpec](https://openspec.dev/) is also set up in this project. It is separate from the `/spec` workflow above and keeps its files in `openspec/`, not `specs/`. Use one workflow per change.

OpenSpec 2.x has **no `/opsx:*` slash commands**. It works through skills: in OpenCode, mention a skill with `@skill-id` or ask for it in plain words.

### Setup

```bash
openspec --version                 # this guide was written for 2.2.0
openspec init --tools opencode     # only for a project without an openspec/ folder
openspec update                    # refresh the skills after upgrading the CLI
openspec doctor                    # check the project setup
```

This project is already initialized. When adopting OpenSpec in an existing project, first describe its stack and conventions under `context:` in `openspec/config.yaml`.

You do not need to document the whole app up front. `openspec/specs/` starts empty and grows as each change is archived.

### Flow for each change

Create a branch first (`git switch -c <change-name>`), then run these in the OpenCode chat:

| Step | Prompt | Result |
|------|--------|--------|
| 1. Explore (optional) | `@openspec-explore how do notices work today?` | Discussion only, no code |
| 2. Propose | `@openspec-propose add-notice-read-receipts: <what and why>` | `proposal.md`, delta specs, `design.md`, `tasks.md` in `openspec/changes/<name>/` |
| 3. Review | Read those files yourself | Approved plan |
| 3b. Adjust (if needed) | `@openspec-update-change <name>: <what to change>` | Revised plan, no code |
| 4. Apply | `@openspec-apply-change <name>` | Code written, tasks checked off |
| 5. Verify | `npm run lint && npm run build` (terminal), then try the feature | Confirmed behavior |
| 6. Archive | `@openspec-archive-change <name>` | `openspec/specs/` updated, change moved to `openspec/changes/archive/` |

Use `@openspec-sync-specs <name>` only to update the main specs while keeping the change open. If you are not sure what to do next, use `@openspec`.

### Chat examples

One change from start to finish. Type each prompt in the OpenCode chat; you can write the request in English or Spanish.

```text
@openspec-explore We need to separate the staff panel from the family area.

@openspec-propose staff-family-route-separation: staff and families must each have their own routes, and neither can open the other's pages.

@openspec-update-change staff-family-route-separation: redirect a family user who opens a staff page to their own feed.

@openspec-apply-change staff-family-route-separation

@openspec-sync-specs staff-family-route-separation

@openspec-archive-change staff-family-route-separation

@openspec Where does staff-family-route-separation stand and what should I do next?
```

### Workflow profiles

The default `core` profile installs `explore`, `propose`, `apply`, `update`, `sync` and `archive`. Run these in the terminal to change which skills are installed:

```bash
openspec config profile          # interactive picker
openspec update                  # install the selected skills
openspec config list             # confirm the active profile
```

To go back to the default, run `openspec config profile core` and then `openspec update`.

The profile is a **global** setting: it applies to every project on your machine, not only this one.

These extra skills are available outside `core`:

| Skill | Purpose | Example |
|-------|---------|---------|
| `@openspec-new-change` | Start a change and write its plan one artifact at a time | `@openspec-new-change add-notice-read-receipts` |
| `@openspec-continue-change` | Write the next artifact | `@openspec-continue-change add-notice-read-receipts` |
| `@openspec-ff-change` | Write all remaining artifacts at once | `@openspec-ff-change add-notice-read-receipts` |
| `@openspec-verify-change` | Check the code against the change before archiving | `@openspec-verify-change staff-family-route-separation` |
| `@openspec-bulk-archive-change` | Archive several finished changes | `@openspec-bulk-archive-change` |
| `@openspec-onboard` | Guided first run through OpenSpec | `@openspec-onboard` |

If `verify-change` is installed, run it between Apply and Archive.

### Terminal commands

| Command | Description |
|---------|-------------|
| `openspec list` | List active changes |
| `openspec list --specs` | List main specs |
| `openspec show staff-family-route-separation` | Show a change or spec |
| `openspec status --change staff-family-route-separation` | Show which planning files are done |
| `openspec validate staff-family-route-separation` | Validate a change or spec |
| `openspec view` | Interactive dashboard |

## License

Private project. All rights reserved.
