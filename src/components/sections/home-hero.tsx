import { ShieldCheck, ArrowRight, Activity, Headset, Wallet, Sparkles } from "lucide-react";
import { ButtonLink } from "@/components/ui/button-link";
import { Reveal } from "@/components/ui/reveal";

export function HomeHero() {
  return (
    <section className="relative overflow-hidden border-b border-border bg-[radial-gradient(ellipse_at_top,_rgba(181,18,27,0.10),_transparent_55%),linear-gradient(180deg,_var(--surface)_0%,_var(--background)_100%)]">
      <div className="absolute inset-0 bg-grid opacity-40 [mask-image:linear-gradient(to_bottom,black,transparent)]" aria-hidden="true" />
      <div className="container-shell relative grid gap-12 py-20 lg:grid-cols-[1.05fr_.95fr] lg:items-center lg:py-28">
        <Reveal>
          <p className="inline-flex items-center gap-2 rounded-full border border-primary/15 bg-primary/5 px-4 py-2 text-sm font-semibold text-primary">
            <Sparkles size={16} /> Premium wallet workspace
          </p>
          <h1 className="mt-6 max-w-3xl font-display text-4xl font-semibold tracking-tight text-text sm:text-5xl lg:text-6xl">
            Your money activity.
            <span className="block text-primary">Beautifully organized.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-8 text-text-muted">
            Veltrixtoken brings wallet requests, transaction updates, and direct support into one clear, responsive experience designed for every screen.
          </p>
          <div className="mt-8 flex flex-col gap-3 sm:flex-row">
            <ButtonLink href="/auth/register" size="lg">Create an account <ArrowRight className="ml-2 h-4 w-4" /></ButtonLink>
            <ButtonLink href="/auth/login" variant="secondary" size="lg">Member sign in</ButtonLink>
          </div>
          <div className="mt-8 flex flex-wrap gap-x-6 gap-y-3 text-sm text-text-muted">
            {["Protected account access","Clear request history","Support in one place"].map((item) => (
              <div key={item} className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" />{item}</div>
            ))}
          </div>
        </Reveal>
        <Reveal delay={0.1} className="relative">
          <div className="relative mx-auto max-w-[560px] rounded-[2rem] border border-border bg-surface/80 p-6 shadow-[0_30px_80px_rgba(23,23,23,0.12)] backdrop-blur">
            <div className="absolute -top-4 -right-2 rounded-2xl border border-primary/15 bg-surface px-4 py-3 shadow-lg">
              <div className="text-xs text-text-muted">Experience</div>
              <div className="font-semibold text-text">Simple &amp; focused</div>
            </div>
            <div className="absolute -bottom-4 -left-2 rounded-2xl border border-primary/15 bg-surface px-4 py-3 shadow-lg">
              <div className="text-xs text-text-muted">Available anywhere</div>
              <div className="font-semibold text-text">Mobile ready</div>
            </div>
            <div className="rounded-[1.5rem] bg-gradient-to-br from-[#fff5f5] via-white to-[#fff] p-8 dark:from-[#241315] dark:via-[#1b1b1b] dark:to-[#1b1b1b]">
              <div className="mx-auto grid aspect-square max-w-[360px] place-items-center rounded-full bg-[radial-gradient(circle_at_30%_30%,_#e63946,_#b5121b_55%,_#8b0000)] shadow-[0_25px_60px_rgba(181,18,27,0.35)]">
                <div className="grid h-[72%] w-[72%] place-items-center rounded-full border border-white/25 bg-white/10 backdrop-blur-sm">
                  <svg width="150" height="150" viewBox="0 0 24 24" fill="none" aria-hidden="true" className="text-white"><path d="M12 2l7.5 4.33v11.34L12 22l-7.5-4.33V6.33L12 2Z" stroke="currentColor" strokeWidth="1.2"/><path d="M12 5.2v13.6M6.8 8.9 12 11.9l5.2-3" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/></svg>
                </div>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                {[
                  { icon: Wallet, label: "Wallet requests" },
                  { icon: Activity, label: "Live updates" },
                  { icon: Headset, label: "Direct support" },
                ].map(({ icon: Icon, label }) => (
                  <div key={label} className="rounded-2xl border border-border bg-surface/90 p-4 text-center">
                    <Icon className="mx-auto h-5 w-5 text-primary" />
                    <div className="mt-2 text-sm font-medium text-text">{label}</div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
