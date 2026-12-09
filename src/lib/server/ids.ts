import { randomBytes } from "node:crypto";

const REF_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Human reference, e.g. DEP-7K2M9QXA */
export function requestRef(prefix: "DEP" | "WDR"): string {
  let out = "";
  const bytes = randomBytes(8);
  for (const b of bytes) out += REF_ALPHABET[b % REF_ALPHABET.length];
  return `${prefix}-${out}`;
}

/** Wallet identity, e.g. VTX-WAL-840192 */
export function walletId(): string {
  let digits = "";
  for (const b of randomBytes(6)) digits += String(b % 10);
  return `VTX-WAL-${digits}`;
}

/** Storage key for a deposit screenshot. */
export function screenshotKey(memberId: string): string {
  return `deposits/${memberId}/${Date.now()}-${randomBytes(6).toString("hex")}.jpg`;
}
