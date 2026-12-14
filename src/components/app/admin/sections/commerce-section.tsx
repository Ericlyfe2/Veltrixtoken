"use client";
import { useCallback, useEffect, useState } from "react";
import { AlertTriangle, Pencil, Plus, Trash2 } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { PaymentMethod } from "@/lib/admin/types";
import type { DepositPackage, Settings } from "@/lib/wallet/types";
import { formatDateTime, formatMoney, formatRatio } from "@/lib/wallet/format";
import { parseCedis } from "@/lib/wallet/validate";
import { cn } from "@/lib/utils";
import { Badge, Card, Confirm, Empty, ErrorBox, Label, Loading, Modal, PageHeader, button, buttonDanger, buttonQuiet, input, useToast } from "../kit";

export function CommerceSection({ view }: { view: "packages" | "payments" }) {
  const [settings, setSettings] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const overview = await fetch("/api/admin/overview").then((r) => r.json()).catch(() => null);
    if (overview?.settings) setSettings(overview.settings);
    else setError("The money settings could not load.");
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!settings) return <Loading label="Loading money settings…" />;

  if (view === "packages") return <Packages />;
  return <Payments settings={settings} onSaved={load} />;
}

/* ---------- packages ---------- */

type PackageDraft = {
  id?: string;
  pay: string;
  credit: string;
  label: string;
  description: string;
  order: string;
  isShown: boolean;
};

function Packages() {
  const toast = useToast();
  const [rows, setRows] = useState<DepositPackage[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "active" | "hidden">("all");
  const [draft, setDraft] = useState<PackageDraft | null>(null);
  const [deleting, setDeleting] = useState<DepositPackage | null>(null);
  const [busy, setBusy] = useState(false);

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

  const pay = draft ? parseCedis(draft.pay) : null;
  const credit = draft ? parseCedis(draft.credit) : null;
  const draftValid = pay !== null && credit !== null && credit >= pay;
  const ratio = pay && credit ? credit / pay : 1;

  const search = q.trim().toLowerCase();
  const visible = (rows ?? []).filter((p) => {
    const matches =
      !search ||
      [p.label, p.description, String(p.payAmount / 100), String(p.creditAmount / 100)].some((value) =>
        (value ?? "").toLowerCase().includes(search),
      );
    const status = filter === "all" || (filter === "active" ? p.isShown : !p.isShown);
    return matches && status;
  });
  const activeCount = (rows ?? []).filter((p) => p.isShown).length;
  const hiddenCount = (rows ?? []).length - activeCount;

  function openCreate() {
    setDraft({ pay: "", credit: "", label: "", description: "", order: "0", isShown: true });
  }

  function openEdit(p: DepositPackage) {
    setDraft({
      id: p.id,
      pay: (p.payAmount / 100).toFixed(2),
      credit: (p.creditAmount / 100).toFixed(2),
      label: p.label ?? "",
      description: p.description ?? "",
      order: String(p.orderIndex ?? 0),
      isShown: p.isShown,
    });
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    if (!draft) return;
    if (pay === null) return toast.push("error", "Enter the payment amount in cedis, like 250 or 250.50.");
    if (credit === null) return toast.push("error", "Enter the credit amount in cedis, like 2500 or 2500.50.");
    if (credit < pay) return toast.push("error", "The credit must be at least the payment amount.");
    setBusy(true);
    const body = {
      payCedis: pay / 100,
      creditCedis: credit / 100,
      label: draft.label.trim(),
      description: draft.description.trim(),
      orderIndex: Number(draft.order) || 0,
      isShown: draft.isShown,
    };
    const result = draft.id
      ? await adminApi.updatePackage({ id: draft.id, ...body })
      : await adminApi.createPackage(body);
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    const editing = Boolean(draft.id);
    setDraft(null);
    toast.push("success", editing ? "Package saved." : "Package added.");
    await load();
  }

  async function toggle(p: DepositPackage) {
    const result = await adminApi.updatePackage({ id: p.id, isShown: !p.isShown });
    if (!result.ok) toast.push("error", result.error);
    else await load();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Deposit packages"
        description="Set what members pay and what the deposit is worth. The amount above the payment is promo credit: it is tracked but not withdrawable."
        actions={
          <button type="button" onClick={openCreate} className={button}>
            <Plus size={14} aria-hidden="true" /> New package
          </button>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-text-muted">Active packages</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-text">{activeCount}</p>
          <p className="text-xs text-text-muted">Visible on the member deposit page.</p>
        </div>
        <div className="rounded-2xl border border-border bg-background p-4">
          <p className="text-xs font-bold uppercase tracking-widest text-text-muted">Hidden packages</p>
          <p className="mt-1 font-display text-2xl font-extrabold text-text">{hiddenCount}</p>
          <p className="text-xs text-text-muted">Kept for later; members cannot pick them.</p>
        </div>
      </div>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      <Card>
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name, description or amount"
            aria-label="Search packages"
            className={input}
          />
          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value as "all" | "active" | "hidden")}
            aria-label="Filter packages"
            className={cn(input, "sm:w-44")}
          >
            <option value="all">All packages</option>
            <option value="active">Active only</option>
            <option value="hidden">Hidden only</option>
          </select>
        </div>
      </Card>

      <Card title="Packages" subtitle="Every value is saved to the database and used by the member deposit page.">
        {!rows ? (
          <Loading />
        ) : visible.length === 0 ? (
          <Empty>
            {rows.length === 0
              ? "No packages yet. Create the first one."
              : "No package matches this search or filter."}
          </Empty>
        ) : (
          <ul className="space-y-2">
            {visible.map((p) => {
              const promo = p.creditAmount - p.payAmount;
              return (
                <li key={p.id} className="rounded-xl border border-border bg-background p-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-display text-base font-extrabold text-text">
                        {p.label || `${formatMoney(p.payAmount)} deposit`}{" "}
                        <Badge tone={p.isShown ? "good" : undefined}>{p.isShown ? "active" : "hidden"}</Badge>
                      </p>
                      {p.description ? <p className="mt-0.5 text-xs text-text-muted">{p.description}</p> : null}
                    </div>
                    <div className="flex items-center gap-1.5">
                      <button type="button" onClick={() => void toggle(p)} className={cn(buttonQuiet, "px-2.5 py-1.5 text-xs")}>
                        {p.isShown ? "Hide" : "Show"}
                      </button>
                      <button type="button" onClick={() => openEdit(p)} aria-label="Edit package" className={cn(buttonQuiet, "px-2.5 py-1.5")}>
                        <Pencil size={14} aria-hidden="true" />
                      </button>
                      <button type="button" onClick={() => setDeleting(p)} aria-label="Delete package" className={cn(buttonDanger, "px-2.5 py-1.5")}>
                        <Trash2 size={14} aria-hidden="true" />
                      </button>
                    </div>
                  </div>

                  <dl className="mt-3 grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                    <div>
                      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">Pay</dt>
                      <dd className="font-semibold tabular-nums text-text">{formatMoney(p.payAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">Receive</dt>
                      <dd className="font-semibold tabular-nums text-text">{formatMoney(p.creditAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">Ratio</dt>
                      <dd className="font-semibold tabular-nums text-secondary">{formatRatio(p.creditAmount / p.payAmount)}</dd>
                    </div>
                    <div>
                      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">Order</dt>
                      <dd className="font-semibold tabular-nums text-text">{p.orderIndex ?? 0}</dd>
                    </div>
                  </dl>

                  <p className="mt-2 text-xs text-text-muted">
                    {promo > 0
                      ? `${formatMoney(p.payAmount)} can be withdrawn; ${formatMoney(promo)} is promo credit and cannot be withdrawn.`
                      : "1:1: the full amount is withdrawable."}
                    {p.updatedAt ? ` · Updated ${formatDateTime(p.updatedAt)}` : ""}
                  </p>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {draft ? (
        <Modal title={draft.id ? "Edit package" : "New package"} onClose={() => setDraft(null)}>
          <form onSubmit={save} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div>
                <Label htmlFor="pkg-pay">Amount the member pays (GH₵)</Label>
                <input
                  id="pkg-pay"
                  inputMode="decimal"
                  value={draft.pay}
                  onChange={(e) => setDraft({ ...draft, pay: e.target.value })}
                  placeholder="250.00"
                  className={input}
                />
              </div>
              <div>
                <Label htmlFor="pkg-credit">Amount the member receives (GH₵)</Label>
                <input
                  id="pkg-credit"
                  inputMode="decimal"
                  value={draft.credit}
                  onChange={(e) => setDraft({ ...draft, credit: e.target.value })}
                  placeholder="2500.00"
                  className={input}
                />
              </div>
            </div>

            <div>
              <Label htmlFor="pkg-label">Package name (optional)</Label>
              <input
                id="pkg-label"
                value={draft.label}
                onChange={(e) => setDraft({ ...draft, label: e.target.value })}
                maxLength={40}
                placeholder="Starter"
                className={input}
              />
            </div>

            <div>
              <Label htmlFor="pkg-description">Description (optional)</Label>
              <textarea
                id="pkg-description"
                value={draft.description}
                onChange={(e) => setDraft({ ...draft, description: e.target.value })}
                maxLength={500}
                rows={2}
                placeholder="What this package is for"
                className={input}
              />
            </div>

            <div className="grid gap-3 sm:grid-cols-2 sm:items-end">
              <div>
                <Label htmlFor="pkg-order">Display order (smaller shows first)</Label>
                <input
                  id="pkg-order"
                  inputMode="numeric"
                  value={draft.order}
                  onChange={(e) => setDraft({ ...draft, order: e.target.value.replace(/\D/g, "") })}
                  className={input}
                />
              </div>
              <label className="flex items-center gap-2 pb-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={draft.isShown}
                  onChange={(e) => setDraft({ ...draft, isShown: e.target.checked })}
                />
                Show this package to members
              </label>
            </div>

            <div className="rounded-xl border border-dashed border-primary/40 bg-background p-3 text-sm">
              <p className="text-[0.65rem] font-bold uppercase tracking-widest text-primary">Live preview</p>
              {draftValid ? (
                <>
                  <p className="mt-1 text-text">
                    Payment: <span className="font-semibold">{formatMoney(pay!)}</span>
                  </p>
                  <p className="text-text">
                    Actual wallet credit: <span className="font-semibold">{formatMoney(credit!)}</span>
                  </p>
                  <p className="text-text">
                    Credit multiplier: <span className="font-semibold text-secondary">{formatRatio(ratio)}</span>
                  </p>
                  <p className="mt-1 text-xs text-text-muted">
                    {formatMoney(pay!)} can be withdrawn; {formatMoney(credit! - pay!)} is promo credit and cannot be withdrawn.
                  </p>
                </>
              ) : (
                <p className="mt-1 text-xs text-text-muted">
                  Enter both amounts. The credit must be at least the payment amount.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-2">
              <button type="submit" disabled={busy} className={button}>
                {busy ? "Saving…" : draft.id ? "Save package" : "Add package"}
              </button>
              <button type="button" onClick={() => setDraft(null)} className={buttonQuiet}>
                Cancel
              </button>
            </div>
            <p className="text-xs text-text-muted">
              A pending deposit keeps the amounts it was submitted with. Editing a package only changes new deposits.
            </p>
          </form>
        </Modal>
      ) : null}

      <Confirm
        open={Boolean(deleting)}
        danger
        title="Delete this package?"
        body={`Members will no longer see the ${deleting ? formatMoney(deleting.payAmount) : ""} package. Past requests keep their own amounts and are not touched.`}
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
