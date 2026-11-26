import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";
import { Card } from "@/components/ui/card";

const stats = [
  { value: "99.9%", label: "Designed uptime mindset" },
  { value: "<2s", label: "Target interaction response" },
  { value: "24/7", label: "Workspace accessibility" },
  { value: "AA", label: "Accessibility target" },
];
export function StatsSection() {
  return (
    <section className="section-padding">
      <div className="container-shell">
        <Reveal><SectionHeading eyebrow="Built for confidence" title="Professional quality in every detail" description="From performance and accessibility to responsive behavior, the experience is engineered for real users." /></Reveal>
        <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {stats.map((s, i) => (
            <Reveal key={s.label} delay={i * 0.05}>
              <Card className="p-6 text-center">
                <div className="font-display text-3xl font-semibold text-primary sm:text-4xl">{s.value}</div>
                <div className="mt-2 text-sm text-text-muted">{s.label}</div>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
