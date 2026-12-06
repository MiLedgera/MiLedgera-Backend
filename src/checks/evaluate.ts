import type { Config } from "../config.js";
import type { ChainEvidence, DecodedAction, StellarNetwork, Verdict } from "../types.js";

/** Largest value of a Soroban `i128`, the amount type of the token interface. */
export const I128_MAX = 2n ** 127n - 1n;

/** Token-interface methods that move or approve an `amount`. */
const AMOUNT_METHODS = new Set(["transfer", "transfer_from", "approve", "burn", "burn_from"]);

/** Methods that change who controls a contract or its code. */
const PRIVILEGED_METHODS = new Set(["set_admin", "upgrade", "mint", "clawback", "set_authorized"]);

interface Finding {
  severity: "warn" | "block";
  score: number;
  reason: string;
}

export interface Evaluation {
  verdict: Verdict;
  riskScore: number;
  reasons: string[];
  evidence: ChainEvidence[];
}

/**
 * Runs PayGuard's rules against a decoded call.
 *
 * Any `block` finding gives a BLOCK verdict, otherwise any `warn` finding gives
 * WARN, otherwise ALLOW. The risk score is the sum of finding scores, capped at 100.
 */
export function evaluate(action: DecodedAction, config: Config): Evaluation {
  const findings: Finding[] = [];

  if (config.blockedContracts.has(action.contract)) {
    findings.push({
      severity: "block",
      score: 100,
      reason: "Contract is on PayGuard's blocklist.",
    });
  }

  if (PRIVILEGED_METHODS.has(action.method)) {
    findings.push({
      severity: "warn",
      score: 40,
      reason: `\`${action.method}\` is a privileged method that changes control of the contract or its supply.`,
    });
  }

  if (AMOUNT_METHODS.has(action.method)) {
    findings.push(...checkAmount(action, config));
  }

  const blocked = findings.some((f) => f.severity === "block");
  const warned = findings.some((f) => f.severity === "warn");

  const evidence = [
    {
      label: "Contract",
      value: action.contract,
      sourceUrl: explorerContractUrl(config.network, action.contract),
    },
    { label: "Network", value: config.network },
  ];
  if (action.method === "approve" && action.args.spender) {
    evidence.push({
      label: "Spender",
      value: action.args.spender,
      sourceUrl: explorerAccountUrl(config.network, action.args.spender),
    });
  }

  return {
    verdict: blocked ? "BLOCK" : warned ? "WARN" : "ALLOW",
    riskScore: Math.min(
      100,
      findings.reduce((sum, f) => sum + f.score, 0),
    ),
    reasons: findings.length
      ? findings.map((f) => f.reason)
      : ["No risk rules matched this call."],
    evidence,
  };
}

function checkAmount(action: DecodedAction, config: Config): Finding[] {
  const raw = action.args.amount;
  if (raw === undefined) {
    return [
      {
        severity: "warn",
        score: 30,
        reason: `\`${action.method}\` was submitted without an \`amount\` argument.`,
      },
    ];
  }

  if (!/^\d+$/.test(raw)) {
    return [
      {
        severity: "block",
        score: 100,
        reason: `\`amount\` must be a non-negative integer, got "${raw}".`,
      },
    ];
  }

  const amount = BigInt(raw);
  if (amount > I128_MAX) {
    return [
      {
        severity: "block",
        score: 100,
        reason: "`amount` exceeds the i128 range and cannot be a valid token amount.",
      },
    ];
  }

  if (action.method === "approve" && amount === I128_MAX) {
    return [
      {
        severity: "warn",
        score: 60,
        reason: "Unlimited approval: the spender can move every token you hold.",
      },
    ];
  }

  if (amount > config.largeAmountThreshold) {
    return [
      {
        severity: "warn",
        score: 30,
        reason: `\`amount\` ${amount} is above the large-amount threshold of ${config.largeAmountThreshold}.`,
      },
    ];
  }

  return [];
}

export function explorerContractUrl(network: StellarNetwork, contract: string): string {
  const segment = network === "mainnet" ? "public" : "testnet";
  return `https://stellar.expert/explorer/${segment}/contract/${contract}`;
}

export function explorerAccountUrl(network: StellarNetwork, address: string): string {
  const segment = network === "mainnet" ? "public" : "testnet";
  const kind = address.startsWith("C") ? "contract" : "account";
  return `https://stellar.expert/explorer/${segment}/${kind}/${address}`;
}
