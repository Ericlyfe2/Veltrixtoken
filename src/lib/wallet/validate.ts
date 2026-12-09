export const MAX_SCREENSHOT_BYTES = 5 * 1024 * 1024;
export const SCREENSHOT_TYPES = ["image/jpeg", "image/png", "image/webp"];

export function validateEmail(value: string): string | null {
  const v = value.trim();
  if (!v) return "Enter your email address.";
  if (v.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return "Enter a valid email address.";
  return null;
}

/** Accepts 0XXXXXXXXX or +233XXXXXXXXX (spaces and dashes ignored) and returns 0XXXXXXXXX. */
export function normalizePhone(value: string): string | null {
  const v = value.replace(/[\s-]/g, "");
  if (/^0\d{9}$/.test(v)) return v;
  if (/^\+233\d{9}$/.test(v)) return `0${v.slice(4)}`;
  if (/^233\d{9}$/.test(v)) return `0${v.slice(3)}`;
  return null;
}

export const PHONE_ERROR = "Enter a valid 10-digit phone number, like 0241234567.";

export function validatePassword(value: string): string | null {
  if (value.length < 8) return "Use at least 8 characters.";
  if (value.length > 100) return "Use 100 characters or fewer.";
  return null;
}

export function validatePin(value: string): string | null {
  return /^\d{4}$/.test(value) ? null : "Enter your 4-digit secret code.";
}

/** Token numbers are exactly 12 letters or digits. Returns the upper-case form. */
export function normalizeToken(value: string): string | null {
  const v = value.replace(/[\s-]/g, "").toUpperCase();
  return /^[A-Z0-9]{12}$/.test(v) ? v : null;
}

/** Parses a cedi amount typed by a person (e.g. "1,250.50") into pesewas. */
export function parseCedis(value: string): number | null {
  const v = value.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  const pesewas = Math.round(Number(v) * 100);
  return Number.isSafeInteger(pesewas) && pesewas > 0 ? pesewas : null;
}
