const numberFormat = new Intl.NumberFormat("en-GH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const wholeFormat = new Intl.NumberFormat("en-GH", { maximumFractionDigits: 0 });

/** 125000 -> "GH₵ 1,250.00" */
export function formatMoney(pesewas: number): string {
  return `GH₵ ${numberFormat.format(pesewas / 100)}`;
}

/** 25000 -> "GH₵ 250" (whole cedis) */
export function formatCedis(pesewas: number): string {
  return `GH₵ ${wholeFormat.format(pesewas / 100)}`;
}

/** 10 -> "10×", 2.5 -> "2.5×" */
export function formatRatio(ratio: number): string {
  if (!Number.isFinite(ratio) || ratio <= 0) return "1×";
  const rounded = Math.round(ratio * 100) / 100;
  const text = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2).replace(/0+$/, "").replace(/\.$/, "");
  return `${text}×`;
}

export function formatDateTime(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-GH", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit" }).format(d);
}
