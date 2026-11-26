import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { Wallet, ArrowLeftRight, BellRing, ShieldCheck, LineChart, Headset } from "lucide-react";

export const metadata: Metadata = { title: "Services", description: "Explore Veltrixtoken services: wallet workspace, request tracking, notifications, and secure support." };

const services = [
  { icon: Wallet, title: "Wallet workspace", desc: "A unified dashboard for viewing your balance context, recent activity, and key account actions." },
  { icon: ArrowLeftRight, title: "Request management", desc: "Submit and track deposit, withdrawal, or account requests with clear status visibility." },
  { icon: BellRing, title: "Activity updates", desc: "Stay informed with timely status changes and structured transaction history." },
  { icon: ShieldCheck, title: "Secure account access", desc: "Thoughtful authentication flows with validation, clear feedback, and privacy-minded design." },
  { icon: LineChart, title: "Insightful overview", desc: "Understand your activity at a glance through clean summaries and organized records." },
  { icon: Headset, title: "Dedicated support", desc: "Reach the team through a streamlined contact experience and self-serve FAQ resources." },
];

export default function ServicesPage() {
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="Services" title="Tools designed for a smoother wallet experience" description="Every service is built to make digital wallet management clearer, faster, and more reliable." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s, i) => (
            <Reveal key={s.title} delay={i * 0.05}>
              <Card className="h-full p-7 transition duration-200 hover:-translate-y-1 hover:border-primary/20">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><s.icon size={22} /></div>
                <h3 className="mt-5 font-display text-xl font-semibold">{s.title}</h3>
                <p className="mt-3 text-sm leading-6 text-text-muted">{s.desc}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
