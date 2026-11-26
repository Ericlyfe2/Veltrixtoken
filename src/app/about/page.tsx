import type { Metadata } from "next";
import { PageShell } from "@/components/layout/page-shell";
import { SectionHeading } from "@/components/ui/section-heading";
import { Card } from "@/components/ui/card";
import { Reveal } from "@/components/ui/reveal";
import { Target, Eye, HeartHandshake } from "lucide-react";

export const metadata: Metadata = { title: "About", description: "Learn about Veltrixtoken's mission to deliver a clear, secure, and premium digital wallet workspace." };

const values = [
  { icon: Target, title: "Clarity first", desc: "We design every screen to reduce noise and make important actions easy to understand." },
  { icon: Eye, title: "Trust by design", desc: "From visual hierarchy to validation, we prioritize confidence and transparency in the user experience." },
  { icon: HeartHandshake, title: "Support that cares", desc: "We build helpful touchpoints so users can get answers and move forward without friction." },
];

export default function AboutPage() {
  return (
    <PageShell>
      <section className="section-padding border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.08),_transparent_55%)]">
        <div className="container-shell">
          <Reveal><SectionHeading eyebrow="About Veltrixtoken" title="A modern workspace for digital wallet activity" description="Veltrixtoken was shaped around a simple idea: managing wallet requests and account activity should feel clear, secure, and professional on any device." /></Reveal>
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
                <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight">Built for people who value simplicity and control.</h2>
              </div>
              <div className="text-text-muted leading-7 space-y-4">
                <p>We believe financial interfaces should be calm, legible, and dependable. Veltrixtoken combines thoughtful design with practical workflows so users can track requests, review updates, and get support without confusion.</p>
                <p>Every element � from typography to interaction feedback � is crafted to feel premium while staying accessible and fast.</p>
              </div>
            </Card>
          </Reveal>
        </div>
      </section>
    </PageShell>
  );
}
