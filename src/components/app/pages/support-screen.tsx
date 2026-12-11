"use client";
import { useState } from "react";
import { ChevronDown, Mail, MessageCircle } from "lucide-react";
import { btnHighlight, Eyebrow, Field, FormMessage, HeroCard, inputClass, Panel } from "@/components/app/ui";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatDateTime } from "@/lib/wallet/format";

const FAQS = [
  { q: "When is my wallet credit added?", a: "After an administrator checks your payment and approves the deposit. Until then the request shows as Pending in Activity." },
  { q: "How much credit do I get?", a: "The Deposit page shows exactly how much wallet credit each package gives before you pay. Credit is added only after an administrator approves the payment." },
  { q: "What is the token number?", a: "The 12-character token or transaction number from your payment. It must be exactly 12 letters or digits and can only be used for one deposit." },
  { q: "Why was my deposit rejected?", a: "Usually the screenshot is unclear, or the amount or token number does not match the payment. The administrator may leave a note on the request. You can submit a new deposit." },
  { q: "What happens when I request a withdrawal?", a: "The amount is held straight away. If the request is approved it is paid out to the phone number you gave. If it is rejected, the amount returns to your wallet." },
  { q: "I forgot my secret code.", a: "Contact support through the form below. Do not send your password or secret code to anyone." },
];

export function SupportScreen() {
  const { data, refresh } = useUser();
  const [open, setOpen] = useState<number | null>(0);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const whatsapp = data.settings.whatsappNumber;
  const supportEmail = data.settings.supportEmail;
  const tickets = data.tickets;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSent(false);
    const result = await api.submitTicket({ subject, message });
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setError(null);
    setSent(true);
    setSubject("");
    setMessage("");
    await refresh();
  }

  return (
    <>
      <HeroCard eyebrow="Support" title="We are here to help.">
        Read the answers below, send a message, or chat on WhatsApp.
      </HeroCard>

      {whatsapp ? (
        <a
          href={`https://wa.me/${whatsapp}`}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-4 rounded-3xl border border-[#25D366]/40 bg-[#25D366]/10 p-5 transition hover:bg-[#25D366]/15"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-[#25D366] text-white">
            <MessageCircle size={24} aria-hidden="true" />
          </span>
          <span>
            <span className="block font-bold text-text">Chat on WhatsApp</span>
            <span className="block text-sm text-text-muted">Opens a conversation with support.</span>
          </span>
        </a>
      ) : null}

      {supportEmail ? (
        <a
          href={`mailto:${supportEmail}`}
          className="flex items-center gap-4 rounded-3xl border border-border bg-surface p-5 transition hover:border-primary/40"
        >
          <span className="grid h-12 w-12 place-items-center rounded-full bg-primary/10 text-primary">
            <Mail size={22} aria-hidden="true" />
          </span>
          <span>
            <span className="block font-bold text-text">Email support</span>
            <span className="block text-sm text-text-muted">{supportEmail}</span>
          </span>
        </a>
      ) : null}

      <Panel>
        <Eyebrow>Common questions</Eyebrow>
        <div className="mt-4 space-y-3">
          {FAQS.map((item, i) => {
            const isOpen = open === i;
            return (
              <div key={item.q} className="rounded-2xl border border-border bg-background">
                <h3>
                  <button type="button" aria-expanded={isOpen} onClick={() => setOpen(isOpen ? null : i)} className="flex w-full items-center justify-between gap-3 px-4 py-4 text-left text-sm font-semibold text-text">
                    {item.q}
                    <ChevronDown size={18} aria-hidden="true" className={cn("shrink-0 text-secondary transition-transform", isOpen && "rotate-180")} />
                  </button>
                </h3>
                {isOpen ? <p className="px-4 pb-4 text-sm leading-6 text-text-muted">{item.a}</p> : null}
              </div>
            );
          })}
        </div>
      </Panel>

      <Panel>
        <Eyebrow>New ticket</Eyebrow>
        <h2 className="mt-3 font-display text-2xl font-extrabold text-text">Send us a message</h2>
        <form onSubmit={onSubmit} noValidate className="mt-5 space-y-5">
          <Field label="Subject" htmlFor="subject">
            <input id="subject" value={subject} onChange={(e) => setSubject(e.target.value)} maxLength={100} placeholder="What do you need help with?" className={inputClass} />
          </Field>
          <Field label="Message" htmlFor="message" hint="Never include your password or secret code.">
            <textarea id="message" value={message} onChange={(e) => setMessage(e.target.value)} maxLength={1000} rows={5} placeholder="Tell us what happened" className={cn(inputClass, "resize-y")} />
          </Field>
          {error ? <FormMessage tone="error">{error}</FormMessage> : null}
          {sent ? <FormMessage tone="success">Your ticket was saved. Support will see it in the admin panel.</FormMessage> : null}
          <button type="submit" className={btnHighlight}>
            Send ticket
          </button>
        </form>
      </Panel>

      {tickets.length ? (
        <Panel>
          <h2 className="font-display text-xl font-extrabold text-text">Your tickets</h2>
          <ul className="mt-4 space-y-3">
            {tickets.map((t) => (
              <li key={t.id} className="rounded-2xl border border-border bg-background p-4">
                <p className="font-semibold text-text">{t.subject}</p>
                <p className="mt-1 whitespace-pre-line text-sm text-text-muted">{t.message}</p>
                {t.adminReply ? (
                  <div className="mt-3 rounded-xl border border-primary/30 bg-primary/10 p-3">
                    <p className="text-[0.65rem] font-bold uppercase tracking-wide text-secondary">Support replied</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-text">{t.adminReply}</p>
                    {t.repliedAt ? <p className="mt-1 text-xs text-text-muted">{formatDateTime(t.repliedAt)}</p> : null}
                  </div>
                ) : null}
                <p className="mt-2 text-xs capitalize text-text-muted">{(t.status ?? "open").replace(/_/g, " ")} · {formatDateTime(t.createdAt)}</p>
              </li>
            ))}
          </ul>
        </Panel>
      ) : null}
    </>
  );
}
