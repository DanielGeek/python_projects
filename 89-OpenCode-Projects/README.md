# 89 - OpenCode Projects

Independent projects built with [OpenCode](https://opencode.ai): static websites, arcade games, a CLI tool, a full-stack daycare platform, and a skills collection.

| #   | Project                       | Type                  | Stack                                                  |
| --- | ----------------------------- | --------------------- | ------------------------------------------------------ |
| 01  | [demo](./01-demo)             | Static website        | HTML, Tailwind CSS 4 (CDN), JavaScript                 |
| 02  | [weather](./02-weather)       | Console application   | Bun, TypeScript, Open-Meteo                            |
| 03  | [asteroids](./03-asteroids)   | Arcade game           | HTML5 Canvas, vanilla JavaScript, OpenCode GitHub Actions |
| 04  | [my-skills](./04-my-skills)   | Skills collection     | OpenCode skills (PokeAPI integration)                  |
| 05  | [open-pacman](./05-open-pacman) | Arcade game         | HTML5 Canvas, vanilla JavaScript, CSS                  |
| 06  | [open-daycare](./06-open-daycare) | Full-stack app    | Next.js 16, React 19, TypeScript, Supabase, Resend, OpenSpec |
| 07  | [DB-Schema](./07-DB-Schema)   | Reference docs        | Database schema documentation                          |

Each project has its own `README.md` and `AGENTS.md`; run commands from inside the project directory.

## 01 - demo

A small website used to explore OpenCode. No build step: open `index.html` in a browser (Tailwind loads from a CDN).

## 02 - weather

A Weather CLI that saves cities and shows their current weather and 7-day forecast using Open-Meteo. It keeps a default
city, switches between °C and °F, uses colored output (disable with `NO_COLOR=1`) and compiles to a standalone
executable.

```bash
cd 02-weather
cp .env.example .env
bun install
bun run start      # also: bun run typecheck, bun test, bun run build
```

## 03 - asteroids

A dependency-free clone of the classic **Asteroids** in HTML5 canvas. Features added one at a time with OpenCode:

- Power-ups: velocity, shield and triple shot.
- Shooting star: a fast golden asteroid worth 200 points.
- Ship skins: 6 hull styles cycled with `S`, including the double-size Amethyst that doubles all points.

OpenCode workflow in this project:

- `.opencode/commands/` holds a custom command that creates a git worktree (`.worktrees/<name>`) from a short task
  description, so features such as skins, shield and triple shot were developed in parallel branches and merged.
- `.github/workflows/opencode.yml` (repository root) runs OpenCode when the repository owner comments `/oc` or
  `/opencode` on an issue; OpenCode implements the request and opens a pull request. It needs the `OPENCODE_API_KEY`
  repository secret (see `.env.template`).

```bash
cd 03-asteroids
open index.html    # or: npx serve .
```

## 04 - my-skills

Personal collection of OpenCode skills. Skills live in `.opencode/skills/<skill-id>/SKILL.md` and are discovered automatically by OpenCode.

| Skill | Purpose |
| --- | --- |
| `pokemon-info` | Live Pokemon data from PokeAPI: types, stats, abilities, evolutions, Pokedex entries |

## 05 - open-pacman

A PacMan-like game inspired by the original, but with a more modern and simpler graphical interface. Built with vanilla JS, HTML and CSS — no build tools or dependencies. Uses a spec-driven development workflow.

Implemented specs (in `specs/`):

- **01 - Ghost personalities:** the four classic ghosts, each with its own targeting rule, scatter/chase waves and a staggered pen release.
- **02 - Power pellets:** four corner pellets that frighten the ghosts for six seconds; they become edible and return to the pen as eyes before respawning.

```bash
cd 05-open-pacman
python3 -m http.server --directory src   # then open http://localhost:8000
```

## 06 - open-daycare

A communication platform for daycares. Staff share each child's day with their families through a feed of posts and photos. Parents receive email invitations and follow their children from a separate family portal.

**Stack:** Next.js 16 (App Router) + React 19 + TypeScript, Tailwind CSS 4, Supabase (Postgres, Auth, Storage, RLS), Resend + React Email, Zod.

**Done so far**

- **Authentication:** login with an image carousel, Supabase Auth, and route protection by role (`proxy.ts` plus a data access layer).
- **Staff area:** feed, children grouped by room with search, add-child form, child profile with linked parents.
- **Posts:** create posts with a type, images (Supabase Storage) and an audience (selected children or the entire room).
- **Invitations:** staff invite a parent by email; new parents activate an account and existing users accept the invitation.
- **Family portal (`/family`):** mobile-first feed limited to the parent's children, children list and detail, and account page.
- **Database:** 13 SQL migrations in `migrations/` (daycares, users, rooms, children, invitations, parent links, posts, images, audience, RLS policies).

**Not built yet:** the Notices and Daily summary screens (their links exist, the pages do not).

```bash
cd 06-open-daycare
cp .env.template .env   # fill in Supabase and Resend keys
npm install
npm run dev             # http://localhost:3000
```

**Development workflows**

- **Custom spec workflow:** `/spec <feature>` → approve → `/spec-impl <NN-slug>` → verify. 17 specs delivered (`specs/`, database ones in `specs/database/`).
- **[OpenSpec](https://openspec.dev/):** used for the staff/family route separation; the change is archived and its `family-portal` and `role-based-routing` specs live in `openspec/specs/`.
- **OpenCode subagents** (`.opencode/agents/`): `spec-verify`, `db-migrator`, `db-security-auditor`, `react-best-practices` and `accessibility-checker`.
- **Skills and MCP:** Supabase and Postgres best-practice skills, a `grill-me` skill, and the Playwright MCP for UI checks.

See the [project README](./06-open-daycare/README.md) for the full setup.

## 07 - DB-Schema

Reference directory containing database schema documentation for Open DayCare. Not an executable project — used as a reference for AI agents and developers.

