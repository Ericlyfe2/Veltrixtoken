import type { ContactInput } from "@/lib/validation";

// Sends contact form messages through the Resend HTTP API. Server only: it reads secrets.
const ENDPOINT = "https://api.resend.com/emails";
// Resend's test sender. It only delivers to the address of the Resend account owner.
const DEFAULT_FROM = "Veltrixtoken contact form <onboarding@resend.dev>";
const TIMEOUT_MS = 10_000;

export type DeliveryResult =
  | { status: "sent" }
  | { status: "not-configured" }
  | { status: "failed"; reason: string };

export async function sendContactEmail({ name, email, subject, message }: ContactInput): Promise<DeliveryResult> {
  const apiKey = process.env.RESEND_API_KEY?.trim();
  const to = process.env.CONTACT_TO_EMAIL?.trim();
  if (!apiKey || !to) return { status: "not-configured" };

  try {
    const res = await fetch(ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
        "User-Agent": "contact-form/1.0",
      },
      body: JSON.stringify({
        from: process.env.CONTACT_FROM_EMAIL?.trim() || DEFAULT_FROM,
        to: [to],
        reply_to: email,
        subject: `[Contact] ${subject.replace(/\s+/g, " ").trim()}`,
        // Plain text only, so nothing a visitor types is rendered as HTML.
        text: `Name: ${name}\nEmail: ${email}\n\n${message}`,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body: { id?: unknown; name?: unknown; message?: unknown } | null = await res.json().catch(() => null);
    if (res.ok && typeof body?.id === "string") return { status: "sent" };
    // Addresses are masked because this string is logged.
    const detail = `${body?.name ?? ""} ${body?.message ?? ""}`.replace(/[^\s<>()]+@[^\s<>()]+/g, "[email]").trim();
    return { status: "failed", reason: `HTTP ${res.status} ${detail}`.trim() };
  } catch (error) {
    return { status: "failed", reason: error instanceof Error ? error.name : "request error" };
  }
}
