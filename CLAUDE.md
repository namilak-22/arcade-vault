# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

@AGENTS.md

## Project

Arcade Vault is a platform for playing games online and competing for the highest score. The README and UI copy are in Spanish.

## Commands

```bash
npm run dev     # dev server at http://localhost:3000
npm run build   # production build
npm run start   # serve the production build
npm run lint    # ESLint over the whole repo
npx eslint app  # lint the app only, skipping the prototype
```

No test runner is configured.

`npm run lint` currently reports errors from `resources/templates/*.jsx`. Those files share components through browser globals, so ESLint sees them as undefined.

## Workflow

The README states the project uses Spec Driven Design through the `/spec` and `/spec-impl` skills from [Klerith/fernando-skills](https://github.com/Klerith/fernando-skills), installed with `npx skills@latest add Klerith/fernando-skills`. Check that the skills are available before relying on them.

## Current state

`app/` is still the `create-next-app` scaffold (App Router). The product exists only as a static prototype in `resources/templates/`, which holds the design and screen flow. Its mocked auth, scoring and storage are placeholders, not requirements.

## Prototype architecture (`resources/templates/`)

- `Arcade Vault.html` loads React 18 UMD and Babel standalone, with no bundler. Each `.jsx` file publishes its exports on `window`, so script order matters.
- `app.jsx` owns global state and routing. A route is a JSON object (`{ name, id }`) stored in the URL hash. The screens are `biblioteca` (library), `detalle` (game detail), `player`, `auth` and `salon` (hall of fame).
- `data.jsx` holds the game catalog (`GAMES`, `CATS`) and `seededScores`, which generates fake leaderboards.
- Persistence is `localStorage` only: `av_user` and `av_scores`. Saved scores are never read back by any screen.
- Auth and gameplay are mocked. Any login succeeds, and the player screen increments a random score on a timer.
- `styles.css` defines the theme: neon color tokens, the `--pixel` and `--mono` fonts, and the CRT and background effects.

## Next.js app

- `next.config.ts` enables `cacheComponents` and `partialPrefetching`. Data fetching is dynamic by default, caching is opt-in with `use cache`, and routes stay mounted in a hidden `<Activity>` after navigation, so component state persists. `partialPrefetching` requires `cacheComponents`, and the `runtime` route segment export is not supported. Read `node_modules/next/dist/docs/app/api-reference/config/next-config-js/cacheComponents.md` before adding routes or data fetching.
- Tailwind v4 runs through the `@tailwindcss/turbopack` loader rule in `next.config.ts`. There is no PostCSS config or Tailwind config file; theme tokens go in `@theme` in `app/globals.css`.
- `@/*` maps to the repository root.
