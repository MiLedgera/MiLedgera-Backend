# Contributing to MiLedgera Backend

Thanks for your interest in contributing to PayGuard's backend.

## Finding work

- Maintainers create issues from [docs/PLAN.md](docs/PLAN.md) as each phase
  is opened up for contribution.
- Look for issues labeled `good first issue` if you're new to the repo.
- Comment on the issue to ask for assignment before starting work — this
  avoids duplicate effort. Wait for a maintainer to confirm the assignment.
- Don't start work on an issue that's already assigned to someone else.

## Workflow

1. Fork the repo.
2. Create a branch off `main`:
   - `feat/<issue-number>-short-name` for new functionality
   - `fix/<issue-number>-short-name` for bug fixes
3. Make your change, scoped to the linked issue only.
4. Open a PR against `main` using the PR template. Include `Closes #<issue>`.
5. Make sure CI is green before requesting review.

## Commit messages

- Single-line, imperative mood (e.g. `Add Soroban RPC client`, not `Added`
  or `Adding`).
- No `Co-authored-by` lines.
- One commit per issue where practical.

## Code style

- TypeScript throughout; keep `strict` mode passing (`npm run typecheck`).
- Match the existing structure: routes and request schemas in `src/app.ts`,
  risk rules in `src/checks`, config in `src/config.ts`, shared types in
  `src/types.ts`.
- Every new rule or route needs tests in `test/`.
- If you change a request or response shape, update `docs/API.md` and
  `src/types.ts` in the same PR, and note it in the PR so the frontend can
  follow.
- Run `npm run typecheck`, `npm test`, and `npm run build` locally before
  opening a PR.
- Prefer the patterns already used in the codebase over introducing new
  libraries or abstractions for a single use site.

## Review

- CI (typecheck, tests, build) must pass before a PR is reviewed.
- Keep PRs scoped to a single issue — smaller PRs get reviewed faster.
- Maintainers may close PRs that are stale, out of scope, or duplicate
  existing work. This isn't personal — it keeps the queue reviewable.

Please be respectful in issues, PRs, and reviews. This is a community
project built by and for people building on Stellar.
