/**
 * Stage-based withdrawal gating constants.
 * Shared between server (gate enforcement) and client (UI messaging).
 */

export type Stage = 0 | 1 | 2 | 3 | 4;

/** Members must have deposited at least this ratio of the requested withdrawal. */
export const WITHDRAW_DEPOSIT_RATIO = 0.10;

/** Stage-specific minimum withdrawal amounts, in pesewas. Stages not listed use the global min. */
export const STAGE_MIN_WITHDRAW: Partial<Record<Stage, number>> = {
  2: 1_000_000,  // GH₵ 10,000
  3: 4_000_000,  // GH₵ 40,000
  4: 5_000_000,  // GH₵ 50,000
};

/** Total approved deposits (pesewas) that auto-promotes a neutral member to stage 0. */
export const STAGE_PROMOTE_THRESHOLD = 100_000; // GH₵ 1,000

/** Descriptive message for stage 3 unblock — the deposit threshold the admin references. */
export const STAGE3_UNBLOCK_THRESHOLD = 200_000; // GH₵ 2,000

/** Error codes returned by the withdrawal gates. */
export type WithdrawGateCode =
  | "ACCOUNT_BLOCKED"
  | "STAGE_GATE"
  | "STAGE_MIN_WITHDRAW"
  | "MAX_WITHDRAW"
  | "DEPOSIT_GATE"
  | "INSUFFICIENT_BALANCE";

/** Human-readable gate names for the withdraw screen. */
export const STAGE_LABELS: Record<number, string> = {
  0: "Stage 0 — New",
  1: "Stage 1 — Verified",
  2: "Stage 2 — Active",
  3: "Stage 3 — Locked",
  4: "Stage 4 — VIP",
};

/** Clamp a raw stage value to a valid range or null. */
export function normalizeStage(value: unknown): Stage | null {
  if (value === null || value === undefined) return null;
  const n = Number(value);
  if (!Number.isFinite(n)) return null;
  return Math.max(0, Math.min(4, Math.round(n))) as Stage;
}
