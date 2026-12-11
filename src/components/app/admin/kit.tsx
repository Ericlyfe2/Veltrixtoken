"use client";
/** Shared parts of the admin console: layout, inputs, dialogs, toasts, tables and charts. */
import { createContext, useCallback, useContext, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, animate, motion, useReducedMotion } from "framer-motion";
import { AlertTriangle, Check, Inbox, X } from "lucide-react";
import { cn } from "@/lib/utils";

const EASE = [0.22, 1, 0.36, 1] as const;

/* ---------- toast ---------- */

type Toast = { id: number; tone: "success" | "error"; text: string };
const ToastContext = createContext<{ push: (tone: "success" | "error", text: string) => void }>({ push: () => {} });

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [items, setItems] = useState<Toast[]>([]);
  const dismiss = useCallback((id: number) => setItems((list) => list.filter((t) => t.id !== id)), []);
  const push = useCallback(
    (tone: "success" | "error", text: string) => {
      const id = Date.now() + Math.random();
      setItems((list) => [...list.slice(-3), { id, tone, text }]);
      setTimeout(() => dismiss(id), 5000);
    },
    [dismiss],
  );
  const value = useMemo(() => ({ push }), [push]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div aria-live="polite" className="pointer-events-none fixed inset-x-4 bottom-24 z-[70] flex flex-col items-center gap-2 lg:inset-x-auto lg:bottom-6 lg:right-6 lg:items-end">
        <AnimatePresence>
          {items.map((t) => (
            <motion.div
              key={t.id}
              layout
              initial={{ opacity: 0, y: 24, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, x: 60, scale: 0.92 }}
              transition={{ type: "spring", stiffness: 380, damping: 28 }}
              className="pointer-events-auto relative flex w-full max-w-sm items-start gap-3 overflow-hidden rounded-2xl border border-border bg-surface px-4 py-3 text-sm font-medium text-text shadow-2xl"
            >
              <span className={cn("grid h-6 w-6 shrink-0 place-items-center rounded-full text-white", t.tone === "success" ? "bg-emerald-500" : "bg-red-500")}>
                {t.tone === "success" ? <Check size={14} aria-hidden="true" /> : <AlertTriangle size={13} aria-hidden="true" />}
              </span>
              <span className="flex-1">{t.text}</span>
              <button type="button" onClick={() => dismiss(t.id)} aria-label="Dismiss" className="text-text-muted hover:text-text">
                <X size={14} aria-hidden="true" />
              </button>
              <motion.span
                aria-hidden="true"
                className={cn("absolute bottom-0 left-0 h-0.5 w-full origin-left", t.tone === "success" ? "bg-emerald-500" : "bg-red-500")}
                initial={{ scaleX: 1 }}
                animate={{ scaleX: 0 }}
                transition={{ duration: 5, ease: "linear" }}
              />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  return useContext(ToastContext);
}

/* ---------- layout parts ---------- */

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="min-w-0">
        <motion.h1
          initial={{ opacity: 0, x: -18 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.45, ease: EASE }}
          className="font-display text-2xl font-extrabold tracking-tight text-text sm:text-3xl"
        >
          {title}
        </motion.h1>
        <motion.span
          aria-hidden="true"
          initial={{ width: 0 }}
          animate={{ width: 56 }}
          transition={{ duration: 0.6, delay: 0.15, ease: EASE }}
          className="mt-2 block h-1 rounded-full bg-gradient-to-r from-primary to-primary-accent"
        />
        {description ? <p className="mt-2 max-w-2xl text-sm text-text-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex max-w-full flex-wrap gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({ children, className, title, subtitle, actions }: { children: React.ReactNode; className?: string; title?: string; subtitle?: string; actions?: React.ReactNode }) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.05 }}
      transition={{ duration: 0.45, ease: EASE }}
      className={cn("vt-card min-w-0 rounded-2xl border border-border bg-surface p-4 sm:p-5", className)}
    >
      {title ? (
        <div className="mb-3 flex items-start justify-between gap-3">
          <div>
            <h2 className="text-sm font-bold text-text">{title}</h2>
            {subtitle ? <p className="mt-0.5 text-xs text-text-muted">{subtitle}</p> : null}
          </div>
          {actions}
        </div>
      ) : null}
      {children}
    </motion.section>
  );
}

/** Children appear one after another. Wrap each child in <Item>. */
export function Stagger({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.05 } } }}>
      {children}
    </motion.div>
  );
}

export function Item({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <motion.div
      className={cn("min-w-0", className)}
      variants={{
        hidden: { opacity: 0, y: 16, scale: 0.96 },
        show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 260, damping: 22 } },
      }}
    >
      {children}
    </motion.div>
  );
}

/** Counts up to a number such as "42" or "GH₵ 1,250.00". Any other text is shown as it is. */
export function CountUp({ value }: { value: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const previous = useRef(0);
  const reduced = useReducedMotion();

  useEffect(() => {
    const node = ref.current;
    const match = /^(\D{0,6}?)(\d[\d,]*)(\.\d+)?$/.exec(value);
    if (!node || !match || reduced) {
      if (node) node.textContent = value;
      return;
    }
    const [, prefix = "", whole = "0", fraction = ""] = match;
    const target = Number(whole.replace(/,/g, "") + fraction);
    const places = fraction ? fraction.length - 1 : 0;
    const controls = animate(previous.current, target, {
      duration: 0.9,
      ease: EASE,
      onUpdate: (n) => {
        node.textContent = prefix + n.toLocaleString("en-US", { minimumFractionDigits: places, maximumFractionDigits: places });
      },
      onComplete: () => {
        node.textContent = value;
      },
    });
    previous.current = target;
    return () => controls.stop();
  }, [value, reduced]);

  return (
    <>
      <span ref={ref} aria-hidden="true">{value}</span>
      <span className="sr-only">{value}</span>
    </>
  );
}

const STAT_TONES = {
  default: { text: "text-text", chip: "bg-primary/15 text-secondary" },
  warn: { text: "text-amber-500", chip: "bg-amber-500/15 text-amber-500" },
  good: { text: "text-emerald-500", chip: "bg-emerald-500/15 text-emerald-500" },
  bad: { text: "text-red-500", chip: "bg-red-500/15 text-red-500" },
};

export function Stat({
  label,
  value,
  hint,
  tone,
  icon: Icon,
  onClick,
}: {
  label: string;
  value: string;
  hint?: string;
  tone?: "warn" | "good" | "bad";
  icon?: React.ComponentType<{ size?: number }>;
  onClick?: () => void;
}) {
  const style = STAT_TONES[tone ?? "default"];
  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[0.68rem] font-semibold uppercase tracking-wide text-text-muted">{label}</p>
        {Icon ? (
          <span aria-hidden="true" className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-xl transition-transform duration-300 group-hover:rotate-6 group-hover:scale-110", style.chip)}>
            <Icon size={15} />
          </span>
        ) : null}
      </div>
      <p className={cn("mt-1 break-words font-display text-lg font-extrabold tabular-nums sm:text-xl", style.text)}>
        <CountUp value={value} />
      </p>
      {hint ? <p className="mt-0.5 text-xs text-text-muted">{hint}</p> : null}
    </>
  );
  const className = "vt-card vt-lift group block h-full w-full rounded-2xl border border-border bg-surface p-3.5 text-left sm:p-4";
  return onClick ? (
    <button type="button" onClick={onClick} className={className}>
      {body}
    </button>
  ) : (
    <div className={className}>{body}</div>
  );
}

export function Empty({ children }: { children: React.ReactNode }) {
  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border bg-background px-4 py-8 text-center text-sm text-text-muted">
      <motion.span aria-hidden="true" animate={{ y: [0, -5, 0] }} transition={{ duration: 2.6, repeat: Infinity, ease: "easeInOut" }}>
        <Inbox size={22} />
      </motion.span>
      <p>{children}</p>
    </motion.div>
  );
}

/** Shimmering placeholder rows while data is on its way. */
export function Loading({ label = "Loading…" }: { label?: string }) {
  return (
    <div role="status" className="space-y-3 py-2">
      <span className="sr-only">{label}</span>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="vt-skeleton h-20 rounded-2xl" />
        ))}
      </div>
      <div className="vt-skeleton h-40 rounded-2xl" />
    </div>
  );
}

export function ErrorBox({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <motion.div
      role="alert"
      initial={{ opacity: 0, x: 0 }}
      animate={{ opacity: 1, x: [0, -8, 8, -5, 5, 0] }}
      transition={{ duration: 0.45 }}
      className="rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-600 dark:text-red-400"
    >
      <p>{message}</p>
      {onRetry ? (
        <button type="button" onClick={onRetry} className="mt-2 font-bold underline">
          Try again
        </button>
      ) : null}
    </motion.div>
  );
}

export function Pager({ page, pages, total, noun, onPage }: { page: number; pages: number; total: number; noun: string; onPage: (page: number) => void }) {
  return (
    <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
      <span>
        {total} {noun}
        {total === 1 ? "" : "s"} · page {page} of {pages}
      </span>
      <div className="flex gap-2">
        <button type="button" disabled={page <= 1} onClick={() => onPage(page - 1)} className={cn(buttonQuiet, "py-1.5")}>
          Previous
        </button>
        <button type="button" disabled={page >= pages} onClick={() => onPage(page + 1)} className={cn(buttonQuiet, "py-1.5")}>
          Next
        </button>
      </div>
    </div>
  );
}

/** A row of choices with a pill that slides to the selected one. */
export function Segmented<T extends string>({ options, value, onChange, label }: { options: { value: T; label: string }[]; value: T; onChange: (value: T) => void; label: string }) {
  const id = useId();
  return (
    <div role="group" aria-label={label} className="vt-scroll-x flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-border bg-surface p-1">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn("relative shrink-0 rounded-xl px-3 py-1.5 text-xs font-bold transition-colors", value === o.value ? "text-white" : "text-text-muted hover:text-text")}
        >
          {value === o.value ? (
            <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-xl bg-primary shadow-[0_6px_16px_-6px_var(--primary)]" transition={{ type: "spring", stiffness: 420, damping: 32 }} />
          ) : null}
          <span className="relative">{o.label}</span>
        </button>
      ))}
    </div>
  );
}

/* ---------- inputs ---------- */

export const input =
  "vt-field w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm text-text placeholder:text-text-muted/70 outline-none transition focus:border-primary focus:ring-4 focus:ring-primary/20 disabled:opacity-60";

export const button =
  "vt-shine inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-white shadow-[0_8px_20px_-10px_var(--primary)] transition hover:brightness-110 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonQuiet =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 py-2.5 text-sm font-semibold text-text transition hover:border-primary/40 hover:text-primary active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60";

export const buttonDanger =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-2.5 text-sm font-semibold text-red-600 transition hover:bg-red-500/20 active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60 dark:text-red-400";

export function Label({ children, htmlFor }: { children: React.ReactNode; htmlFor?: string }) {
  return (
    <label htmlFor={htmlFor} className="mb-1.5 block text-xs font-semibold text-text">
      {children}
    </label>
  );
}

export function Badge({ children, tone = "neutral" }: { children: React.ReactNode; tone?: "neutral" | "good" | "warn" | "bad" | "info" }) {
  const tones = {
    neutral: "bg-surface-soft text-text-muted",
    good: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400",
    warn: "bg-amber-500/15 text-amber-600 dark:text-amber-400",
    bad: "bg-red-500/15 text-red-600 dark:text-red-400",
    info: "bg-primary/15 text-primary",
  };
  return <span className={cn("inline-block whitespace-nowrap rounded-full px-2.5 py-1 text-[0.7rem] font-bold capitalize", tones[tone])}>{children}</span>;
}

export const statusTone = (status: string) => (status === "approved" ? "good" : status === "rejected" ? "bad" : "warn");

/* ---------- dialogs ---------- */

// Only the top dialog reacts to Escape and holds keyboard focus.
const overlays: string[] = [];

function Overlay({ label, onClose, children, className }: { label: string; onClose?: () => void; children: React.ReactNode; className?: string }) {
  const id = useId();
  const ref = useRef<HTMLDivElement>(null);
  const close = useRef(onClose);
  useEffect(() => {
    close.current = onClose;
  });

  useEffect(() => {
    overlays.push(id);
    const before = document.activeElement as HTMLElement | null;
    const panel = ref.current;
    if (panel && !panel.contains(document.activeElement)) panel.focus();
    const scroll = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const onKey = (e: KeyboardEvent) => {
      if (overlays[overlays.length - 1] !== id) return;
      if (e.key === "Escape") close.current?.();
      if (e.key !== "Tab" || !panel) return;
      const items = [...panel.querySelectorAll<HTMLElement>('a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]')];
      const first = items[0];
      const last = items[items.length - 1];
      if (!first || !last) return;
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      overlays.splice(overlays.indexOf(id), 1);
      document.body.style.overflow = scroll;
      before?.focus?.();
    };
  }, [id]);

  // A sheet from the bottom on phones, a centred panel on larger screens.
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-[60] flex items-end justify-center bg-black/65 backdrop-blur-sm sm:items-center sm:p-6"
      onClick={onClose}
    >
      <motion.div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
        initial={{ y: 80, scale: 0.96, opacity: 0 }}
        animate={{ y: 0, scale: 1, opacity: 1 }}
        exit={{ y: 60, scale: 0.97, opacity: 0 }}
        transition={{ type: "spring", stiffness: 340, damping: 30 }}
        className={cn("max-h-[92dvh] w-full overflow-y-auto overscroll-contain rounded-t-3xl border border-border bg-surface pb-[env(safe-area-inset-bottom)] shadow-2xl outline-none sm:rounded-3xl", className)}
        onClick={(e) => e.stopPropagation()}
      >
        <span aria-hidden="true" className="mx-auto mt-2 block h-1 w-10 rounded-full bg-border sm:hidden" />
        {children}
      </motion.div>
    </motion.div>
  );
}

export function Confirm({
  open,
  title,
  body,
  confirmLabel = "Confirm",
  danger,
  busy,
  onConfirm,
  onCancel,
  children,
}: {
  open: boolean;
  title: string;
  body?: string;
  confirmLabel?: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  children?: React.ReactNode;
}) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <AnimatePresence>
      {open ? (
        <Overlay label={title} onClose={busy ? undefined : onCancel} className="max-w-md">
          <div className="p-5">
            <h2 className="font-display text-lg font-extrabold text-text">{title}</h2>
            {body ? <p className="mt-2 text-sm leading-6 text-text-muted">{body}</p> : null}
            {children ? <div className="mt-3 space-y-3">{children}</div> : null}
            <div className="mt-5 grid grid-cols-2 gap-3">
              <button type="button" onClick={onConfirm} disabled={busy} className={danger ? cn(button, "bg-red-600") : button}>
                {busy ? "Working…" : confirmLabel}
              </button>
              <button type="button" onClick={onCancel} disabled={busy} className={buttonQuiet}>
                Cancel
              </button>
            </div>
          </div>
        </Overlay>
      ) : null}
    </AnimatePresence>,
    document.body,
  );
}

/** `onClose` left out means the dialog cannot be dismissed. */
export function Modal({ title, onClose, children }: { title: string; onClose?: () => void; children: React.ReactNode }) {
  if (typeof document === "undefined") return null;
  return createPortal(
    <Overlay label={title} onClose={onClose} className="max-w-2xl">
      <div className="sticky top-0 z-10 flex items-center justify-between gap-3 border-b border-border bg-surface px-5 py-4">
        <h2 className="min-w-0 break-words font-display text-lg font-extrabold text-text">{title}</h2>
        {onClose ? (
          <button type="button" onClick={onClose} aria-label="Close" className="grid h-9 w-9 shrink-0 place-items-center rounded-lg border border-border text-text-muted transition hover:rotate-90 hover:text-text">
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <div className="p-5">{children}</div>
    </Overlay>,
    document.body,
  );
}

/* ---------- charts (plain SVG, no dependency) ---------- */

type Point = { day: string; value: number };

const shortDay = (day: string) =>
  new Date(`${day}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });

/** Area chart. Hover, touch or use the arrow keys to read a day. */
export function TrendChart({ data, height = 140, label, format = String }: { data: Point[]; height?: number; label: string; format?: (value: number) => string }) {
  const [active, setActive] = useState<number | null>(null);
  const gradient = useId();
  if (data.length === 0) return <Empty>No data for this period.</Empty>;

  const max = Math.max(1, ...data.map((d) => d.value));
  const x = (i: number) => (data.length > 1 ? (i / (data.length - 1)) * 100 : 50);
  const y = (v: number) => 96 - (v / max) * 90;
  // One day is drawn as a flat line, so there is still something to see.
  const coords = data.length > 1 ? data.map((d, i) => [x(i), y(d.value)]) : [[0, y(data[0]!.value)], [100, y(data[0]!.value)]];
  const line = coords.map(([a, b], i) => `${i ? "L" : "M"}${a!.toFixed(2)},${b!.toFixed(2)}`).join(" ");
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const point = active === null ? null : data[active];

  const pick = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect();
    const ratio = Math.min(1, Math.max(0, (e.clientX - box.left) / box.width));
    setActive(Math.round(ratio * (data.length - 1)));
  };

  return (
    <figure>
      <p className="mb-2 text-xs text-text-muted">
        <strong className="font-display text-base font-extrabold tabular-nums text-text">{format(point ? point.value : total)}</strong>{" "}
        {point ? shortDay(point.day) : "in this period"}
      </p>
      <div
        role="img"
        aria-label={`${label}. Total ${format(total)}.`}
        tabIndex={0}
        className="relative touch-pan-y rounded-lg"
        style={{ height }}
        onPointerMove={pick}
        onPointerDown={pick}
        onPointerLeave={() => setActive(null)}
        onBlur={() => setActive(null)}
        onKeyDown={(e) => {
          if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
          e.preventDefault();
          setActive((i) => Math.min(data.length - 1, Math.max(0, (i ?? data.length - 1) + (e.key === "ArrowLeft" ? -1 : 1))));
        }}
      >
        <motion.svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          className="absolute inset-0 h-full w-full text-primary"
          initial={{ clipPath: "inset(0 100% 0 0)" }}
          animate={{ clipPath: "inset(0 0% 0 0)" }}
          transition={{ duration: 1.1, ease: EASE }}
          aria-hidden="true"
        >
          <defs>
            <linearGradient id={gradient} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="currentColor" stopOpacity="0.4" />
              <stop offset="100%" stopColor="currentColor" stopOpacity="0" />
            </linearGradient>
          </defs>
          {[24, 48, 72].map((g) => (
            <line key={g} x1="0" x2="100" y1={g} y2={g} stroke="var(--border)" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" />
          ))}
          <path d={`${line} L100,100 L0,100 Z`} fill={`url(#${gradient})`} />
          <path d={line} fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </motion.svg>
        {point && active !== null ? (
          <>
            <span aria-hidden="true" className="absolute inset-y-0 w-px bg-primary/50" style={{ left: `${x(active)}%` }} />
            <span aria-hidden="true" className="absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-primary shadow-lg" style={{ left: `${x(active)}%`, top: `${y(point.value)}%` }} />
          </>
        ) : null}
      </div>
      <figcaption className="mt-1 flex justify-between text-[0.65rem] text-text-muted">
        <span>{shortDay(data[0]!.day)}</span>
        <span>{shortDay(data[data.length - 1]!.day)}</span>
      </figcaption>
    </figure>
  );
}

export function Bars({ data, label, height = 140 }: { data: Point[]; label: string; height?: number }) {
  const [active, setActive] = useState<number | null>(null);
  if (data.length === 0) return <Empty>No data for this period.</Empty>;
  const max = Math.max(1, ...data.map((d) => d.value));
  const total = data.reduce((sum, d) => sum + d.value, 0);
  const point = active === null ? null : data[active];
  return (
    <figure>
      <p className="mb-2 text-xs text-text-muted">
        <strong className="font-display text-base font-extrabold tabular-nums text-text">{point ? point.value : total}</strong>{" "}
        {point ? shortDay(point.day) : "in this period"}
      </p>
      <div className="flex items-end" style={{ height, gap: data.length > 60 ? 0 : 2 }} role="img" aria-label={`${label}. Total ${total}.`} onPointerLeave={() => setActive(null)}>
        {data.map((d, i) => (
          <div key={d.day} className="flex h-full flex-1 items-end justify-center" onPointerEnter={() => setActive(i)} onPointerDown={() => setActive(i)}>
            <motion.div
              className={cn("w-full max-w-10 rounded-t-md bg-gradient-to-t from-primary/50 to-primary-accent", active !== null && active !== i && "opacity-40")}
              initial={{ height: 0 }}
              animate={{ height: `${d.value ? Math.max(6, (d.value / max) * 100) : 1.5}%` }}
              transition={{ duration: 0.6, delay: Math.min(0.7, i * (0.7 / data.length)), ease: EASE }}
            />
          </div>
        ))}
      </div>
      <figcaption className="mt-1 flex justify-between text-[0.65rem] text-text-muted">
        <span>{shortDay(data[0]!.day)}</span>
        <span>{shortDay(data[data.length - 1]!.day)}</span>
      </figcaption>
    </figure>
  );
}

/** A ring with a legend, for parts of a whole. */
export function Donut({ parts, label }: { parts: { name: string; value: number; color: string }[]; label: string }) {
  const total = parts.reduce((sum, p) => sum + p.value, 0);
  // Where each arc starts, as a share of the ring.
  const arcs = parts.map((p, i) => ({
    ...p,
    share: total ? p.value / total : 0,
    start: total ? parts.slice(0, i).reduce((sum, q) => sum + q.value, 0) / total : 0,
  }));
  return (
    <div className="flex items-center gap-5" role="img" aria-label={`${label}: ${parts.map((p) => `${p.name} ${p.value}`).join(", ")}`}>
      <div className="relative h-28 w-28 shrink-0">
        <svg viewBox="0 0 42 42" className="h-full w-full -rotate-90" aria-hidden="true">
          <circle cx="21" cy="21" r="15.915" fill="none" stroke="var(--surface-soft)" strokeWidth="5" />
          {arcs.map((a) =>
            a.share > 0 ? (
              <motion.circle
                key={a.name}
                cx="21"
                cy="21"
                r="15.915"
                fill="none"
                stroke={a.color}
                strokeWidth="5"
                strokeDashoffset={-a.start * 100}
                initial={{ strokeDasharray: "0 100" }}
                animate={{ strokeDasharray: `${a.share * 100} ${100 - a.share * 100}` }}
                transition={{ duration: 0.9, delay: 0.15 + a.start * 0.5, ease: EASE }}
              />
            ) : null,
          )}
        </svg>
        <span className="absolute inset-0 grid place-items-center font-display text-xl font-extrabold text-text">{total}</span>
      </div>
      <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
        {parts.map((p) => (
          <li key={p.name} className="flex items-center justify-between gap-2">
            <span className="flex items-center gap-2 text-text-muted">
              <span aria-hidden="true" className="h-2.5 w-2.5 rounded-full" style={{ background: p.color }} />
              {p.name}
            </span>
            <strong className="tabular-nums text-text">{p.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

/** Horizontal bars with a name on each row. */
export function Meters({ rows }: { rows: { label: string; count: number }[] }) {
  const max = Math.max(1, ...rows.map((r) => r.count));
  return (
    <ul className="space-y-3">
      {rows.map((r, i) => (
        <li key={r.label}>
          <div className="mb-1 flex justify-between text-xs">
            <span className="text-text-muted">{r.label}</span>
            <strong className="tabular-nums text-text">{r.count}</strong>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-surface-soft">
            <motion.div
              className="h-full rounded-full bg-gradient-to-r from-primary to-primary-accent"
              initial={{ width: 0 }}
              animate={{ width: `${(r.count / max) * 100}%` }}
              transition={{ duration: 0.8, delay: i * 0.08, ease: EASE }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

/* ---------- table shell ---------- */

export function TableWrap({ children }: { children?: React.ReactNode }) {
  const ref = useRef<HTMLTableElement>(null);
  // On phones each row is a card, so every cell needs its column name.
  useLayoutEffect(() => {
    const table = ref.current;
    if (!table) return;
    const names = [...table.querySelectorAll("thead th")].map((th) => th.textContent?.trim() ?? "");
    for (const row of table.querySelectorAll("tbody tr")) {
      [...row.children].forEach((cell, i) => cell.setAttribute("data-label", names[i] ?? ""));
    }
  });
  return (
    <div className="sm:overflow-x-auto">
      <table ref={ref} className="vt-table w-full border-collapse text-left text-sm">
        {children}
      </table>
    </div>
  );
}

export function Th({ children, className }: { children?: React.ReactNode; className?: string }) {
  return <th className={cn("border-b border-border pb-2 pr-3 text-[0.7rem] font-bold uppercase tracking-wide text-text-muted", className)}>{children}</th>;
}

export function Td({ children, className }: { children?: React.ReactNode; className?: string }) {
  // The wrapper keeps several elements stacked together when the cell is a flex row on phones.
  return (
    <td className={cn("border-b border-border/60 py-2.5 pr-3 align-middle text-text", className)}>
      <div className="min-w-0">{children}</div>
    </td>
  );
}
