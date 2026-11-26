import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";

const hits = new Map<string, { count: number; ts: number }>();
function rateLimit(ip: string) {
  const now = Date.now();
  const windowMs = 60_000;
  const max = 5;
  const rec = hits.get(ip);
  if (!rec || now - rec.ts > windowMs) { hits.set(ip, { count: 1, ts: now }); return true; }
  if (rec.count >= max) return false;
  rec.count++; return true;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    if (!rateLimit(ip)) return NextResponse.json({ ok: false, error: "Too many requests. Please try again later." }, { status: 429 });
    const body = await req.json().catch(() => null);
    const parsed = contactSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ ok: false, error: "Invalid input", issues: parsed.error.flatten().fieldErrors }, { status: 400 });
    }
    // Demo-safe handling: no external email/storage configured. Log minimally on server.
    console.info("[contact]", { ...parsed.data, at: new Date().toISOString() });
    return NextResponse.json({ ok: true, message: "Thanks! Your message was received. We'll get back to you soon." });
  } catch {
    return NextResponse.json({ ok: false, error: "Unexpected server error." }, { status: 500 });
  }
}
