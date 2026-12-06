// Shapes shared with MiLedgera-Frontend (`src/types/index.ts`). Keep the two in sync.

/** The verdict PayGuard returns after evaluating a pending transaction. */
export type Verdict = "ALLOW" | "WARN" | "BLOCK";

export type StellarNetwork = "testnet" | "mainnet";

/** A single piece of evidence backing a verdict. */
export interface ChainEvidence {
  label: string;
  value: string;
  sourceUrl?: string;
}

/** The decoded, human-readable form of the call being checked. */
export interface DecodedAction {
  contract: string;
  method: string;
  args: Record<string, string>;
}

/** Body of `POST /checks`. */
export type CheckRequest = DecodedAction;

/** Response of `POST /checks`. */
export interface CheckResult {
  checkId: string;
  checkedAt: string;
  network: StellarNetwork;
  verdict: Verdict;
  riskScore: number;
  decodedAction: DecodedAction;
  evidence: ChainEvidence[];
  reasons: string[];
  deliveryProofId?: string;
}
