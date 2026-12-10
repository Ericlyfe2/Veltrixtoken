"use client";
import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ImageIcon, LogOut, Trash2, X } from "lucide-react";
import { BrandLogo } from "@/components/app/brand";
import { btnGhost, btnPrimary, Eyebrow, Field, FormMessage, inputClass, Panel, StatusBadge } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { liveMultiplier } from "@/lib/wallet/promotion";
import { adminApi } from "@/lib/api/client";
import { authClient } from "@/lib/auth/client";
import type { AdminData, RequestStatus, WalletRequest } from "@/lib/wallet/types";

export function AdminScreen() {
  const router = useRouter();
  const [data, setData] = useState<AdminData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signedout" | "notfound" | "error">("loading");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const result = await adminApi.overview();
    if (result.ok) {
      setData(result.value);
      setState("ready");
      return;
    }
    if (result.status === 401 || result.status === 409) {
      setState("signedout");
      return;
    }
    if (result.status === 404) {
      setState("notfound");
      return;
    }
    setError(result.error);
    setState("error");
  }, []);

  useEffect(() => {
    let alive = true;
    adminApi.overview().then((result) => {
      if (!alive) return;
      if (result.ok) {
        setData(result.value);
        setState("ready");
      } else if (result.status === 401 || result.status === 409) {
        setState("signedout");
      } else if (result.status === 404) {
        setState("notfound");
      } else {
        setError(result.error);
        setState("error");
      }
    });
    return () => {
      alive = false;
    };
  }, []);

  useEffect(() => {
    if (state === "signedout") router.replace("/auth/login");
  }, [state, router]);

  if (state === "loading" || state === "signedout") {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-text-muted" role="status">
        {state === "signedout" ? "Taking you to sign in…" : "Loading…"}
      </div>
    );
  }

  if (state === "notfound") {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center">
        <div>
          <p className="font-display text-3xl font-extrabold text-text">Not found</p>
          <p className="mt-3 text-sm text-text-muted">This page does not exist.</p>
        </div>
      </div>
    );
  }

  if (state === "error" || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center" role="alert">
        <div>
          <p className="font-display text-2xl font-extrabold text-text">The admin panel could not load.</p>
          <p className="mt-3 text-sm text-text-muted">{error}</p>
          <button type="button" onClick={() => void load()} className={cn(btnPrimary, "mt-5")}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  return <Dashboard data={data} refresh={load} />;
}

/* ---------- dashboard ---------- */

type Tab = "requests" | "packages" | "members" | "tickets";
const TABS: { value: Tab; label: string }[] = [
  { value: "requests", label: "Requests" },
  { value: "packages", label: "Packages & settings" },
  { value: "members", label: "Members" },
  { value: "tickets", label: "Tickets" },
];

function Dashboard({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const router = useRouter();
  const [tab, setTab] = useState<Tab>("requests");
  const pendingDeposits = data.requests.filter((r) => r.type === "deposit" && r.status === "pending").length;
  const pendingWithdrawals = data.requests.filter((r) => r.type === "withdrawal" && r.status === "pending").length;
  const held = data.members.reduce((sum, m) => sum + m.balance, 0);

  async function signOutNow() {
    try {
      await authClient.signOut();
    } catch {
      /* the redirect still leaves the screen */
    }
    router.replace("/");
  }

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-4xl items-center justify-between gap-3 px-4">
          <BrandLogo subtitle="Administration" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={signOutNow} aria-label="Sign out" className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-muted transition hover:border-primary/40 hover:text-primary">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 pb-16 pt-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <Stat label="Pending deposits" value={String(pendingDeposits)} />
          <Stat label="Pending withdrawals" value={String(pendingWithdrawals)} />
          <Stat label="Members" value={String(data.members.length)} />
          <Stat label="Member balances" value={formatMoney(held)} />
          <Stat label="Bonus paid" value={formatMoney(data.promotionTotals.bonusPaid)} />
          <Stat label="Bonus promised" value={formatMoney(data.promotionTotals.bonusPending)} />
        </div>

        <div role="tablist" aria-label="Admin sections" className="flex flex-wrap gap-2">
          {TABS.map((t) => (
            <button
              key={t.value}
              role="tab"
              aria-selected={tab === t.value}
              onClick={() => setTab(t.value)}
              className={cn("rounded-full border px-4 py-2 text-sm font-semibold transition", tab === t.value ? "border-primary bg-primary/20 text-text" : "border-border bg-surface text-text-muted hover:text-text")}
            >
              {t.label}
            </button>
          ))}
        </div>

        {tab === "requests" ? <Requests data={data} refresh={refresh} /> : null}
        {tab === "packages" ? <PackagesAndSettings data={data} refresh={refresh} /> : null}
        {tab === "members" ? <Members data={data} /> : null}
        {tab === "tickets" ? <Tickets data={data} /> : null}
      </main>
    </div>
  );
}

/** The rate that new deposits get right now. */
const liveRate = (settings: AdminData["settings"]) => liveMultiplier(settings.depositMultiplier, settings.promotionEnabled);

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 font-display text-xl font-extrabold text-text">{value}</p>
    </div>
  );
}

/* ---------- requests ---------- */

function Requests({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [status, setStatus] = useState<RequestStatus | "all">("pending");
  const [shot, setShot] = useState<string | null>(null);
  const list = data.requests.filter((r) => status === "all" || r.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <div role="group" aria-label="Filter by status" className="flex flex-wrap gap-2">
        {(["pending", "approved", "rejected", "all"] as const).map((s) => (
          <button
            key={s}
            type="button"
            aria-pressed={status === s}
            onClick={() => setStatus(s)}
            className={cn("rounded-full border px-4 py-2 text-sm font-semibold capitalize transition", status === s ? "border-primary bg-primary/20 text-text" : "border-border bg-background text-text-muted hover:text-text")}
          >
            {s}
          </button>
        ))}
      </div>

      {list.length === 0 ? (
        <Panel>
          <p className="text-sm text-text-muted">No {status === "all" ? "" : `${status} `}requests.</p>
        </Panel>
      ) : (
        <ul className="space-y-4">
          {list.map((r) => (
            <RequestCard key={r.id} data={data} request={r} onShot={setShot} refresh={refresh} />
          ))}
        </ul>
      )}

      {shot ? <Lightbox src={shot} onClose={() => setShot(null)} /> : null}
    </>
  );
}

function RequestCard({ data, request, onShot, refresh }: { data: AdminData; request: WalletRequest; onShot: (src: string) => void; refresh: () => Promise<void> }) {
  const member = data.members.find((m) => m.id === request.memberId);
  const [confirming, setConfirming] = useState<"approved" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [shotPending, setShotPending] = useState(false);
  const deposit = request.type === "deposit";

  async function decide(decision: "approved" | "rejected") {
    setPending(true);
    setError(null);
    const result = await adminApi.decide(request.id, decision, note);
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setConfirming(null);
    await refresh();
  }

  async function openScreenshot() {
    setShotPending(true);
    setError(null);
    const result = await adminApi.screenshotUrl(request.id);
    setShotPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    onShot(result.value.url);
  }

  return (
    <li className="rounded-3xl border border-border bg-surface p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="font-bold text-text">
            {deposit ? "Deposit" : "Withdrawal"} · {formatMoney(request.amount)}
          </p>
          <p className="mt-0.5 font-mono text-xs text-text-muted">{request.ref}</p>
        </div>
        <StatusBadge status={request.status} />
      </div>

      <dl className="mt-4 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
        <Info label="Member" value={member ? member.username : "Deleted member"} />
        <Info label="Wallet" value={member?.walletId ?? "-"} />
        <Info label={deposit ? "Paid from" : "Pay out to"} value={request.phone} />
        {deposit ? <Info label="Token number" value={request.tokenNumber ?? "-"} mono /> : <Info label="Network" value={request.network ?? "-"} />}
        {deposit ? <Info label="Credit if approved" value={formatMoney(request.credit)} /> : null}
        {deposit && request.bonus > 0 ? (
          <Info
            label={request.multiplier === 1 ? "Bonus" : `Bonus (${request.multiplier}× rate)`}
            value={`${formatMoney(request.bonus)} of ${formatMoney(request.credit)}`}
          />
        ) : null}
        <Info label="Submitted" value={formatDateTime(request.createdAt)} />
        {request.decidedAt ? <Info label="Decided" value={formatDateTime(request.decidedAt)} /> : null}
        {request.note ? <Info label="Note" value={request.note} /> : null}
      </dl>

      {deposit && request.hasScreenshot ? (
        <button
          type="button"
          onClick={openScreenshot}
          disabled={shotPending}
          className="group mt-4 flex w-full items-center gap-3 rounded-2xl border border-border bg-background p-2 pr-4 text-left transition hover:border-primary/50 disabled:opacity-60 sm:w-auto"
        >
          <span className="grid h-16 w-16 place-items-center rounded-xl bg-surface-muted text-text-muted">
            <ImageIcon size={20} aria-hidden="true" />
          </span>
          <span className="flex items-center gap-2 text-sm font-semibold text-text">
            <ImageIcon size={16} aria-hidden="true" /> {shotPending ? "Opening screenshot…" : "View payment screenshot"}
          </span>
        </button>
      ) : null}

      {request.status === "pending" ? (
        <div className="mt-5 border-t border-border pt-4">
          {confirming ? (
            <div className="space-y-3">
              <p className="text-sm font-semibold text-text">
                {confirming === "approved"
                  ? deposit
                    ? `Approve and add ${formatMoney(request.credit)} to ${member?.username ?? "the member"}?`
                    : `Approve this withdrawal of ${formatMoney(request.amount)}?`
                  : deposit
                    ? "Reject this deposit? Nothing is credited."
                    : `Reject this withdrawal? ${formatMoney(request.amount)} returns to the member's wallet.`}
              </p>
              {confirming === "rejected" ? (
                <Field label="Note for the member (optional)" htmlFor={`note-${request.id}`}>
                  <input id={`note-${request.id}`} value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="e.g. Screenshot is unclear" className={inputClass} />
                </Field>
              ) : null}
              {error ? <FormMessage tone="error">{error}</FormMessage> : null}
              <div className="grid grid-cols-2 gap-3">
                <button type="button" disabled={pending} onClick={() => decide(confirming)} className={confirming === "approved" ? btnPrimary : cn(btnPrimary, "bg-red-600 hover:bg-red-700")}>
                  {pending ? "Saving…" : `Confirm ${confirming === "approved" ? "approval" : "rejection"}`}
                </button>
                <button type="button" onClick={() => setConfirming(null)} className={btnGhost}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <>
              {error ? <FormMessage tone="error">{error}</FormMessage> : null}
              <div className="mt-3 grid grid-cols-2 gap-3">
                <button type="button" onClick={() => setConfirming("approved")} className={btnPrimary}>
                  <Check size={18} aria-hidden="true" /> Approve
                </button>
                <button type="button" onClick={() => setConfirming("rejected")} className={btnGhost}>
                  <X size={18} aria-hidden="true" /> Reject
                </button>
              </div>
            </>
          )}
        </div>
      ) : null}
    </li>
  );
}

function Info({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase tracking-wider text-text-muted">{label}</dt>
      <dd className={cn("break-words text-text", mono && "font-mono")}>{value}</dd>
    </div>
  );
}

function Lightbox({ src, onClose }: { src: string; onClose: () => void }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div role="dialog" aria-modal="true" aria-label="Payment screenshot" className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4" onClick={onClose}>
      <div className="relative max-h-full max-w-3xl" onClick={(e) => e.stopPropagation()}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="Payment screenshot submitted by the member" className="max-h-[85vh] w-auto rounded-2xl bg-white object-contain" />
        <button type="button" autoFocus onClick={onClose} aria-label="Close screenshot" className="absolute -right-2 -top-2 grid h-10 w-10 place-items-center rounded-full bg-surface text-text shadow-lg">
          <X size={18} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}

/* ---------- packages and settings ---------- */

function PackagesAndSettings({ data, refresh }: { data: AdminData; refresh: () => Promise<void> }) {
  const [cedis, setCedis] = useState("");
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [instructions, setInstructions] = useState(data.settings.paymentInstructions);
  const [whatsapp, setWhatsapp] = useState(data.settings.whatsappNumber);
  const [settingsMsg, setSettingsMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [promotionMsg, setPromotionMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);
  const [multiplier, setMultiplier] = useState(String(data.settings.depositMultiplier));
  const [enabled, setEnabled] = useState(data.settings.promotionEnabled);
  const [busy, setBusy] = useState(false);

  async function onAdd(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(cedis);
    setBusy(true);
    const result = await adminApi.addPackage(n);
    setBusy(false);
    if (!result.ok) {
      setPkgError(result.error);
      return;
    }
    setPkgError(null);
    setCedis("");
    await refresh();
  }

  async function onSave(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const result = await adminApi.saveSettings({
      paymentInstructions: instructions,
      whatsappNumber: whatsapp,
      depositMultiplier: Number(multiplier),
      promotionEnabled: enabled,
    });
    setBusy(false);
    setSettingsMsg(result.ok ? { tone: "success", text: "Saved." } : { tone: "error", text: result.error });
    if (result.ok) await refresh();
  }

  async function onSavePromotion(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const result = await adminApi.saveSettings({
      paymentInstructions: instructions,
      whatsappNumber: whatsapp,
      depositMultiplier: Number(multiplier),
      promotionEnabled: enabled,
    });
    setBusy(false);
    setPromotionMsg(result.ok ? { tone: "success", text: "Promotion saved." } : { tone: "error", text: result.error });
    if (result.ok) await refresh();
  }

  async function toggle(id: string, active: boolean) {
    const result = await adminApi.setPackageActive(id, active);
    if (!result.ok) setPkgError(result.error);
    else await refresh();
  }

  async function remove(id: string) {
    const result = await adminApi.removePackage(id);
    if (!result.ok) setPkgError(result.error);
    else await refresh();
  }

  return (
    <>
      <Panel>
        <Eyebrow>Deposit promotion</Eyebrow>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          A new deposit credits the wallet {liveRate(data.settings)}× the amount paid. The extra part is the promotional
          bonus, and Veltrixtoken pays for it. The rate is copied onto each request when the member submits it, so lowering
          it never changes a deposit that already exists.
        </p>
        <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
          <div className="rounded-2xl border border-border bg-background p-4">
            <dt className="text-xs font-semibold text-text-muted">Bonus paid</dt>
            <dd className="mt-1 font-display text-lg font-extrabold text-text">{formatMoney(data.promotionTotals.bonusPaid)}</dd>
          </div>
          <div className="rounded-2xl border border-border bg-background p-4">
            <dt className="text-xs font-semibold text-text-muted">Bonus promised (pending)</dt>
            <dd className="mt-1 font-display text-lg font-extrabold text-text">{formatMoney(data.promotionTotals.bonusPending)}</dd>
          </div>
        </dl>
        <form onSubmit={onSavePromotion} noValidate className="mt-5 space-y-4">
          <Field label="Credit rate (1 to 100)" htmlFor="multiplier" hint="10 means a member who pays GH₵ 100 gets GH₵ 1,000 in the wallet.">
            <input
              id="multiplier"
              inputMode="numeric"
              value={multiplier}
              onChange={(e) => setMultiplier(e.target.value.replace(/\D/g, ""))}
              className={inputClass}
            />
          </Field>
          <label className="flex items-center gap-3 text-sm font-semibold text-text">
            <input
              type="checkbox"
              checked={enabled}
              onChange={(e) => setEnabled(e.target.checked)}
              className="h-5 w-5 rounded border-border accent-[var(--color-primary)]"
            />
            Promotion is on (when off, every new deposit is credited 1 to 1)
          </label>
          {promotionMsg ? <FormMessage tone={promotionMsg.tone}>{promotionMsg.text}</FormMessage> : null}
          <button type="submit" disabled={busy} className={btnPrimary}>
            Save promotion
          </button>
        </form>
      </Panel>

      <Panel>
        <Eyebrow>Deposit packages</Eyebrow>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          Each package shows the amount to pay and the wallet credit at the current {liveRate(data.settings)}× rate.
        </p>
        <ul className="mt-4 space-y-3">
          {data.packages.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
              <div>
                <p className="font-display text-lg font-extrabold text-text">{formatMoney(p.amount)}</p>
                <p className="text-xs text-text-muted">
                  Credits {formatMoney(p.amount * liveRate(data.settings))} · {p.active ? "Shown to members" : "Hidden from members"}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => toggle(p.id, !p.active)} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-text-muted transition hover:border-primary/40 hover:text-text">
                  {p.active ? "Hide" : "Show"}
                </button>
                <button type="button" onClick={() => remove(p.id)} aria-label={`Remove the ${formatMoney(p.amount)} package`} className="grid h-10 w-10 place-items-center rounded-xl border border-border text-text-muted transition hover:border-red-500/50 hover:text-red-500">
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
          {data.packages.length === 0 ? <li className="text-sm text-text-muted">No packages. Add one below.</li> : null}
        </ul>
        <form onSubmit={onAdd} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label="Add a package (whole cedis)" htmlFor="new-package" error={pkgError}>
              <input id="new-package" inputMode="numeric" value={cedis} onChange={(e) => setCedis(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 300" className={inputClass} />
            </Field>
          </div>
          <button type="submit" disabled={busy} className={cn(btnPrimary, "sm:w-auto")}>
            Add package
          </button>
        </form>
      </Panel>

      <Panel>
        <Eyebrow>Payment and support details</Eyebrow>
        <form onSubmit={onSave} noValidate className="mt-4 space-y-5">
          <Field label="How members should pay" htmlFor="instructions" hint="Shown on the Deposit page. Include the number or account to pay and the network.">
            <textarea id="instructions" value={instructions} onChange={(e) => setInstructions(e.target.value)} rows={4} maxLength={600} className={cn(inputClass, "resize-y")} />
          </Field>
          <Field label="WhatsApp support number" htmlFor="whatsapp" hint="With country code, like 233241234567. Leave empty to hide the WhatsApp button.">
            <input id="whatsapp" inputMode="tel" value={whatsapp} onChange={(e) => setWhatsapp(e.target.value)} className={inputClass} />
          </Field>
          {settingsMsg ? <FormMessage tone={settingsMsg.tone}>{settingsMsg.text}</FormMessage> : null}
          <button type="submit" disabled={busy} className={btnPrimary}>
            Save details
          </button>
        </form>
      </Panel>
    </>
  );
}

/* ---------- members and tickets ---------- */

function Members({ data }: { data: AdminData }) {
  return (
    <Panel>
      {data.members.length === 0 ? (
        <p className="text-sm text-text-muted">No members have registered yet.</p>
      ) : (
        <ul className="space-y-3">
          {[...data.members].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((m) => (
            <li key={m.id} className="rounded-2xl border border-border bg-background p-4 text-sm">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <p className="break-all font-semibold text-text">{m.username}</p>
                <p className="font-display text-lg font-extrabold text-text">{formatMoney(m.balance)}</p>
              </div>
              <p className="mt-1 text-xs text-text-muted">
                {m.phone} · <span className="font-mono">{m.walletId}</span> · joined {formatDateTime(m.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

function Tickets({ data }: { data: AdminData }) {
  const list = [...data.tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Panel>
      {list.length === 0 ? (
        <p className="text-sm text-text-muted">No support tickets.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((t) => (
            <li key={t.id} className="rounded-2xl border border-border bg-background p-4 text-sm">
              <p className="font-semibold text-text">{t.subject}</p>
              <p className="mt-1 whitespace-pre-line text-text-muted">{t.message}</p>
              <p className="mt-2 text-xs text-text-muted">
                {t.memberName ? `${t.memberName} · ${t.memberPhone ?? ""}` : "Deleted member"} · {formatDateTime(t.createdAt)}
              </p>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}
