# MiLedgera Backend — Implementation Plan

Every checklist task below is meant to be tracked as its own GitHub issue
(see [CONTRIBUTING.md](../CONTRIBUTING.md)). Phases are ordered so the API
stays usable by the frontend at every step.

Sibling repos referenced below:
- Frontend — https://github.com/MiLedgera/MiLedgera-Frontend
- Contract — https://github.com/MiLedgera/MiLedgera-Contract

## Phase 1 — Foundation (done)

- [x] Fastify + TypeScript scaffold with typed env config
- [x] `GET /health`
- [x] `POST /checks` with JSON-schema validation
- [x] Rule engine: blocklist, unlimited approval, privileged methods, amount checks
- [x] Vitest suite and CI (typecheck, test, build)
- [x] API contract in `docs/API.md`

## Phase 2 — Hardening

**Goal:** Make the service safe to run in front of real users.

**Tasks:**
- [ ] Add ESLint and Prettier with `lint` and `format` scripts, and run lint in CI
- [ ] Add a `Dockerfile` and `.dockerignore` for production builds
- [ ] Add request rate limiting with `@fastify/rate-limit`
- [ ] Add security headers with `@fastify/helmet`
- [ ] Accept a comma-separated list of origins in `CORS_ORIGIN`
- [ ] Return a consistent error body (`{ error, message, requestId }`) for all 4xx/5xx responses
- [ ] Echo a client-supplied `x-request-id` header in responses and logs
- [ ] Add graceful shutdown on `SIGTERM`/`SIGINT`
- [ ] Add a `GET /version` route returning the package version and git SHA
- [ ] Serve an OpenAPI spec generated from the route schemas

## Phase 3 — On-chain Evidence

**Goal:** Back verdicts with live data from Stellar, not just static rules.

**Tasks:**
- [ ] Add a Soroban RPC client configured by `SOROBAN_RPC_URL`
- [ ] Read the target contract's flag from the PayGuard contract (`get_flag`) and map `Warn`/`Block` to findings
- [ ] Cache contract flag lookups with a short TTL
- [ ] Verify the target contract exists on the configured network; WARN if it doesn't
- [ ] Add contract age (first-seen ledger) as evidence; WARN on contracts deployed very recently
- [ ] Detect Stellar Asset Contracts and include the underlying asset code/issuer as evidence
- [ ] Add the spender's address as evidence on `approve`, with an explorer link
- [ ] WARN on `approve` with an `expiration_ledger` far in the future
- [ ] Simulate the call via `simulateTransaction` when a full transaction XDR is supplied
- [ ] Accept a base64 transaction XDR in `POST /checks` and decode it into a `DecodedAction`
- [ ] Mock the RPC client in tests

## Phase 4 — Attestations & Delivery Proof

**Goal:** Anchor verdicts on-chain and let agents confirm delivery.

**Tasks:**
- [ ] Add an attestor keypair config (`ATTESTOR_SECRET`) with startup validation
- [ ] Derive a 32-byte check ID from `checkId` for on-chain use
- [ ] Submit `attest(check_id, verdict, risk_score)` to the PayGuard contract after each check (opt-in by config)
- [ ] Return the attestation transaction hash as `deliveryProofId`
- [ ] Add `GET /checks/:id` returning a stored check result
- [ ] Persist check results (SQLite to start) with a migration script
- [ ] Add `GET /checks/:id/delivery` reporting pending/confirmed/failed for the attested transaction
- [ ] Add tests for attestation submission with a mocked RPC client

## Phase 5 — Agent Integration

**Goal:** Make PayGuard easy for buyer agents to call programmatically.

**Tasks:**
- [ ] Add API-key authentication for programmatic clients
- [ ] Add a batch endpoint `POST /checks/batch` for evaluating several calls at once
- [ ] Add a webhook option that posts the verdict to a client URL
- [ ] Publish a TypeScript client package generated from the OpenAPI spec
- [ ] Write an integration guide with `curl` and TypeScript examples
- [ ] Add per-rule metrics (matches, verdicts) exposed at `GET /metrics`
