import { Shield, Zap, BarChart3, Headphones, Lock, Smartphone } from "lucide-react";
import { Card } from "@/components/ui/card";
import { SectionHeading } from "@/components/ui/section-heading";
import { Reveal } from "@/components/ui/reveal";

const features = [
  { icon: Shield, title: "Protected access", desc: "Account-focused flows and clear security patterns keep sensitive actions intentional and trustworthy." },
  { icon: BarChart3, title: "Clear activity history", desc: "Requests and updates are organized in a clean timeline so users always know what happened and when." },
  { icon: Zap, title: "Fast, responsive experience", desc: "Optimized layouts and lightweight interactions deliver a smooth experience across desktop and mobile." },
  { icon: Headphones, title: "Support in one place", desc: "Get help without leaving the workspace through structured contact and FAQ experiences." },
  { icon: Lock, title: "Privacy-minded design", desc: "Validation, careful data handling, and transparent UI states build confidence at every step." },
  { icon: Smartphone, title: "Installable PWA", desc: "Add Veltrixtoken to your home screen for an app-like experience with offline fallback support." },
];

export function FeaturesSection() {
  return (
    <section className="section-padding">
      <div className="container-shell">
        <Reveal><SectionHeading eyebrow="Why Veltrixtoken" title="Everything you need in a refined wallet workspace" description="Built around clarity, trust, and speed � with the polish users expect from a modern digital product." /></Reveal>
        <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((f, i) => (
            <Reveal key={f.title} delay={i * 0.05}>
              <Card className="h-full p-6 transition duration-200 hover:-translate-y-1 hover:border-primary/20 hover:shadow-[0_20px_40px_rgba(181,18,27,0.08)]">
                <div className="grid h-12 w-12 place-items-center rounded-2xl bg-primary/10 text-primary"><f.icon size={22} /></div>
                <h3 className="mt-5 font-display text-xl font-semibold text-text">{f.title}</h3>
                <p className="mt-3 text-sm leading-6 text-text-muted">{f.desc}</p>
              </Card>
            </Reveal>
          ))}
        </div>
      </div>
    </section>
  );
}
