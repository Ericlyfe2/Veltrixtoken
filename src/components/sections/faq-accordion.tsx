"use client";
import { useState } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const faqs = [
  { q: "What is Veltrixtoken?", a: "Veltrixtoken is a premium digital wallet workspace for managing account activity, requests, and support in one clear interface." },
  { q: "Is Veltrixtoken a real bank or financial institution?", a: "No. Veltrixtoken is a digital workspace experience. Any real financial services, custody, or payment processing would require proper licensing, compliance, and third-party integrations." },
  { q: "Can I install Veltrixtoken on my phone?", a: "Yes. Veltrixtoken is built as a Progressive Web App, so you can install it to your home screen on supported devices for an app-like experience." },
  { q: "Does the contact form really work?", a: "The form checks your input and sends your message to the site team by email. It only confirms once the email service has accepted the message. If delivery is not set up or fails, the form tells you the message was not sent." },
  { q: "How is my data handled?", a: "This is a demo. The sign-in and registration screens send nothing. Contact messages, including your name and email address, are passed to Resend, a third-party email service, and delivered to the site team's inbox. This site does not save them to a database. Please do not include sensitive information." },
  { q: "Do you offer dark mode?", a: "Yes. You can toggle light and dark themes, and your preference is saved on your device." },
];

export function FAQAccordion() {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <div className="space-y-4">
      {faqs.map((item, i) => {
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
