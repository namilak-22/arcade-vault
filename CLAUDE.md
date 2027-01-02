# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault is a platform for playing games online and competing for the highest score. It uses Next.js (App Router), React, Tailwind CSS v4, Supabase and Resend. The README, specs, code comments and UI copy are in Spanish.

`README.md` covers the screens, each game's controls, setup, environment variables and troubleshooting. Update it when any of those change.

## Commands

```bash
npm run dev     # dev server at http://localhost:3000
npm run build   # production build; reads the catalog, so it needs .env.local and access to Supabase
npm run lint    # ESLint; ignores references/
```

No test runner is configured.

A `PostToolUse` hook (`.claude/hooks/format-lint.mjs`) runs ESLint `--fix` and Prettier on every code file you write or edit, and Prettier on `.md` files. It reformats the whole file, so a small edit can produce a larger diff.

## Workflow

The project uses Spec Driven Design. Specs live in `specs/NN-slug.md` (drafts from the `game-jam` agent, in `specs/game-jam/<game-id>/`), and their states are `Borrador`, `En revisión`, `Aprobado`, `Implementado` and `Obsoleto`. Only the user marks a spec as `Aprobado`. When a spec and the code disagree, the code wins.

The skills live in `.agents/skills/`, with symlinks in `.claude/skills/`. Only the user can start them:

- `/nuevo-juego`: writes the spec for a new game, from a folder in `references/started-games/` or from an idea. Project skill.
- `/spec`: writes the spec for any other feature. From [Klerith/fernando-skills](https://github.com/Klerith/fernando-skills), pinned in `skills-lock.json`.
- `/spec-impl`: implements an approved spec step by step. Same source. `specs/.spec-config.yml` makes it create the `spec-NN-slug` branch automatically and never commit.

## Agents

Project subagents live in `.claude/agents/`.

- `game-planner`: decides which game to add next, before `/nuevo-juego`. Use it when the user asks which game to add, wants ideas or wants to compare candidates. It recommends one game and two alternatives, and writes no specs or code. Show the user its full answer.
  - It keeps its suggestion history in `.claude/agent-memory/game-planner/`, which is versioned. Only the agent writes there.
  - When the user accepts or rejects a suggestion, or states a preference, pass it to the agent so it records it.
- `game-jam`: given a theme, designs one game and writes at least two alternative specs in `specs/game-jam/<game-id>/`, all in `Borrador`, without asking questions. Show the user its full answer.
  - The user approves one variant, which stays in that folder. Run it with its path, `/spec-impl game-jam/<game-id>/<file>`: the number alone would match a spec in `specs/`.
- `skin-designer`: every game must offer the `clasico` (default), `neon` and `retro` skins. Use it to check which games do, or to add skins to an implemented game, including a newly added one. Without a game it only audits; with one it implements it. Run one game at a time, since they share `registry.ts`. Show the user its full answer.
- `mobile-porter`: checks in a real browser that the games (per `specs/11-juegos-en-celular.md`) and the site pages look and work well on phones and desktop. Use it to review or fix the mobile or responsive version, including after adding a game or page. Without a target it only audits; with one it fixes it. One target at a time, and never alongside `skin-designer` on the same game, since both edit the engine and `registry.ts`. Show the user its full answer.

## Architecture

### Games

A playable game needs three things that share the same id: an engine in `lib/engines/`, an entry in `ENGINES` (`lib/engines/registry.ts`) and an active row in the `games` table.

The list of implemented and pending games, with their engine and spec, is in `references/juegos.md`. Read it when working on a game, and update it when you add or change one.

- Read `.agents/skills/nuevo-juego/contrato.md` before adding or changing an engine. It holds the full integration rules; `lib/engines/types.ts` holds the types.
- The server also imports the engines through `ENGINES`. Using `window`, `document`, `Audio`, `Image` or `localStorage` outside the engine's `createX` function breaks the build and score saving.
- `components/game-player.tsx` owns the HUD, pause (`P` key), skin button, game-over modal and score saving. `components/game-canvas.tsx` creates and destroys the engine. Engines do not reimplement any of that.
- Every game must be playable on a portrait phone: it declares `touch` in `ENGINES` for the standard gamepad (D-pad, A, B and skins, `components/touch-controls.tsx`), which drives the engine's `press` and `release`. No per-game controls: see `specs/11-juegos-en-celular.md`.
- Game images and sounds go in `public/assets/<id>/`.

### Data

- The catalog comes from the `game_stats` view, which only includes games with `active = true` and computes `best` and `plays` from `scores`. Read it through `lib/catalog.ts`, and the rankings through `lib/leaderboard.ts`.
- Those reads use `use cache` with the `games` and `scores` tags. They throw on error so that a failure is not cached. `saveScore` (`app/juegos/[id]/jugar/actions.ts`) calls `updateTag("scores")`.
- Choose the Supabase client by context, all in `lib/supabase/`:
  - `public.ts`: cookie-free reads, the one to use inside `use cache`.
  - `client.ts`: client components.
  - `server.ts`: server code that needs cookies.
  - `admin.ts`: secret key, bypasses RLS. Server only, and the only client that can write.
- Schema and catalog changes go in `supabase/migrations/`. Show the SQL and wait for the user's confirmation before applying it with the Supabase MCP, then name the file with the version that `list_migrations` returns. Regenerate `lib/supabase/database.types.ts` if the schema changes.
- Server Actions are public endpoints: validate their input at runtime, as `saveScore` and `sendContactMessage` (`app/acerca/actions.ts`, sent with Resend) do.

### Session and browser storage

- Login is simulated: any user and password work. `lib/session.ts` keeps the user in `localStorage` (`av_user`). Scores are not tied to an account or protected against cheating.
- `lib/skin.ts` stores the chosen skin per game (`av_<id>_skin`).

### Next.js and styles

- `next.config.ts` enables `cacheComponents` and `partialPrefetching`. Data fetching is dynamic by default, caching is opt-in with `use cache`, and routes stay mounted in a hidden `<Activity>` after navigation, so component state persists and must be reset on cleanup when needed. `partialPrefetching` requires `cacheComponents`, and the `runtime` route segment export is not supported. Read `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md` before adding routes or data fetching.
- Read `params` inside `<Suspense>`, as `app/juegos/[id]/page.tsx` does.
- Tailwind v4 runs through the `@tailwindcss/turbopack` loader rule in `next.config.ts`. There is no PostCSS config or Tailwind config file. Theme tokens are CSS variables in `:root`, exposed to Tailwind in `@theme inline`, both in `app/globals.css`.
- `@/*` maps to the repository root.

## References (`references/`)

Reference material, not app code. Do not import from it. Only `juegos.md`, `juegos_con_tema.md` and `sugerencia_juegos.md` are meant to be edited; the rest is source material and stays as it is.

- `juegos.md`: list of implemented and pending games. Keep it up to date.
- `juegos_con_tema.md`: games with the skin selector. Add a game only after the user has tested its skins and confirmed they work.
- `sugerencia_juegos.md`: games proposed by `game-planner`, where the user marks each one (`pendiente`, `me gusta`, `rechazado`, `implementado`). The `Estado`, `Mis notas` and `Mis gustos` content belongs to the user. Set a game to `implementado` there when you implement it.
- `templates/`: the original static prototype, useful for design and screen flow. Its mocked auth, scoring and storage are not requirements.
- `started-games/`: original games to port. Ignored by git, so it may be missing in a fresh clone.
- `source-assets/`: original sprites.

## Skills

Usa siempre /frontend-design cuando quieras hacer diseños de interfaces de usuario.
