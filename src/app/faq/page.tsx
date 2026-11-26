import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { FAQAccordion } from "@/components/sections/faq-accordion";

export const metadata: Metadata = { title: "FAQ", description: "Answers to common questions about Veltrixtoken, security, PWA installation, and support." };

export default function FAQPage() {
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="FAQ" title="Questions, answered clearly" description="Find quick answers about the Veltrixtoken workspace, account experience, and support." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell max-w-4xl">
          <Reveal><FAQAccordion /></Reveal>
        </div>
      </section>
    </PageShell>
  );
}
