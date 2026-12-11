import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { FAQAccordion } from "@/components/sections/faq-accordion";
import { readFaqs } from "@/lib/server/content";

export const metadata: Metadata = { title: "FAQ", description: "Answers to common questions about deposits, wallet credit, withdrawals and support." };

export default async function FAQPage() {
  const faqs = await readFaqs();
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="FAQ" title="Questions, answered clearly" description="Find quick answers about deposits, wallet credit, withdrawals and support." /></Reveal>
        </div>
      </section>
      <section className="section-padding">
        <div className="container-shell max-w-4xl">
          <Reveal><FAQAccordion items={faqs} /></Reveal>
        </div>
      </section>
    </PageShell>
  );
}
