import { describe, expect, it } from "vitest";
import { evaluate, explorerAccountUrl, explorerContractUrl, I128_MAX } from "../src/checks/evaluate.js";
import { loadConfig } from "../src/config.js";

const CONTRACT = `C${"A".repeat(55)}`;
const BLOCKED = `C${"B".repeat(55)}`;

const config = loadConfig({ BLOCKED_CONTRACTS: BLOCKED, LARGE_AMOUNT_THRESHOLD: "1000" });

describe("evaluate", () => {
  it("allows a small transfer", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "transfer", args: { amount: "10" } },
      config,
    );
    expect(result.verdict).toBe("ALLOW");
    expect(result.riskScore).toBe(0);
    expect(result.reasons).toEqual(["No risk rules matched this call."]);
  });

  it("allows a call to a method with no rules", () => {
    const result = evaluate({ contract: CONTRACT, method: "balance", args: {} }, config);
    expect(result.verdict).toBe("ALLOW");
  });

  it("blocks a blocklisted contract", () => {
    const result = evaluate(
      { contract: BLOCKED, method: "transfer", args: { amount: "1" } },
      config,
    );
    expect(result.verdict).toBe("BLOCK");
    expect(result.riskScore).toBe(100);
  });

  it("warns on an unlimited approval", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "approve", args: { amount: I128_MAX.toString() } },
      config,
    );
    expect(result.verdict).toBe("WARN");
    expect(result.reasons[0]).toMatch(/Unlimited approval/);
  });

  it("warns on an amount above the threshold", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "transfer", args: { amount: "1001" } },
      config,
    );
    expect(result.verdict).toBe("WARN");
    expect(result.riskScore).toBe(30);
  });

  it("does not warn on an amount equal to the threshold", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "transfer", args: { amount: "1000" } },
      config,
    );
    expect(result.verdict).toBe("ALLOW");
  });

  it("warns when an amount method has no amount", () => {
    const result = evaluate({ contract: CONTRACT, method: "transfer", args: {} }, config);
    expect(result.verdict).toBe("WARN");
  });

  it("blocks a non-numeric amount", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "transfer", args: { amount: "-5" } },
      config,
    );
    expect(result.verdict).toBe("BLOCK");
  });

  it("blocks an amount outside the i128 range", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "transfer", args: { amount: (I128_MAX + 1n).toString() } },
      config,
    );
    expect(result.verdict).toBe("BLOCK");
  });

  it("warns on a privileged method", () => {
    const result = evaluate(
      { contract: CONTRACT, method: "set_admin", args: { new_admin: "G..." } },
      config,
    );
    expect(result.verdict).toBe("WARN");
    expect(result.riskScore).toBe(40);
  });

  it("caps the risk score at 100", () => {
    const result = evaluate(
      { contract: BLOCKED, method: "set_admin", args: {} },
      config,
    );
    expect(result.verdict).toBe("BLOCK");
    expect(result.riskScore).toBe(100);
    expect(result.reasons).toHaveLength(2);
  });

  it("links the contract to the explorer for the configured network", () => {
    const result = evaluate({ contract: CONTRACT, method: "balance", args: {} }, config);
    expect(result.evidence[0]).toEqual({
      label: "Contract",
      value: CONTRACT,
      sourceUrl: `https://stellar.expert/explorer/testnet/contract/${CONTRACT}`,
    });
  });
});

describe("explorerContractUrl", () => {
  it("uses the public segment on mainnet", () => {
    expect(explorerContractUrl("mainnet", CONTRACT)).toBe(
      `https://stellar.expert/explorer/public/contract/${CONTRACT}`,
    );
  });
});

describe("explorerAccountUrl and approve spender evidence", () => {
  const G_ADDR = "GAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAWHF";
  const C_ADDR = "CBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBBB";

  it("links G... to /account/ and C... to /contract/ on testnet and mainnet", () => {
    expect(explorerAccountUrl("testnet", G_ADDR)).toBe(
      `https://stellar.expert/explorer/testnet/account/${G_ADDR}`,
    );
    expect(explorerAccountUrl("mainnet", G_ADDR)).toBe(
      `https://stellar.expert/explorer/public/account/${G_ADDR}`,
    );
    expect(explorerAccountUrl("testnet", C_ADDR)).toBe(
      `https://stellar.expert/explorer/testnet/contract/${C_ADDR}`,
    );
    expect(explorerAccountUrl("mainnet", C_ADDR)).toBe(
      `https://stellar.expert/explorer/public/contract/${C_ADDR}`,
    );
  });

  it("adds Spender evidence for approve and omits it for other methods", () => {
    const cfg = loadConfig({});
    const approveRes = evaluate(
      {
        contract: CONTRACT,
        method: "approve",
        args: { spender: G_ADDR, amount: "100" },
      },
      cfg,
    );
    expect(approveRes.evidence).toContainEqual({
      label: "Spender",
      value: G_ADDR,
      sourceUrl: `https://stellar.expert/explorer/testnet/account/${G_ADDR}`,
    });

    const transferRes = evaluate(
      {
        contract: CONTRACT,
        method: "transfer",
        args: { spender: G_ADDR, amount: "100" },
      },
      cfg,
    );
    expect(transferRes.evidence.some((e) => e.label === "Spender")).toBe(false);
  });
});

describe("loadConfig", () => {
  it("applies defaults", () => {
    const defaults = loadConfig({});
    expect(defaults.port).toBe(3001);
    expect(defaults.network).toBe("testnet");
    expect(defaults.blockedContracts.size).toBe(0);
  });

  it("rejects an unknown network", () => {
    expect(() => loadConfig({ STELLAR_NETWORK: "futurenet" })).toThrow(/STELLAR_NETWORK/);
  });

  it("rejects a non-integer threshold", () => {
    expect(() => loadConfig({ LARGE_AMOUNT_THRESHOLD: "1e9" })).toThrow(/LARGE_AMOUNT_THRESHOLD/);
  });
});
