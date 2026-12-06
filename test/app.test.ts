import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { buildApp } from "../src/app.js";
import { loadConfig } from "../src/config.js";

const CONTRACT = `C${"A".repeat(55)}`;

let app: Awaited<ReturnType<typeof buildApp>>;

beforeAll(async () => {
  app = await buildApp(loadConfig({}));
});

afterAll(async () => {
  await app.close();
});

describe("GET /health", () => {
  it("reports ok", async () => {
    const res = await app.inject({ method: "GET", url: "/health" });
    expect(res.statusCode).toBe(200);
    expect(res.json()).toEqual({ status: "ok", network: "testnet" });
  });
});

describe("POST /checks", () => {
  it("returns a check result", async () => {
    const action = { contract: CONTRACT, method: "transfer", args: { amount: "10" } };
    const res = await app.inject({ method: "POST", url: "/checks", payload: action });

    expect(res.statusCode).toBe(200);
    const body = res.json();
    expect(body.verdict).toBe("ALLOW");
    expect(body.decodedAction).toEqual(action);
    expect(body.network).toBe("testnet");
    expect(body.checkId).toMatch(/^[0-9a-f-]{36}$/);
    expect(Number.isNaN(Date.parse(body.checkedAt))).toBe(false);
  });

  it("rejects a malformed contract ID", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/checks",
      payload: { contract: "GABC", method: "transfer", args: {} },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects an invalid method name", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/checks",
      payload: { contract: CONTRACT, method: "drop table", args: {} },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects non-string arg values", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/checks",
      payload: { contract: CONTRACT, method: "transfer", args: { amount: { nested: true } } },
    });
    expect(res.statusCode).toBe(400);
  });

  it("rejects a missing body field", async () => {
    const res = await app.inject({
      method: "POST",
      url: "/checks",
      payload: { contract: CONTRACT, method: "transfer" },
    });
    expect(res.statusCode).toBe(400);
  });

  it("allows the configured CORS origin", async () => {
    const res = await app.inject({
      method: "GET",
      url: "/health",
      headers: { origin: "http://localhost:3000" },
    });
    expect(res.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
  });
});
