/** Builds a CSV download. Cells that a spreadsheet would run as a formula are defused. */
export function csvResponse(filename: string, header: string[], rows: (string | number | null)[][]): Response {
  const cell = (value: string | number | null) => {
    let text = value === null ? "" : String(value);
    if (typeof value === "string" && /^[=+\-@\t\r]/.test(text)) text = `'${text}`;
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  const body = [header, ...rows].map((r) => r.map(cell).join(",")).join("\r\n");
  // The byte order mark lets Excel read the file as UTF-8.
  return new Response(`﻿${body}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="${filename}"`,
      "cache-control": "no-store",
    },
  });
}

export const cedis = (pesewas: number | null) => (pesewas === null ? null : (pesewas / 100).toFixed(2));

/** A YYYY-MM-DD query value, or "" when missing or not a real date. */
export function dateParam(value: string | null): string {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return "";
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(value) ? value : "";
}
