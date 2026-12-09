import type { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import type { RequestStatus } from "@/lib/wallet/types";

/** Small uppercase label with a leading dash, e.g. "— DEPOSIT WORKSPACE". */
export function Eyebrow({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("flex items-center gap-2 text-[0.68rem] font-bold uppercase tracking-[0.22em] text-secondary", className)}>
      <span aria-hidden="true" className="h-px w-6 bg-current" />
      {children}
    </p>
  );
}

/** Crimson gradient banner card used at the top of each screen. */
export function HeroCard({ eyebrow, title, children }: { eyebrow: string; title: React.ReactNode; children?: React.ReactNode }) {
  return (
    <section className="relative overflow-hidden rounded-3xl border border-border bg-gradient-to-br from-primary/35 via-surface to-surface p-6">
      <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-20 h-56 w-56 rounded-full bg-primary/25 blur-3xl" />
      <div className="relative">
        <Eyebrow>{eyebrow}</Eyebrow>
        <h1 className="mt-4 font-display text-3xl font-extrabold leading-tight tracking-tight text-text sm:text-4xl">{title}</h1>
        {children ? <div className="mt-3 text-sm leading-6 text-text-muted">{children}</div> : null}
      </div>
    </section>
  );
}

export function Panel({ children, className }: { children: React.ReactNode; className?: string }) {
  return <section className={cn("rounded-3xl border border-border bg-surface p-5 sm:p-6", className)}>{children}</section>;
}

export function IconBadge({ icon: Icon, tone = "primary" }: { icon: LucideIcon; tone?: "primary" | "green" | "neutral" }) {
  const tones = {
    primary: "bg-primary/15 text-secondary",
    green: "bg-emerald-500/15 text-emerald-500",
    neutral: "bg-surface-soft text-text-muted",
  };
  return (
    <span className={cn("grid h-11 w-11 shrink-0 place-items-center rounded-xl", tones[tone])}>
      <Icon size={20} aria-hidden="true" />
    </span>
  );
}

export const inputClass =
  "w-full rounded-xl border border-border bg-background px-4 py-3.5 text-base text-text placeholder:text-text-muted/70 outline-none transition focus:border-primary focus:ring-2 focus:ring-primary/30 disabled:opacity-60";

export function Field({
  label,
  icon: Icon,
  htmlFor,
  hint,
  error,
  children,
}: {
  label: string;
  icon?: LucideIcon;
  htmlFor: string;
  hint?: string;
  error?: string | null;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={htmlFor} className="mb-2 block text-sm font-semibold text-text">
        {label}
      </label>
      <div className="relative">
        {Icon ? <Icon size={18} aria-hidden="true" className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-text-muted" /> : null}
        {children}
      </div>
      {error ? (
        <p role="alert" className="mt-1.5 text-xs font-medium text-red-500">
          {error}
        </p>
      ) : hint ? (
        <p className="mt-1.5 text-xs text-text-muted">{hint}</p>
      ) : null}
    </div>
  );
}

export const withIcon = "pl-11";

export const btnPrimary =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-primary px-5 py-3.5 text-base font-bold text-white shadow-[0_10px_28px_rgba(181,18,27,0.35)] transition hover:bg-primary-deep disabled:cursor-not-allowed disabled:opacity-60";
export const btnHighlight =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary-accent to-primary px-5 py-3.5 text-base font-bold text-white shadow-[0_10px_28px_rgba(181,18,27,0.35)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60";
export const btnGhost =
  "inline-flex w-full items-center justify-center gap-2 rounded-xl border border-border bg-surface px-5 py-3.5 text-base font-semibold text-text transition hover:border-primary/40 hover:text-primary disabled:cursor-not-allowed disabled:opacity-60";

const STATUS_STYLES: Record<RequestStatus, string> = {
  pending: "bg-amber-500/15 text-amber-500",
  approved: "bg-emerald-500/15 text-emerald-500",
  rejected: "bg-red-500/15 text-red-500",
};
const STATUS_LABEL: Record<RequestStatus, string> = { pending: "Pending", approved: "Approved", rejected: "Rejected" };

export function StatusBadge({ status }: { status: RequestStatus }) {
  return <span className={cn("rounded-full px-3 py-1 text-xs font-bold", STATUS_STYLES[status])}>{STATUS_LABEL[status]}</span>;
}

export function FormMessage({ tone, children }: { tone: "error" | "success"; children: React.ReactNode }) {
  return (
    <p
      role={tone === "error" ? "alert" : "status"}
      className={cn("rounded-xl border px-4 py-3 text-sm font-medium", tone === "error" ? "border-red-500/30 bg-red-500/10 text-red-500" : "border-emerald-500/30 bg-emerald-500/10 text-emerald-500")}
    >
      {children}
    </p>
  );
}
