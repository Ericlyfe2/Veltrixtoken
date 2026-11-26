import { ButtonLink } from "@/components/ui/button-link";
import { Reveal } from "@/components/ui/reveal";
export function CTASection() {
  return (
    <section className="section-padding pt-0">
      <div className="container-shell">
        <Reveal>
          <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-primary-deep via-primary to-primary-accent px-6 py-12 text-white sm:px-10 lg:px-14 lg:py-16">
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(255,255,255,0.25),transparent_35%)]" aria-hidden="true" />
            <div className="relative max-w-3xl">
              <p className="text-sm font-semibold uppercase tracking-[0.2em] text-white/80">Ready to get started?</p>
              <h2 className="mt-3 font-display text-3xl font-semibold tracking-tight sm:text-4xl lg:text-5xl">Build a clearer, more confident wallet experience.</h2>
              <p className="mt-4 max-w-2xl text-base leading-7 text-white/90">Join Veltrixtoken and bring your account activity, requests, and support into one polished workspace.</p>
              <div className="mt-8 flex flex-col gap-3 sm:flex-row">
                <ButtonLink href="/auth/register" variant="secondary" size="lg" className="border-white/20 bg-white text-primary hover:bg-white/95 hover:text-primary-deep">Create account</ButtonLink>
                <ButtonLink href="/contact" variant="ghost" size="lg" className="border border-white/30 text-white hover:bg-white/10 hover:text-white">Talk to support</ButtonLink>
              </div>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}
