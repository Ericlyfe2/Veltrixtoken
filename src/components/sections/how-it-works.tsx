import { Reveal } from "@/components/ui/reveal";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";

const steps = [
  { n: "01", title: "Create your account", desc: "Register in minutes with a clean onboarding flow and clear validation." },
  { n: "02", title: "Manage your activity", desc: "Submit requests, review updates, and keep your wallet workspace organized." },
  { n: "03", title: "Get support anytime", desc: "Reach support and find answers quickly through built-in help channels." },
];

export function HowItWorks() {
  return (
    <section className="section-padding bg-surface-muted/60">
      <div className="container-shell">
        <Reveal><SectionHeading eyebrow="How it works" title="A simple flow from sign-up to daily use" description="Veltrixtoken keeps the experience straightforward so users can focus on what matters." /></Reveal>
        <div className="mt-12 grid gap-6 lg:grid-cols-3">
          {steps.map((s, i) => (
            <Reveal key={s.n} delay={i * 0.06}>
              <Card className="relative h-full p-7">
                <div className="font-display text-4xl font-semibold text-primary/20">{s.n}</div>
                <h3 className="mt-3 font-display text-xl font-semibold text-text">{s.title}</h3>
                <p className="mt-3 text-sm leading-6 text-text-muted">{s.desc}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
