import { NextResponse } from "next/server";
import { contactSchema } from "@/lib/validation";
import { sendContactEmail } from "@/lib/contact-email";

const hits = new Map<string, { count: number; ts: number }>();
function rateLimit(ip: string) {
  const now = Date.now();
  const windowMs = 60_000;
  const max = 5;
  for (const [key, value] of hits) if (now - value.ts > windowMs) hits.delete(key);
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
    // Only report success once the email provider has accepted the message.
    // Names, addresses and message text are never logged.
    const result = await sendContactEmail(parsed.data);
    if (result.status === "not-configured") {
      console.error("[contact] not sent: RESEND_API_KEY and CONTACT_TO_EMAIL must be set");
      return NextResponse.json({ ok: false, error: "Your message was not sent. Message delivery is not set up on this site yet." }, { status: 503 });
    }
    if (result.status === "failed") {
      console.error("[contact] delivery failed:", result.reason);
      return NextResponse.json({ ok: false, error: "Your message could not be sent. Please try again later." }, { status: 502 });
    }
    return NextResponse.json({ ok: true, message: "Thanks! Your message was sent. We'll get back to you soon." });
  } catch {
    return NextResponse.json({ ok: false, error: "Unexpected server error." }, { status: 500 });
  }
}
