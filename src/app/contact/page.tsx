import type { Metadata } from "next";
import { Mail, Clock, Shield } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { ContactForm } from "@/components/forms/contact-form";
import { readSiteContent } from "@/lib/server/content";
import { siteConfig } from "@/lib/site";

export const metadata: Metadata = { title: "Contact", description: "Contact Veltrixtoken for help with your account, deposits, withdrawals or general questions." };

export default async function ContactPage({ searchParams }: { searchParams: Promise<{ subject?: string }> }) {
  const sp = await searchParams;
  const subject = typeof sp.subject === "string" ? sp.subject : "";
  const content = await readSiteContent();
  const supportEmail = content.supportEmail || siteConfig.email;
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="Contact" title="We're here to help" description="Have a question or need support? Send us a message and we'll respond with clarity and care." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell grid gap-8 lg:grid-cols-[1fr_1.3fr]">
          <Reveal>
            <div className="space-y-5">
              <Card className="p-6">
                <div className="flex items-start gap-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Mail size={20} /></div><div><h3 className="font-semibold">Email</h3><p className="mt-1 text-sm text-text-muted">{supportEmail}</p></div></div>
              </Card>
              <Card className="p-6">
                <div className="flex items-start gap-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Clock size={20} /></div><div><h3 className="font-semibold">Response window</h3><p className="mt-1 text-sm text-text-muted">Mon–Fri, 9:00–18:00 UTC. We aim to reply within one business day.</p></div></div>
              </Card>
              <Card className="p-6">
                <div className="flex items-start gap-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-primary/10 text-primary"><Shield size={20} /></div><div><h3 className="font-semibold">Privacy note</h3><p className="mt-1 text-sm text-text-muted">Share only information needed to help with your request. Never send passwords or sensitive secrets.</p></div></div>
              </Card>
            </div>
          </Reveal>
          <Reveal delay={0.05}>
            <Card className="p-6 sm:p-8">
              <h2 className="font-display text-2xl font-semibold">Send a message</h2>
              <p className="mt-2 text-sm text-text-muted">All fields are required. We validate your input before submission.</p>
              <div className="mt-6"><ContactForm defaultSubject={subject} /></div>
            </Card>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
