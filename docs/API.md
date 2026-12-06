# API

Base URL in development: `http://localhost:3001`. All bodies are JSON.

## `GET /health`

Liveness check.

```json
{ "status": "ok", "network": "testnet" }
```

## `POST /checks`

Evaluates a decoded Soroban contract call and returns PayGuard's verdict.

### Request

| Field | Type | Rules |
|---|---|---|
| `contract` | string | Soroban contract ID: `C` followed by 55 base32 characters (`^C[A-Z2-7]{55}$`) |
| `method` | string | Contract function name, 1-32 of `A-Z a-z 0-9 _` |
| `args` | object | Up to 32 entries; every value is a string of at most 1024 characters |

Numeric arguments such as `amount` are sent as decimal strings so that
`i128` values don't lose precision in JSON.

```json
{
  "contract": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
  "method": "approve",
  "args": {
    "from": "GABC...",
    "spender": "GXYZ...",
    "amount": "170141183460469231731687303715884105727",
    "expiration_ledger": "1200000"
  }
}
```

### Response `200`

| Field | Type | Description |
|---|---|---|
| `checkId` | string | UUID identifying this check |
| `checkedAt` | string | ISO-8601 timestamp |
| `network` | `"testnet" \| "mainnet"` | Network the check was evaluated for |
| `verdict` | `"ALLOW" \| "WARN" \| "BLOCK"` | PayGuard's verdict |
| `riskScore` | number | 0-100 |
| `decodedAction` | object | The `contract`, `method`, and `args` that were checked |
| `evidence` | `{ label, value, sourceUrl? }[]` | Facts backing the verdict |
| `reasons` | string[] | Human-readable reasons, one per matched rule |
| `deliveryProofId` | string? | Reserved for delivery proofs; not set yet |

```json
{
  "checkId": "21fa8b68-7a99-47b5-86b0-126cbec21041",
  "checkedAt": "2026-12-06T06:07:58.327Z",
  "network": "testnet",
  "decodedAction": {
    "contract": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
    "method": "approve",
    "args": { "amount": "170141183460469231731687303715884105727" }
  },
  "verdict": "WARN",
  "riskScore": 60,
  "reasons": ["Unlimited approval: the spender can move every token you hold."],
  "evidence": [
    {
      "label": "Contract",
      "value": "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC",
      "sourceUrl": "https://stellar.expert/explorer/testnet/contract/CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC"
    },
    { "label": "Network", "value": "testnet" }
  ]
}
```

### Response `400`

Returned when the body fails validation. This is Fastify's standard error
shape:

```json
{
  "statusCode": 400,
  "code": "FST_ERR_VALIDATION",
  "error": "Bad Request",
  "message": "body/contract must match pattern \"^C[A-Z2-7]{55}$\""
}
```
