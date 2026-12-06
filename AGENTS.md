# AGENTS.md

Instructions for AI coding agents contributing to this repo.

## Repo context

- **Stack:** Node.js + TypeScript, Fastify, Vitest. See
  [README.md](README.md) for the full stack and [docs/PLAN.md](docs/PLAN.md)
  for the phased roadmap.
- **Install:** `npm install`.
- **Dev server:** `npm run dev`.
- **Checks:** `npm run typecheck`, `npm test`, `npm run build`.
- **Important paths:**
  - `src/app.ts` — routes and request schemas
  - `src/checks` — PayGuard's risk rules
  - `src/config.ts` — typed env config
  - `src/types.ts` — shared types, kept in sync with the frontend's `src/types`
  - `docs/API.md` — request/response contract
  - `docs/PLAN.md` — the source of truth for what issues exist and why

## Rules

- Address each issue in its own commit.
- The PR description must include `Closes #<issue>` for every issue the PR addresses.
- Commit messages are single-line only, imperative mood.
- Do not add a `Co-authored-by` line to any commit.
- Keep the implementation minimal and focused on the issue at hand — do
  not bundle unrelated fixes or refactors into the same PR.
- Run `npm test` and report the real result. Don't invent test results.
- Read the surrounding code before writing. Integrate cleanly with the
  existing structure rather than introducing parallel patterns.
- Avoid over-engineering. Don't add abstractions, config options, or
  error handling for cases the issue doesn't call for.
- **Do not commit or push implementation notes, plan files, or scratch
  markdown** (e.g. `IMPLEMENTATION.md`, `NOTES.md`, `TODO.md`,
  `*.plan.md`). Keep those local only — they're gitignored for a reason.
