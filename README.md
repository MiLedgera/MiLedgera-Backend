# MiLedgera — Backend

The API behind **PayGuard**: it evaluates token approvals, calldata, and
payments *before* a Web3 buyer agent signs, and returns a verdict with a risk
score and evidence.

## Part of MiLedgera

MiLedgera is split across three repositories:

| Repo | Role |
|---|---|
| [Frontend](https://github.com/MiLedgera/MiLedgera-Frontend) | The UI where a user or agent submits a pending transaction and reviews PayGuard's verdict |
| **Backend** (this repo) | Evaluates submitted transactions, produces the verdict, risk score, and evidence |
| [Contract](https://github.com/MiLedgera/MiLedgera-Contract) | Soroban contract PayGuard reads flags from and anchors verdicts to on Stellar |

## What it does today

`POST /checks` takes a decoded Soroban call (contract ID, method, args), runs
it through PayGuard's rules, and returns one of three verdicts:

- **ALLOW** — no rule matched
- **WARN** — proceed with caution, reasons attached
- **BLOCK** — do not sign

Current rules (in [`src/checks/evaluate.ts`](src/checks/evaluate.ts)):

| Rule | Verdict | Score |
|---|---|---|
| Contract is in `BLOCKED_CONTRACTS` | BLOCK | 100 |
| `amount` is not a non-negative integer, or exceeds `i128` | BLOCK | 100 |
| `approve` for the maximum `i128` amount (unlimited approval) | WARN | 60 |
| Privileged method (`set_admin`, `upgrade`, `mint`, `clawback`, `set_authorized`) | WARN | 40 |
| Token-interface method without an `amount` arg | WARN | 30 |
| `amount` above `LARGE_AMOUNT_THRESHOLD` | WARN | 30 |

The risk score is the sum of matched rule scores, capped at 100. Live
on-chain evidence (reading flags from the PayGuard contract, simulating the
call through Soroban RPC) is planned — see [docs/PLAN.md](docs/PLAN.md).

The request and response shapes are documented in [docs/API.md](docs/API.md).

## Tech stack

- [Node.js](https://nodejs.org/) + TypeScript
- [Fastify](https://fastify.dev/) (JSON-schema request validation)
- [Vitest](https://vitest.dev/)

## Getting started

### Prerequisites

- Node.js (version pinned in [`.nvmrc`](.nvmrc); use `nvm use`)
- npm

### Install

```bash
npm install
```

### Environment setup

```bash
cp .env.example .env
```

| Variable | Default | Description |
|---|---|---|
| `PORT` | `3001` | Port the API listens on |
| `CORS_ORIGIN` | `http://localhost:3000` | Browser origin allowed to call the API (the frontend) |
| `STELLAR_NETWORK` | `testnet` | `testnet` or `mainnet`; used for explorer links |
| `BLOCKED_CONTRACTS` | *(empty)* | Comma-separated contract IDs that always get BLOCK |
| `LARGE_AMOUNT_THRESHOLD` | `100000000000` | Amount (smallest token unit) above which a check gets WARN |

`npm run dev` and `npm start` load `.env` if it exists; otherwise set the
variables in the environment.

### Run (development)

```bash
npm run dev
```

### Test

```bash
npm test
```

### Build and run

```bash
npm run build
npm start
```

### Try it

```bash
curl -s http://localhost:3001/checks \
  -H 'content-type: application/json' \
  -d '{"contract":"CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC","method":"approve","args":{"amount":"170141183460469231731687303715884105727"}}'
```

## Project structure

```
src/
  app.ts                # Fastify app: routes and request schemas
  server.ts             # entry point: loads config and starts listening
  config.ts             # typed environment config
  types.ts              # shared types (kept in sync with the frontend)
  checks/
    evaluate.ts         # PayGuard's risk rules
test/                   # Vitest tests
docs/
  API.md                # request/response contract
  PLAN.md               # phased implementation plan
```

## More

- [docs/API.md](docs/API.md) — API contract
- [docs/PLAN.md](docs/PLAN.md) — implementation plan
- [CONTRIBUTING.md](CONTRIBUTING.md) — how to contribute
- [AGENTS.md](AGENTS.md) — rules for AI coding agents working in this repo

## License

MIT — see [LICENSE](LICENSE).
