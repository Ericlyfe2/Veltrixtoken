import type { Metadata } from "next";
import { Check } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { ButtonLink } from "@/components/ui/button-link";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Pricing", description: "Simple, transparent Veltrixtoken pricing plans for individuals and growing teams." };

const tiers = [
  { name: "Starter", price: "$0", period: "/month", desc: "For individuals getting started with a clean wallet workspace.", features: ["Personal wallet dashboard", "Basic request tracking", "Email support", "PWA install access", "Standard security controls"], cta: "Create free account", href: "/auth/register", featured: false },
  { name: "Professional", price: "$19", period: "/month", desc: "For active users who want deeper visibility and faster support.", features: ["Everything in Starter", "Priority request updates", "Advanced activity history", "Priority support", "Export-ready reports"], cta: "Get Professional", href: "/auth/register?plan=professional", featured: true },
  { name: "Business", price: "$49", period: "/month", desc: "For teams needing coordination, controls, and dedicated assistance.", features: ["Everything in Professional", "Team access controls", "Dedicated onboarding", "Custom support SLA", "Security review assistance"], cta: "Contact sales", href: "/contact?subject=Business%20plan", featured: false },
];

export default function PricingPage() {
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="Pricing" title="Simple plans with premium value" description="Choose the plan that fits your workflow. Transparent pricing, no hidden complexity." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell grid gap-6 lg:grid-cols-3">
          {tiers.map((t, i) => (
            <Reveal key={t.name} delay={i * 0.05}>
              <Card className={cn("relative h-full p-7", t.featured && "border-primary/40 shadow-[0_20px_50px_rgba(181,18,27,0.15)]")}>
                {t.featured && <div className="absolute -top-3 left-7 rounded-full bg-primary px-3 py-1 text-xs font-semibold text-white">Most popular</div>}
                <h3 className="font-display text-xl font-semibold">{t.name}</h3>
                <div className="mt-4 flex items-end gap-1"><span className="font-display text-4xl font-semibold text-text">{t.price}</span><span className="pb-1 text-text-muted">{t.period}</span></div>
                <p className="mt-3 text-sm leading-6 text-text-muted">{t.desc}</p>
                <ul className="mt-6 space-y-3">
                  {t.features.map((f) => (
                    <li key={f} className="flex items-start gap-3 text-sm text-text-muted"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" /><span>{f}</span></li>
                  ))}
                </ul>
                <ButtonLink href={t.href} variant={t.featured ? "primary" : "secondary"} className="mt-8 w-full">{t.cta}</ButtonLink>
              </Card>
            </Reveal>
          ))}
        </div>
      </section>
    </PageShell>
  );
}
