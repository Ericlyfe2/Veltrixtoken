import Link from "next/link";
import { ArrowRight, FileCheck2, History, LifeBuoy, Lock, ReceiptText, ShieldCheck, Sparkles, UploadCloud, Wallet } from "lucide-react";
import { BrandLogo, Emblem } from "@/components/app/brand";
import { Eyebrow, Panel } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import type { SiteContent } from "@/lib/admin/types";

const chips = [
  { icon: ShieldCheck, label: "Password and secret code sign-in" },
  { icon: History, label: "Clear request history" },
  { icon: LifeBuoy, label: "Support in one place" },
];

const steps = [
  { icon: Wallet, title: "Choose a package", text: "Pick a deposit amount. The wallet credit you will receive is shown before you pay." },
  { icon: UploadCloud, title: "Submit your proof", text: "Enter the token number from your payment and attach a screenshot." },
  { icon: FileCheck2, title: "Wait for verification", text: "An administrator checks the payment. Credit is added only after approval." },
  { icon: ReceiptText, title: "Track everything", text: "Every deposit and withdrawal stays in your activity list with its status." },
];

export function LandingPage({ content }: { content: SiteContent }) {
  return (
    <div className="min-h-screen bg-background">
      {content.announcement ? (
        <p role="status" className="border-b border-primary-deep/40 bg-primary px-4 py-2 text-center text-xs font-semibold text-white">
          {content.announcement}
        </p>
      ) : null}
      <header className="sticky top-0 z-40 border-b border-border/60 bg-background/85 backdrop-blur-xl">
        <div className="mx-auto flex h-[4.5rem] w-full max-w-5xl items-center justify-between gap-3 px-4">
          <BrandLogo subtitle="Digital wallet experience" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <Link
              href="/auth/register"
              className="inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full bg-gradient-to-r from-primary-accent to-primary px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_22px_rgba(181,18,27,0.35)]"
            >
              <Sparkles size={16} aria-hidden="true" /> Get started
            </Link>
          </div>
        </div>
      </header>

      <main>
        <section className="relative overflow-hidden">
          <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-40 h-[28rem] w-[28rem] -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]" />
          <div className="relative mx-auto grid w-full max-w-5xl gap-10 px-4 pb-16 pt-12 md:grid-cols-2 md:items-center md:pt-20">
            <div>
              <Eyebrow>{content.heroSubheading || "Premium wallet workspace"}</Eyebrow>
              <h1 className="mt-6 font-display text-5xl font-extrabold leading-[1.05] tracking-tight text-text sm:text-6xl">
                {content.heroHeadline || (
                  <>
                    Your money activity. <span className="text-secondary">Beautifully organized.</span>
                  </>
                )}
              </h1>
              <p className="mt-6 max-w-md text-base leading-7 text-text-muted">
                {content.heroDescription ||
                  "Veltrixtoken brings wallet requests, transaction updates and direct support into one clear, responsive experience designed for every screen."}
              </p>
              <div className="mt-8 flex flex-col gap-3 sm:max-w-sm">
                <Link href="/auth/register" className="inline-flex items-center justify-center gap-2 rounded-xl bg-primary px-5 py-4 text-base font-bold text-white shadow-[0_12px_30px_rgba(181,18,27,0.4)] transition hover:bg-primary-deep">
                  <ArrowRight size={18} aria-hidden="true" /> Create an account
                </Link>
                <Link href="/auth/login" className="inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-4 text-base font-semibold text-text transition hover:border-primary/40">
                  <Lock size={17} aria-hidden="true" /> Member sign in
                </Link>
              </div>
              <ul className="mt-8 flex flex-wrap gap-x-5 gap-y-3 text-xs font-medium text-text-muted">
                {chips.map(({ icon: Icon, label }) => (
                  <li key={label} className="flex items-center gap-2">
                    <Icon size={15} className="text-secondary" aria-hidden="true" /> {label}
                  </li>
                ))}
              </ul>
            </div>

            <div className="relative">
              <Emblem />
              <div className="animate-float absolute -left-1 top-10 rounded-2xl border border-border bg-surface/85 px-4 py-3 shadow-xl backdrop-blur sm:left-4">
                <p className="text-[0.62rem] uppercase tracking-widest text-text-muted">Experience</p>
                <p className="text-sm font-bold text-text">Simple &amp; focused</p>
              </div>
              <div className="animate-float absolute -right-1 bottom-6 rounded-2xl border border-border bg-surface/85 px-4 py-3 shadow-xl backdrop-blur [animation-delay:1.2s] sm:right-4">
                <p className="text-[0.62rem] uppercase tracking-widest text-text-muted">Available anywhere</p>
                <p className="text-sm font-bold text-text">Mobile ready</p>
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-5xl px-4 pb-20">
          <Eyebrow>How it works</Eyebrow>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight text-text">From payment to wallet credit in four steps</h2>
          <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map(({ icon: Icon, title, text }, i) => (
              <li key={title}>
                <Panel className="h-full">
                  <div className="flex items-center justify-between">
                    <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-secondary">
                      <Icon size={20} aria-hidden="true" />
                    </span>
                    <span className="font-display text-2xl font-extrabold text-text-muted/50">{String(i + 1).padStart(2, "0")}</span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-bold text-text">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-text-muted">{text}</p>
                </Panel>
              </li>
            ))}
          </ol>
        </section>
      </main>

      <footer className="border-t border-border bg-surface-muted">
        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-8 text-sm text-text-muted">
          <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2 font-medium">
            <Link href="/about" className="hover:text-primary">About</Link>
            <Link href="/faq" className="hover:text-primary">FAQ</Link>
            <Link href="/contact" className="hover:text-primary">Contact</Link>
            <Link href="/auth/login" className="hover:text-primary">Member sign in</Link>
            {content.supportEmail ? (
              <a href={`mailto:${content.supportEmail}`} className="hover:text-primary">{content.supportEmail}</a>
            ) : null}
          </nav>
          <p className="max-w-2xl text-xs leading-5">
            {content.footerText || "Demo build: accounts, requests and balances are stored on our servers, but the site does not collect or move real money yet."}
          </p>
          <p className="text-xs">© {new Date().getFullYear()} Veltrixtoken</p>
        </div>
      </footer>
    </div>
  );
}
