"use client";
import { useEffect, useState } from "react";
import { Check, ImageIcon, KeyRound, LogOut, Trash2, X } from "lucide-react";
import { BrandLogo } from "@/components/app/brand";
import { btnGhost, btnHighlight, btnPrimary, Eyebrow, Field, FormMessage, inputClass, Panel, StatusBadge, withIcon } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { cn } from "@/lib/utils";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import {
  addPackage,
  adminSetup,
  adminSignIn,
  adminSignOut,
  decideRequest,
  removePackage,
  saveSettings,
  setPackageActive,
  useAdminSession,
  useDb,
} from "@/lib/wallet/store";
import type { Db, RequestStatus, WalletRequest } from "@/lib/wallet/types";

export function AdminScreen() {
  const db = useDb();
  const session = useAdminSession();

  if (!db || session === null) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-text-muted" role="status">
        Loading…
      </div>
    );
  }
  if (!db.settings.admin) return <Gate mode="setup" />;
  if (!session) return <Gate mode="signin" />;
  return <Dashboard db={db} />;
}

/* ---------- passcode gate ---------- */

function Gate({ mode }: { mode: "setup" | "signin" }) {
  const [code, setCode] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const setup = mode === "setup";

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (setup && code !== confirm) {
      setError("The two passcodes do not match.");
      return;
    }
    setPending(true);
    const result = setup ? await adminSetup(code) : await adminSignIn(code);
    setPending(false);
    if (!result.ok) setError(result.error);
  }

  return (
    <div className="relative min-h-screen bg-background">
      <div className="mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6">
        <div className="flex items-center justify-between">
          <BrandLogo subtitle="Administration" />
          <ThemeToggle />
        </div>
        <div className="my-auto py-10">
          <Eyebrow>Admin panel</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-text">{setup ? "Set the admin passcode." : "Admin sign in."}</h1>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            {setup
              ? "Nobody has set an admin passcode in this browser yet, so you choose it now. Keep it private."
              : "Enter the admin passcode to review deposits and withdrawals."}
          </p>
          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            <Field label="Admin passcode" icon={KeyRound} htmlFor="code" hint={setup ? "At least 8 characters." : undefined}>
              <input id="code" type="password" autoComplete={setup ? "new-password" : "current-password"} value={code} onChange={(e) => setCode(e.target.value)} className={cn(inputClass, withIcon)} />
            </Field>
            {setup ? (
              <Field label="Repeat the passcode" icon={KeyRound} htmlFor="confirm">
                <input id="confirm" type="password" autoComplete="new-password" value={confirm} onChange={(e) => setConfirm(e.target.value)} className={cn(inputClass, withIcon)} />
              </Field>
            ) : null}
            {error ? <FormMessage tone="error">{error}</FormMessage> : null}
            <button type="submit" disabled={pending} className={btnHighlight}>
              {pending ? "Please wait…" : setup ? "Save passcode" : "Sign in"}
            </button>
          </form>
          <p className="mt-5 text-xs leading-5 text-text-muted">
            Demo build: this passcode only protects this browser&apos;s saved data. It is not server security, so a real launch needs a proper admin login on a server.
          </p>
        </div>
      </div>
    </div>
  );
}

/* ---------- dashboard ---------- */

type Tab = "requests" | "packages" | "members" | "tickets";
const TABS: { value: Tab; label: string }[] = [
  { value: "requests", label: "Requests" },
  { value: "packages", label: "Packages & settings" },
  { value: "members", label: "Members" },
  { value: "tickets", label: "Tickets" },
];

function Dashboard({ db }: { db: Db }) {
  const [tab, setTab] = useState<Tab>("requests");
  const pendingDeposits = db.requests.filter((r) => r.type === "deposit" && r.status === "pending").length;
  const pendingWithdrawals = db.requests.filter((r) => r.type === "withdrawal" && r.status === "pending").length;
  const held = db.members.reduce((sum, m) => sum + m.balance, 0);

  return (
    <div className="min-h-screen bg-background">
      <header className="sticky top-0 z-30 border-b border-border/60 bg-background/90 backdrop-blur-xl">
        <div className="mx-auto flex h-[4.25rem] w-full max-w-4xl items-center justify-between gap-3 px-4">
          <BrandLogo subtitle="Administration" />
          <div className="flex items-center gap-2">
            <ThemeToggle />
            <button type="button" onClick={adminSignOut} aria-label="Sign out of admin" className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-muted transition hover:border-primary/40 hover:text-primary">
              <LogOut size={18} aria-hidden="true" />
            </button>
          </div>
        </div>
        <p className="border-t border-border/50 bg-surface-muted px-4 py-1.5 text-center text-[0.68rem] text-text-muted">Demo build: you only see data saved in this browser.</p>
      </header>

      <main className="mx-auto w-full max-w-4xl space-y-4 px-4 pb-16 pt-5">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <Stat label="Pending deposits" value={String(pendingDeposits)} />
          <Stat label="Pending withdrawals" value={String(pendingWithdrawals)} />
          <Stat label="Members" value={String(db.members.length)} />
          <Stat label="Member balances" value={formatMoney(held)} />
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

        {tab === "requests" ? <Requests db={db} /> : null}
        {tab === "packages" ? <PackagesAndSettings db={db} /> : null}
        {tab === "members" ? <Members db={db} /> : null}
        {tab === "tickets" ? <Tickets db={db} /> : null}
      </main>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-border bg-surface p-4">
      <p className="text-xs font-semibold text-text-muted">{label}</p>
      <p className="mt-2 font-display text-xl font-extrabold text-text">{value}</p>
    </div>
  );
}

/* ---------- requests ---------- */

function Requests({ db }: { db: Db }) {
  const [status, setStatus] = useState<RequestStatus | "all">("pending");
  const [shot, setShot] = useState<string | null>(null);
  const list = db.requests.filter((r) => status === "all" || r.status === status).sort((a, b) => b.createdAt.localeCompare(a.createdAt));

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
            <RequestCard key={r.id} db={db} request={r} onShot={setShot} />
          ))}
        </ul>
      )}

      {shot ? <Lightbox src={shot} onClose={() => setShot(null)} /> : null}
    </>
  );
}

function RequestCard({ db, request, onShot }: { db: Db; request: WalletRequest; onShot: (src: string) => void }) {
  const member = db.members.find((m) => m.id === request.memberId);
  const [confirming, setConfirming] = useState<"approved" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [error, setError] = useState<string | null>(null);
  const deposit = request.type === "deposit";

  function decide(decision: "approved" | "rejected") {
    const result = decideRequest(request.id, decision, note);
    if (!result.ok) setError(result.error);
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
        <Info label="Submitted" value={formatDateTime(request.createdAt)} />
        {request.decidedAt ? <Info label="Decided" value={formatDateTime(request.decidedAt)} /> : null}
        {request.note ? <Info label="Note" value={request.note} /> : null}
      </dl>

      {deposit && request.screenshot ? (
        <button type="button" onClick={() => onShot(request.screenshot!)} className="group mt-4 flex items-center gap-3 rounded-2xl border border-border bg-background p-2 pr-4 text-left transition hover:border-primary/50">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={request.screenshot} alt="" className="h-16 w-16 rounded-xl object-cover" />
          <span className="flex items-center gap-2 text-sm font-semibold text-text">
            <ImageIcon size={16} aria-hidden="true" /> View payment screenshot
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
                <button type="button" onClick={() => decide(confirming)} className={confirming === "approved" ? btnPrimary : cn(btnPrimary, "bg-red-600 hover:bg-red-700")}>
                  Confirm {confirming === "approved" ? "approval" : "rejection"}
                </button>
                <button type="button" onClick={() => setConfirming(null)} className={btnGhost}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <button type="button" onClick={() => setConfirming("approved")} className={btnPrimary}>
                <Check size={18} aria-hidden="true" /> Approve
              </button>
              <button type="button" onClick={() => setConfirming("rejected")} className={btnGhost}>
                <X size={18} aria-hidden="true" /> Reject
              </button>
            </div>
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

function PackagesAndSettings({ db }: { db: Db }) {
  const [cedis, setCedis] = useState("");
  const [pkgError, setPkgError] = useState<string | null>(null);
  const [instructions, setInstructions] = useState(db.settings.paymentInstructions);
  const [whatsapp, setWhatsapp] = useState(db.settings.whatsappNumber);
  const [settingsMsg, setSettingsMsg] = useState<{ tone: "error" | "success"; text: string } | null>(null);

  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    const n = Number(cedis);
    const result = addPackage(n);
    if (!result.ok) {
      setPkgError(result.error);
      return;
    }
    setPkgError(null);
    setCedis("");
  }

  function onSave(e: React.FormEvent) {
    e.preventDefault();
    const result = saveSettings({ paymentInstructions: instructions, whatsappNumber: whatsapp });
    setSettingsMsg(result.ok ? { tone: "success", text: "Saved." } : { tone: "error", text: result.error });
  }

  return (
    <>
      <Panel>
        <Eyebrow>Deposit packages</Eyebrow>
        <p className="mt-3 text-sm leading-6 text-text-muted">
          Wallet credit always equals the amount paid (rate 1 to 1). The rate is fixed and cannot be changed here.
        </p>
        <ul className="mt-4 space-y-3">
          {db.packages.map((p) => (
            <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
              <div>
                <p className="font-display text-lg font-extrabold text-text">{formatMoney(p.amount)}</p>
                <p className="text-xs text-text-muted">{p.active ? "Shown to members" : "Hidden from members"}</p>
              </div>
              <div className="flex items-center gap-2">
                <button type="button" onClick={() => setPackageActive(p.id, !p.active)} className="rounded-xl border border-border px-3 py-2 text-sm font-semibold text-text-muted transition hover:border-primary/40 hover:text-text">
                  {p.active ? "Hide" : "Show"}
                </button>
                <button type="button" onClick={() => removePackage(p.id)} aria-label={`Remove the ${formatMoney(p.amount)} package`} className="grid h-10 w-10 place-items-center rounded-xl border border-border text-text-muted transition hover:border-red-500/50 hover:text-red-500">
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            </li>
          ))}
          {db.packages.length === 0 ? <li className="text-sm text-text-muted">No packages. Add one below.</li> : null}
        </ul>
        <form onSubmit={onAdd} noValidate className="mt-5 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Field label="Add a package (whole cedis)" htmlFor="new-package" error={pkgError}>
              <input id="new-package" inputMode="numeric" value={cedis} onChange={(e) => setCedis(e.target.value.replace(/\D/g, ""))} placeholder="e.g. 300" className={inputClass} />
            </Field>
          </div>
          <button type="submit" className={cn(btnPrimary, "sm:w-auto")}>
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
          <button type="submit" className={btnPrimary}>
            Save details
          </button>
        </form>
      </Panel>
    </>
  );
}

/* ---------- members and tickets ---------- */

function Members({ db }: { db: Db }) {
  return (
    <Panel>
      {db.members.length === 0 ? (
        <p className="text-sm text-text-muted">No members have registered in this browser yet.</p>
      ) : (
        <ul className="space-y-3">
          {[...db.members].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).map((m) => (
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

function Tickets({ db }: { db: Db }) {
  const list = [...db.tickets].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return (
    <Panel>
      {list.length === 0 ? (
        <p className="text-sm text-text-muted">No support tickets.</p>
      ) : (
        <ul className="space-y-3">
          {list.map((t) => {
            const m = db.members.find((x) => x.id === t.memberId);
            return (
              <li key={t.id} className="rounded-2xl border border-border bg-background p-4 text-sm">
                <p className="font-semibold text-text">{t.subject}</p>
                <p className="mt-1 whitespace-pre-line text-text-muted">{t.message}</p>
                <p className="mt-2 text-xs text-text-muted">
                  {m ? `${m.username} · ${m.phone}` : "Deleted member"} · {formatDateTime(t.createdAt)}
                </p>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
