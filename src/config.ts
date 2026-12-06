import type { StellarNetwork } from "./types.js";

export interface Config {
  port: number;
  corsOrigin: string;
  network: StellarNetwork;
  blockedContracts: Set<string>;
  largeAmountThreshold: bigint;
}

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const network = env.STELLAR_NETWORK ?? "testnet";
  if (network !== "testnet" && network !== "mainnet") {
    throw new Error(`STELLAR_NETWORK must be "testnet" or "mainnet", got "${network}"`);
  }

  const threshold = env.LARGE_AMOUNT_THRESHOLD ?? "100000000000";
  if (!/^\d+$/.test(threshold)) {
    throw new Error(`LARGE_AMOUNT_THRESHOLD must be a non-negative integer, got "${threshold}"`);
  }

  return {
    port: Number(env.PORT ?? 3001),
    corsOrigin: env.CORS_ORIGIN ?? "http://localhost:3000",
    network,
    blockedContracts: new Set(
      (env.BLOCKED_CONTRACTS ?? "")
        .split(",")
        .map((id) => id.trim())
        .filter(Boolean),
    ),
    largeAmountThreshold: BigInt(threshold),
  };
}
