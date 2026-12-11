"use client";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AdminStats, AuditEntry, PaymentMethod } from "@/lib/admin/types";
import type { DepositPackage, Settings } from "@/lib/wallet/types";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { Badge, Card, Confirm, Empty, ErrorBox, Label, Loading, Modal, PageHeader, button, buttonDanger, buttonQuiet, input, useToast } from "../kit";

export function CommerceSection({ view }: { view: "packages" | "payments" | "promotion" }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.stats(30);
    if (!result.ok) setError(result.error);
    else setStats(result.value);
    const overview = await fetch("/api/admin/overview").then((r) => r.json()).catch(() => null);
    if (overview?.settings) setSettings(overview.settings);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!settings || !stats) return <Loading label="Loading money settings…" />;

  if (view === "packages") return <Packages settings={settings} />;
  if (view === "payments") return <Payments settings={settings} onSaved={load} />;
  return <Promotion settings={settings} stats={stats} onSaved={load} />;
}

/* ---------- packages ---------- */

function Packages({ settings }: { settings: Settings }) {
  const toast = useToast();
  const [rows, setRows] = useState<DepositPackage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cedis, setCedis] = useState("");
  const [name, setName] = useState("");
  const [editing, setEditing] = useState<DepositPackage | null>(null);
  const [deleting, setDeleting] = useState<DepositPackage | null>(null);
  const [busy, setBusy] = useState(false);

  const rate = settings.promotionEnabled ? settings.depositMultiplier : 1;

  const load = useCallback(async () => {
    const result = await fetch("/api/admin/overview").then((r) => r.json()).catch(() => null);
    if (result?.packages) {
      setRows(result.packages as DepositPackage[]);
      setError(null);
    } else setError("The packages could not load.");
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(cedis);
    if (!Number.isInteger(amount) || amount < 1) {
      toast.push("error", "Enter a whole number of cedis.");
      return;
    }
    setBusy(true);
    const result = await adminApi.addPackage(amount, name, amount);
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    setCedis("");
    setName("");
    toast.push("success", "Package added.");
    await load();
  }

  async function saveEdit(e: React.FormEvent) {
    e.preventDefault();
    if (!editing) return;
    setBusy(true);
    const result = await adminApi.updatePackage({
      id: editing.id,
      cedis: Math.round(editing.amount / 100),
      name: editing.name ?? "",
      sortOrder: editing.sortOrder ?? 0,
    });
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    setEditing(null);
    toast.push("success", "Package saved.");
    await load();
  }

  return (
    <div className="space-y-4">
      <PageHeader title="Deposit packages" description="Amounts a member can pick. The deposit page shows active packages only, at the live credit rate." />
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      <Card>
        {!rows ? (
          <Loading />
        ) : rows.length === 0 ? (
          <Empty>No packages yet. Add the first one below.</Empty>
        ) : (
          <ul className="space-y-2">
            {rows.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border bg-background p-3">
                <div>
                  <p className="font-display text-base font-extrabold text-text">
                    {formatMoney(p.amount)} {p.name ? <span className="text-xs font-semibold text-text-muted">· {p.name}</span> : null}
                  </p>
                  <p className="text-xs text-text-muted">
                    Credits {formatMoney(p.amount * rate)} at {rate}× · order {p.sortOrder ?? 0} · {p.active ? "shown" : "hidden"}
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    className={cn(buttonQuiet, "px-2.5 py-1.5 text-xs")}
                    onClick={async () => {
                      const result = await adminApi.updatePackage({ id: p.id, active: !p.active });
                      if (!result.ok) toast.push("error", result.error);
                      else await load();
                    }}
                  >
                    {p.active ? "Hide" : "Show"}
                  </button>
                  <button type="button" onClick={() => setEditing(p)} aria-label="Edit package" className={cn(buttonQuiet, "px-2.5 py-1.5")}>
                    <Pencil size={14} aria-hidden="true" />
                  </button>
                  <button type="button" onClick={() => setDeleting(p)} aria-label="Delete package" className={cn(buttonDanger, "px-2.5 py-1.5")}>
                    <Trash2 size={14} aria-hidden="true" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Add a package">
        <form onSubmit={add} className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <Label htmlFor="pkg-cedis">Amount in whole cedis</Label>
            <input id="pkg-cedis" inputMode="numeric" value={cedis} onChange={(e) => setCedis(e.target.value.replace(/\D/g, ""))} placeholder="300" className={input} />
          </div>
          <div>
            <Label htmlFor="pkg-name">Label (optional)</Label>
            <input id="pkg-name" value={name} onChange={(e) => setName(e.target.value)} maxLength={40} placeholder="Starter" className={input} />
          </div>
          <button type="submit" disabled={busy} className={button}>
            <Plus size={14} aria-hidden="true" /> Add
          </button>
        </form>
      </Card>

      {editing ? (
        <Modal title="Edit package" onClose={() => setEditing(null)}>
          <form onSubmit={saveEdit} className="space-y-3">
            <div>
              <Label htmlFor="edit-amount">Amount in whole cedis</Label>
              <input
                id="edit-amount"
                inputMode="numeric"
                value={String(Math.round(editing.amount / 100))}
                onChange={(e) => setEditing({ ...editing, amount: Number(e.target.value.replace(/\D/g, "")) * 100 })}
                className={input}
              />
            </div>
            <div>
              <Label htmlFor="edit-name">Label</Label>
              <input id="edit-name" value={editing.name ?? ""} onChange={(e) => setEditing({ ...editing, name: e.target.value })} maxLength={40} className={input} />
            </div>
            <div>
              <Label htmlFor="edit-order">Display order (smaller shows first)</Label>
              <input
                id="edit-order"
                inputMode="numeric"
                value={String(editing.sortOrder ?? 0)}
                onChange={(e) => setEditing({ ...editing, sortOrder: Number(e.target.value.replace(/\D/g, "")) })}
                className={input}
              />
            </div>
            <button type="submit" disabled={busy} className={button}>Save package</button>
            <p className="text-xs text-text-muted">A past deposit keeps the amount it was submitted with.</p>
          </form>
        </Modal>
      ) : null}

      <Confirm
        open={Boolean(deleting)}
        danger
        title="Delete this package?"
        body={`Members will no longer see the ${deleting ? formatMoney(deleting.amount) : ""} package. Past requests are not touched.`}
        confirmLabel="Delete package"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const result = await adminApi.removePackage(deleting.id);
          setDeleting(null);
          if (!result.ok) toast.push("error", result.error);
          else {
            toast.push("success", "Package removed.");
            await load();
          }
        }}
      />
    </div>
  );
}

/* ---------- payment methods ---------- */

const emptyMethod: Omit<PaymentMethod, "id"> = {
  name: "",
  network: "",
  recipientName: "",
  recipientPhone: "",
  accountRef: "",
  instructions: "",
  supportContact: "",
  confirmationMessage: "",
  warningMessage: "",
  sortOrder: 0,
  active: true,
};

function Payments({ settings, onSaved }: { settings: Settings; onSaved: () => Promise<void> }) {
  const toast = useToast();
  const [rows, setRows] = useState<PaymentMethod[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [draft, setDraft] = useState<(Omit<PaymentMethod, "id"> & { id?: string }) | null>(null);
  const [deleting, setDeleting] = useState<PaymentMethod | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const result = await adminApi.paymentMethods();
    if (result.ok) {
      setRows(result.value.rows);
      setError(null);
    } else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  /** True when saving changes where members send money, or what they can see. */
  function changesDestination() {
    if (!draft) return false;
    const old = rows?.find((m) => m.id === draft.id);
    if (!old) return draft.active;
    const keys = ["recipientName", "recipientPhone", "accountRef", "network", "active"] as const;
    return (old.active || draft.active) && keys.some((k) => old[k] !== draft[k]);
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (draft.name.trim().length < 2) return toast.push("error", "Give the method a name.");
    if (changesDestination()) setConfirming(true);
    else void save();
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    const result = draft.id
      ? await adminApi.updatePaymentMethod({ ...draft, id: draft.id })
      : await adminApi.createPaymentMethod({ ...draft, name: draft.name.trim() });
    setBusy(false);
    setConfirming(false);
    if (!result.ok) return toast.push("error", result.error);
    setDraft(null);
    toast.push("success", "Payment method saved.");
    await load();
    await onSaved();
  }

  const field = (key: keyof typeof emptyMethod) => ({
    value: String(draft?.[key] ?? ""),
    onChange: (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setDraft((d) => (d ? { ...d, [key]: e.target.value } : d)),
  });

  return (
    <div className="space-y-4">
      <PageHeader
        title="Payment settings"
        description="The accounts members pay into. No automatic gateway exists: an administrator checks each payment by hand."
        actions={
          <button type="button" onClick={() => setDraft({ ...emptyMethod })} className={button}>
            <Plus size={14} aria-hidden="true" /> Add method
          </button>
        }
      />

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
        <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>Payments are not collected or verified automatically. Members pay, then an administrator approves the deposit after checking the screenshot and token.</p>
      </div>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Saved methods" subtitle="Active methods appear on the member deposit page.">
          {!rows ? (
            <Loading />
          ) : rows.length === 0 ? (
            <Empty>No payment method yet. Members see &quot;ask support how to pay&quot;.</Empty>
          ) : (
            <ul className="space-y-2">
              {rows.map((m) => (
                <li key={m.id} className="rounded-xl border border-border bg-background p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <p className="font-semibold text-text">
                        {m.name} {m.active ? <Badge tone="good">active</Badge> : <Badge>hidden</Badge>}
                      </p>
                      <p className="text-xs text-text-muted">
                        {m.recipientName} · {m.recipientPhone} {m.accountRef ? `· ${m.accountRef}` : ""}
                      </p>
                      {m.instructions ? <p className="mt-1 text-xs text-text-muted">{m.instructions}</p> : null}
                    </div>
                    <div className="flex gap-1.5">
                      <button type="button" onClick={() => setDraft({ ...m })} className={cn(buttonQuiet, "px-2.5 py-1.5 text-xs")}>Edit</button>
                      <button type="button" onClick={() => setDeleting(m)} aria-label="Delete method" className={cn(buttonDanger, "px-2.5 py-1.5")}>
                        <Trash2 size={13} aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Member preview" subtitle="Exactly what the deposit page shows now.">
          <div className="rounded-xl border border-border bg-background p-4">
            <p className="text-[0.65rem] font-bold uppercase tracking-widest text-text-muted">How to pay</p>
            {settings.paymentInstructions ? <p className="mt-2 whitespace-pre-line text-sm text-text">{settings.paymentInstructions}</p> : null}
            {rows && rows.filter((m) => m.active).length === 0 ? (
              <p className="mt-2 text-sm text-text-muted">Payment details have not been added yet. Ask support how to pay before you send any money.</p>
            ) : (
              <ul className="mt-2 space-y-2 text-sm">
                {(rows ?? []).filter((m) => m.active).map((m) => (
                  <li key={m.id} className="rounded-lg border border-border p-2">
                    <p className="font-semibold text-text">{m.name}{m.network ? ` · ${m.network}` : ""}</p>
                    <p className="text-text-muted">{m.recipientName}</p>
                    <p className="font-mono text-text">{m.recipientPhone}</p>
                    {m.accountRef ? <p className="text-xs text-text-muted">Reference: {m.accountRef}</p> : null}
                    {m.instructions ? <p className="mt-1 text-xs text-text-muted">{m.instructions}</p> : null}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Card>
      </div>

      {draft ? (
        <Modal title={draft.id ? "Edit payment method" : "Add payment method"} onClose={() => setDraft(null)}>
          <form onSubmit={submit} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="pm-name">Name</Label>
                <input id="pm-name" {...field("name")} placeholder="MTN Mobile Money" className={input} />
              </div>
              <div>
                <Label htmlFor="pm-network">Network</Label>
                <input id="pm-network" {...field("network")} placeholder="MTN" className={input} />
              </div>
              <div>
                <Label htmlFor="pm-recipient">Recipient name</Label>
                <input id="pm-recipient" {...field("recipientName")} className={input} />
              </div>
              <div>
                <Label htmlFor="pm-phone">Recipient phone</Label>
                <input id="pm-phone" {...field("recipientPhone")} inputMode="tel" className={input} />
              </div>
              <div>
                <Label htmlFor="pm-ref">Merchant or account reference</Label>
                <input id="pm-ref" {...field("accountRef")} className={input} />
              </div>
              <div>
                <Label htmlFor="pm-order">Display order</Label>
                <input
                  id="pm-order"
                  inputMode="numeric"
                  value={String(draft.sortOrder ?? 0)}
                  onChange={(e) => setDraft({ ...draft, sortOrder: Number(e.target.value.replace(/\D/g, "")) })}
                  className={input}
                />
              </div>
            </div>
            <div>
              <Label htmlFor="pm-instructions">Instructions</Label>
              <textarea id="pm-instructions" rows={3} {...field("instructions")} className={input} />
            </div>
            <div>
              <Label htmlFor="pm-warning">Warning shown to members</Label>
              <input id="pm-warning" {...field("warningMessage")} maxLength={300} placeholder="Check the name before you send money." className={input} />
            </div>
            <div>
              <Label htmlFor="pm-confirmation">What happens after paying</Label>
              <input id="pm-confirmation" {...field("confirmationMessage")} maxLength={300} placeholder="Upload your screenshot. We check it by hand." className={input} />
            </div>
            <div>
              <Label htmlFor="pm-support">Payment help contact</Label>
              <input id="pm-support" {...field("supportContact")} maxLength={80} className={input} />
            </div>
            {draft.name || draft.recipientPhone ? (
              <div className="rounded-xl border border-dashed border-primary/40 bg-background p-3 text-sm">
                <p className="text-[0.65rem] font-bold uppercase tracking-widest text-primary">Member will see</p>
                <p className="mt-1 font-semibold text-text">{draft.name}{draft.network ? ` · ${draft.network}` : ""}</p>
                <p className="text-text-muted">{draft.recipientName}</p>
                <p className="font-mono text-text">{draft.recipientPhone}</p>
                {draft.accountRef ? <p className="text-xs text-text-muted">Payment reference: {draft.accountRef}</p> : null}
                {draft.instructions ? <p className="mt-1 whitespace-pre-line text-xs text-text-muted">{draft.instructions}</p> : null}
                {draft.warningMessage ? <p className="mt-1 text-xs font-semibold text-amber-500">{draft.warningMessage}</p> : null}
                {draft.confirmationMessage ? <p className="mt-1 text-xs text-text-muted">{draft.confirmationMessage}</p> : null}
                {draft.supportContact ? <p className="mt-1 text-xs text-text-muted">Payment help: {draft.supportContact}</p> : null}
              </div>
            ) : null}
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" checked={draft.active} onChange={(e) => setDraft({ ...draft, active: e.target.checked })} /> Show this method to members
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button type="submit" disabled={busy} className={button}>{busy ? "Saving…" : "Save method"}</button>
              <button type="button" onClick={() => setDraft(null)} className={buttonQuiet}>Cancel</button>
            </div>
            <p className="text-xs text-text-muted">A change of the recipient details is written to the activity log with the old and new values.</p>
          </form>
        </Modal>
      ) : null}

      <Confirm
        open={confirming}
        danger
        busy={busy}
        title="Change where members pay?"
        body={draft ? `Members will ${draft.active ? "see" : "no longer see"} ${draft.name}: ${draft.recipientName || "no name"}, ${draft.recipientPhone || "no number"}. Check every digit.` : ""}
        confirmLabel="Yes, save it"
        onCancel={() => setConfirming(false)}
        onConfirm={() => void save()}
      />

      <Confirm
        open={Boolean(deleting)}
        danger
        title="Delete this payment method?"
        body="Members stop seeing it at once. Use Hide instead if you only want to pause it."
        confirmLabel="Delete"
        onCancel={() => setDeleting(null)}
        onConfirm={async () => {
          if (!deleting) return;
          const result = await adminApi.deletePaymentMethod(deleting.id);
          setDeleting(null);
          if (!result.ok) toast.push("error", result.error);
          else {
            toast.push("success", "Payment method removed.");
            await load();
            await onSaved();
          }
        }}
      />
    </div>
  );
}

/* ---------- promotion ---------- */

function Promotion({ settings, stats, onSaved }: { settings: Settings; stats: AdminStats; onSaved: () => Promise<void> }) {
  const toast = useToast();
  const [rate, setRate] = useState(String(settings.depositMultiplier));
  const [enabled, setEnabled] = useState(settings.promotionEnabled);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [packages, setPackages] = useState<DepositPackage[]>([]);
  const [history, setHistory] = useState<AuditEntry[]>([]);

  useEffect(() => {
    void adminApi.audit("update_promotion").then((r) => {
      if (r.ok) setHistory(r.value.rows);
    });
  }, [settings]);

  useEffect(() => {
    fetch("/api/admin/overview")
      .then((r) => r.json())
      .then((d) => setPackages(d.packages ?? []))
      .catch(() => setPackages([]));
  }, []);

  async function save() {
    setBusy(true);
    const result = await adminApi.saveSettings({ depositMultiplier: Number(rate), promotionEnabled: enabled });
    setBusy(false);
    setConfirm(false);
    if (!result.ok) return toast.push("error", result.error);
    toast.push("success", "Promotion saved. New deposits use the new rate.");
    await onSaved();
  }

  const live = enabled ? Number(rate) || 1 : 1;

  return (
    <div className="space-y-4">
      <PageHeader title="Promotion" description="The deposit credit rate. A change applies to new deposits only." />

      <div className="grid gap-3 sm:grid-cols-3">
        <Card>
          <p className="text-xs uppercase tracking-wide text-text-muted">Bonus credited</p>
          <p className="font-display text-2xl font-extrabold text-text">{formatMoney(stats.promotion.bonusPaid)}</p>
          <p className="text-xs text-text-muted">Real wallet money promised so far</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-text-muted">Promised on pending</p>
          <p className="font-display text-2xl font-extrabold text-amber-500">{formatMoney(stats.promotion.bonusPending)}</p>
        </Card>
        <Card>
          <p className="text-xs uppercase tracking-wide text-text-muted">Credited this month</p>
          <p className="font-display text-2xl font-extrabold text-text">{formatMoney(stats.promotion.bonusPaidMonth)}</p>
        </Card>
      </div>

      <div className="flex items-start gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
        <AlertTriangle size={16} aria-hidden="true" className="mt-0.5 shrink-0" />
        <p>
          The bonus is withdrawable wallet money. Every cedis of bonus is a liability Veltrixtoken must fund. This page does not
          prove the business has the money to pay it. Turn the promotion off at once if it is not funded.
        </p>
      </div>

      <Card title="Rate and switch">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault();
            setConfirm(true);
          }}
        >
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="rate">Credit rate (1 to 100)</Label>
              <input id="rate" inputMode="numeric" value={rate} onChange={(e) => setRate(e.target.value.replace(/\D/g, ""))} className={input} />
              <p className="mt-1 text-xs text-text-muted">A member who pays GH₵ 100 gets GH₵ {((Number(rate) || 1) * 100).toLocaleString()} in the wallet.</p>
            </div>
            <label className="flex items-center gap-2 self-center text-sm font-semibold text-text">
              <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="h-5 w-5 accent-[var(--color-primary)]" />
              Promotion is on
            </label>
          </div>
          <button type="submit" disabled={busy} className={button}>Save promotion</button>
        </form>
      </Card>

      <Card title="Effect on each package" subtitle={`At the current ${live}× rate`}>
        {packages.length === 0 ? (
          <Empty>No packages yet.</Empty>
        ) : (
          <ul className="divide-y divide-border/60 text-sm">
            {packages.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                <span className="font-semibold text-text">{formatMoney(p.amount)} paid</span>
                <span className="text-text-muted">
                  bonus {formatMoney(p.amount * (live - 1))} → credit <strong className="text-text">{formatMoney(p.amount * live)}</strong>
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>

      <Card title="Configuration history" subtitle="Every change to the rate or the switch.">
        {history.length === 0 ? (
          <Empty>The promotion has not been changed here yet.</Empty>
        ) : (
          <ul className="divide-y divide-border/60 text-sm">
            {history.slice(0, 10).map((h) => {
              const after = (h.detail as { after?: Partial<Settings> } | null)?.after;
              return (
                <li key={h.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
                  <span className="font-semibold text-text">
                    {after?.promotionEnabled ? `On at ${after.depositMultiplier}×` : "Switched off"}
                  </span>
                  <span className="text-xs text-text-muted">{h.actorName ?? "Unknown"} · {formatDateTime(h.createdAt)}</span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      <Confirm
        open={confirm}
        danger
        title="Save this promotion?"
        body={`New deposits will credit ${live}× the amount paid. Requests that already exist keep the rate they were saved with.`}
        confirmLabel="Save promotion"
        busy={busy}
        onCancel={() => setConfirm(false)}
        onConfirm={() => void save()}
      />
    </div>
  );
}
