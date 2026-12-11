import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { Target, Eye, HeartHandshake } from "lucide-react";
import { readSiteContent } from "@/lib/server/content";

export const metadata: Metadata = { title: "About", description: "How Veltrixtoken works: wallet credit, manual payment checks and a clear request history." };

const values = [
  { icon: Target, title: "Credit shown up front", desc: "The wallet credit for a deposit is calculated from the live rate and shown before you pay. An administrator approves each payment before any credit is added." },
  { icon: Eye, title: "Checked by a person", desc: "Every deposit is reviewed by an administrator against your payment screenshot before any credit is added." },
  { icon: HeartHandshake, title: "Support in reach", desc: "Questions, tickets and WhatsApp chat sit next to your wallet, so help is one tap away." },
];

export default async function AboutPage() {
  const content = await readSiteContent();
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="About Veltrixtoken" title={content.aboutHeading || "A simple token wallet you can follow from start to finish"} description="Choose a package, send your payment proof, and watch each request move from pending to approved or rejected." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell grid gap-6 lg:grid-cols-3">
          {values.map((v, i) => (
            <Reveal key={v.title} delay={i * 0.05}>
              <Card className="h-full p-7">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><v.icon size={22} /></div>
                <h3 className="mt-5 font-display text-xl font-semibold">{v.title}</h3>
                <p className="mt-3 text-sm leading-6 text-text-muted">{v.desc}</p>
              </Card>
            </Reveal>
          ))}
        </div>
        <div className="container-shell mt-12">
          <Reveal>
            <Card className="grid gap-8 p-8 lg:grid-cols-2 lg:p-10">
              <div>
                <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Our mission</p>
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">Clear steps, clear records.</h2>
              </div>
              <div className="text-text-muted leading-7 space-y-4">
                {content.aboutBody ? (
                  <p className="whitespace-pre-line">{content.aboutBody}</p>
                ) : (
                  <p>You pay using the details shown on the Deposit page, enter the token number from your payment and attach a screenshot. An administrator checks it and approves or rejects the request, and your activity list shows the result with its date and reference.</p>
                )}
                <p>This site is currently a demo build. Accounts and requests are stored on the server, and no real money is collected or moved here yet.</p>
              </div>
            </Card>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}

