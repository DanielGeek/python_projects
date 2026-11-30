# Database Migrations

SQL migrations for Supabase, executed in order.

## Naming convention

Files follow the pattern `NNN_description.sql`:

- `001_create_daycares.sql`
- `002_create_users.sql`
- `003_create_rooms.sql`

## How to apply

**Option 1: Supabase SQL Editor** (manual)

1. Open Supabase Dashboard → SQL Editor
2. Copy-paste the migration file content
3. Run the query

**Option 2: Supabase MCP tool** (automated)

Use the `apply_migration` tool from the Supabase MCP server:

```
apply_migration({
  name: "001_create_daycares",
  query: "<contents of the SQL file>"
})
```

## Order matters

Run migrations sequentially. Each migration may depend on previous ones.

## Idempotency

Migrations use `IF NOT EXISTS` and `ON CONFLICT DO NOTHING` where applicable, so they can be re-run safely.

## Current migrations

| #   | File                                  | Description                                                        |
| --- | ------------------------------------- | ------------------------------------------------------------------ |
| 001 | `001_create_daycares.sql`             | Creates `daycares` table + RLS + seed data                         |
| 002 | `002_create_users.sql`                | Creates `users` table + enums (user_role, user_status) + RLS + auth trigger |
| 003 | `003_create_rooms.sql`                | Creates `rooms` table + RLS + indexes + seed rooms                 |
| 004 | `004_create_children.sql`             | Creates `children` table + child_status enum + RLS + indexes + trigger |
| 005 | `005_create_enums.sql`                | Creates invitation_status + parent_relationship enums              |
| 006 | `006_create_parent_invitations.sql`   | Creates `parent_invitations` table + RLS + indexes + trigger       |
| 007 | `007_create_parent_children.sql`      | Creates `parent_children` table + RLS + indexes                    |
| 008 | `008_parent_rls_policies.sql`         | Updates children RLS policies (parent vs staff access)             |
| 009 | `009_fix_rooms_unique_constraint.sql` | Adds unique constraint on rooms(daycare_id, name) + fixes seed data |
| 010 | `010_create_posts.sql`                | Creates `posts` table + post_type enum + RLS + indexes             |
| 011 | `011_create_post_images.sql`          | Creates `post_images` table + RLS + index                          |
| 012 | `012_create_post_audience.sql`        | Creates `post_audience` table + RLS                                |
| 013 | `013_tighten_rls_and_signup.sql`      | Limits reads by role and daycare, removes the sign-up trigger      |
