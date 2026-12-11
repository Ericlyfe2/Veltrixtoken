"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  { q: "How much wallet credit do I get for a deposit?", a: "The Deposit page shows exactly how much wallet credit each package gives before you pay. Credit is added only after an administrator checks and approves your payment." },
  { q: "When is my credit added?", a: "Only after an administrator checks your payment screenshot and token number and approves the request. Until then the request shows as Pending." },
  { q: "What if my deposit is rejected?", a: "Nothing is credited. The administrator may leave a note, such as an unclear screenshot, and you can submit a new deposit." },
  { q: "How do withdrawals work?", a: "You request an amount up to your available balance. It is held straight away. If it is approved it is paid out to your phone number, and if it is rejected it returns to your wallet." },
  { q: "Is real money moving on this site?", a: "Not yet. This is a demo build: accounts, balances and requests are stored on the server, but there is no payment connection and no real money moves." },
  { q: "Can I install Veltrixtoken on my phone?", a: "Yes. The site is a Progressive Web App, so supported phones offer to add it to your home screen." },
  { q: "Does the contact form really work?", a: "The form checks your input and sends your message to the site team by email. It only confirms once the email service has accepted the message. If delivery is not set up or fails, it tells you the message was not sent. Messages are passed to Resend, a third-party email service, and are not saved on this site." },
];

export function FAQAccordion({ items }: { items?: { q: string; a: string }[] | null }) {
  const [open, setOpen] = useState<number | null>(0);
  const list = items ?? faqs;
  if (list.length === 0) return <p className="text-center text-sm text-text-muted">No questions have been published yet.</p>;
  return (
    <div className="space-y-4">
      {list.map((item, i) => {
        const isOpen = open === i;
        return (
          <div key={item.q} className="rounded-2xl border border-border bg-surface">
            <button className="flex w-full items-center justify-between gap-4 px-6 py-5 text-left" onClick={() => setOpen(isOpen ? null : i)} aria-expanded={isOpen}>
              <span className="font-medium text-text">{item.q}</span>
              <ChevronDown className={cn("h-5 w-5 shrink-0 text-primary transition-transform", isOpen && "rotate-180")} />
            </button>
            {isOpen && <div className="px-6 pb-5 text-sm leading-6 text-text-muted">{item.a}</div>}
          </div>
        );
      })}
    </div>
  );
}
