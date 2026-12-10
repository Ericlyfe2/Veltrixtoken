/**
 * The one place the deposit promotion is defined.
 *
 * Total wallet credit = amount paid x the multiplier. The multiplier that applies
 * to a deposit is copied onto the request when the deposit is created, and the
 * administrator can change the live value in settings.
 */

export const DEPOSIT_CREDIT_MULTIPLIER = 10;
export const MIN_DEPOSIT_MULTIPLIER = 1;
export const MAX_DEPOSIT_MULTIPLIER = 100;

export interface DepositCredit {
  /** Money the member paid, in pesewas. */
  amount: number;
  /** Promotional part added by Veltrixtoken, in pesewas. */
  bonus: number;
  /** amount + bonus, in pesewas. */
  credit: number;
  /** The multiplier that was used. */
  multiplier: number;
}

export function clampMultiplier(value: number): number {
  if (!Number.isFinite(value)) return DEPOSIT_CREDIT_MULTIPLIER;
  return Math.min(MAX_DEPOSIT_MULTIPLIER, Math.max(MIN_DEPOSIT_MULTIPLIER, Math.round(value)));
}

/** Turns the live settings into the rate that actually applies right now. */
export function liveMultiplier(multiplier: number, enabled: boolean): number {
  return enabled ? clampMultiplier(multiplier) : 1;
}

export function depositCredit(amount: number, multiplier: number, enabled = true): DepositCredit {
  const rate = liveMultiplier(multiplier, enabled);
  const credit = amount * rate;
  return { amount, bonus: credit - amount, credit, multiplier: rate };
}

/** Shown next to every deposit figure, so the bonus is never mistaken for money paid. */
export const PROMOTION_NOTE =
  "The bonus is promotional wallet credit that Veltrixtoken adds. It is not money you paid. Veltrixtoken pays for every bonus itself.";
