"use client";
import { useCallback, useEffect, useState } from "react";
import { Plus, Search, Trash2 } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AdminMemberRow, WalletAdjustment } from "@/lib/admin/types";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorBox,
  Label,
  Loading,
  PageHeader,
  TableWrap,
  Td,
  Th,
  button,
  input,
  useToast,
} from "../kit";

/**
 * Add or remove money by hand. This is not a deposit: it writes its own ledger entry
 * with the balance before and after, and the database refuses a repeated key.
 */
export function WalletSection({ initialMember }: { initialMember: string | null }) {
  const toast = useToast();
  const [q, setQ] = useState("");
  const [results, setResults] = useState<AdminMemberRow[]>([]);
  const [selected, setSelected] = useState<AdminMemberRow | null>(null);
  const [ledger, setLedger] = useState<WalletAdjustment[] | null>(null);
  const [ledgerError, setLedgerError] = useState<string | null>(null);
  const [kind, setKind] = useState<"credit" | "debit">("credit");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);

  const loadLedger = useCallback(async () => {
    setLedgerError(null);
    const result = await adminApi.adjustments();
    if (result.ok) setLedger(result.value.rows);
    else setLedgerError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(loadLedger);
  }, [loadLedger]);

  useEffect(() => {
    if (!initialMember) return;
    let alive = true;
    adminApi.member(initialMember).then((result) => {
      if (alive && result.ok) setSelected(result.value.member);
    });
    return () => {
      alive = false;
    };
  }, [initialMember]);

  useEffect(() => {
    if (q.trim().length < 2) return;
    let alive = true;
    const timer = setTimeout(async () => {
      const result = await adminApi.members({ q: q.trim(), page: 1 });
      if (alive && result.ok) setResults(result.value.rows);
    }, 250);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [q]);

  const cedis = Number(amount.replace(/[^\d.]/g, ""));
  const pesewas = Math.round((Number.isFinite(cedis) ? cedis : 0) * 100);
  const problem =
    !selected
      ? "Choose a member first."
      : !Number.isFinite(cedis) || pesewas <= 0
        ? "Enter an amount in cedis greater than zero."
        : reason.trim().length < 3
          ? "Give a reason of at least 3 characters."
          : kind === "debit" && pesewas > selected.balance
            ? "That is more than the member has."
            : null;

  async function submit() {
    if (!selected || problem) return;
    setBusy(true);
    const result = await adminApi.adjustWallet({ memberId: selected.id, kind, amount: cedis, reason: reason.trim(), key });
    setBusy(false);
    setConfirming(false);
    if (!result.ok) {
      toast.push("error", result.error);
      return;
    }
    toast.push("success", `${formatMoney(result.value.amount)} ${kind === "credit" ? "added to" : "removed from"} ${selected.username}. New balance ${formatMoney(result.value.balanceAfter)}.`);
    setSelected({ ...selected, balance: result.value.balanceAfter });
    setAmount("");
    setReason("");
    setKey(crypto.randomUUID());
    await loadLedger();
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Wallet management"
        description="Credits and debits made by an administrator. Each one is a separate ledger entry, never a fake deposit."
      />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Choose a member">
          <div className="relative">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                if (e.target.value.trim().length < 2) setResults([]);
              }}
              placeholder="Name, phone or wallet ID"
              aria-label="Find a member"
              className={cn(input, "pl-9")}
            />
          </div>
          {results.length > 0 ? (
            <ul className="mt-2 max-h-52 divide-y divide-border/60 overflow-y-auto rounded-xl border border-border">
              {results.map((m) => (
                <li key={m.id}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelected(m);
                      setResults([]);
                      setQ("");
                    }}
                    className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left text-sm hover:bg-surface-soft"
                  >
                    <span>
                      <span className="font-semibold text-text">{m.username}</span>
                      <span className="block text-xs text-text-muted">{m.phone} · {m.walletId}</span>
                    </span>
                    <span className="text-xs font-bold tabular-nums text-text">{formatMoney(m.balance)}</span>
                  </button>
                </li>
              ))}
            </ul>
          ) : null}

          {selected ? (
            <div className="mt-3 rounded-xl border border-border bg-background p-3">
              <p className="text-xs uppercase tracking-wide text-text-muted">Selected member</p>
              <p className="font-display text-lg font-extrabold text-text">{selected.username}</p>
              <p className="text-xs text-text-muted">{selected.phone} · <span className="font-mono">{selected.walletId}</span></p>
              <p className="mt-2 text-sm text-text">
                Current balance: <strong className="font-display text-base">{formatMoney(selected.balance)}</strong>
              </p>
              <div className="mt-2 flex gap-2">
                <button type="button" onClick={() => setSelected(null)} className="text-xs font-semibold text-text-muted underline">
                  Clear
                </button>
              </div>
            </div>
          ) : null}
        </Card>

        <Card title="New adjustment">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setKind("credit")}
              aria-pressed={kind === "credit"}
              className={cn("flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-bold", kind === "credit" ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-600 dark:text-emerald-400" : "border-border text-text-muted")}
            >
              <Plus size={14} aria-hidden="true" /> Add money
            </button>
            <button
              type="button"
              onClick={() => setKind("debit")}
              aria-pressed={kind === "debit"}
              className={cn("flex items-center justify-center gap-1.5 rounded-xl border px-3 py-2 text-sm font-bold", kind === "debit" ? "border-red-500/50 bg-red-500/15 text-red-600 dark:text-red-400" : "border-border text-text-muted")}
            >
              <Trash2 size={14} aria-hidden="true" /> Remove money
            </button>
          </div>

          <div className="mt-3 space-y-3">
            <div>
              <Label htmlFor="amount">Amount in GH₵</Label>
              <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="100.00" className={input} />
            </div>
            <div>
              <Label htmlFor="reason">Reason (required, kept forever)</Label>
              <input id="reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} placeholder="e.g. Correction for a failed deposit" className={input} />
            </div>
            {selected && pesewas > 0 ? (
              <p className="rounded-xl border border-border bg-background px-3 py-2 text-xs text-text-muted">
                {selected.username}: {formatMoney(selected.balance)} →{" "}
                <strong className="text-text">{formatMoney(kind === "credit" ? selected.balance + pesewas : selected.balance - pesewas)}</strong>
              </p>
            ) : null}
            {problem && (amount || reason) ? <p className="text-xs font-semibold text-amber-500">{problem}</p> : null}
            <button type="button" disabled={Boolean(problem) || busy} onClick={() => setConfirming(true)} className={button}>
              Review adjustment
            </button>
          </div>
        </Card>
      </div>

      <Confirm
        open={confirming}
        danger={kind === "debit"}
        title={kind === "credit" ? "Add this money?" : "Remove this money?"}
        body={
          selected
            ? `${kind === "credit" ? "Add" : "Remove"} ${formatMoney(pesewas)} for ${selected.username}. Balance ${formatMoney(selected.balance)} → ${formatMoney(kind === "credit" ? selected.balance + pesewas : selected.balance - pesewas)}. Reason: ${reason || "—"}.`
            : ""
        }
        confirmLabel={kind === "credit" ? "Add money" : "Remove money"}
        busy={busy}
        onCancel={() => setConfirming(false)}
        onConfirm={() => void submit()}
      />

      <Card title="Adjustment ledger" subtitle="Newest first. Rows cannot be edited or deleted; use a second entry to correct a mistake.">
        {ledgerError ? <ErrorBox message={ledgerError} onRetry={() => void loadLedger()} /> : null}
        {!ledger ? (
          <Loading label="Loading the ledger…" />
        ) : ledger.length === 0 ? (
          <Empty>No manual adjustment yet.</Empty>
        ) : (
          <TableWrap>
            <thead>
              <tr>
                <Th>Reference</Th>
                <Th>Member</Th>
                <Th>Type</Th>
                <Th className="text-right">Amount</Th>
                <Th className="text-right">Balance</Th>
                <Th>Reason</Th>
                <Th>When</Th>
              </tr>
            </thead>
            <tbody>
              {ledger.map((a) => (
                <tr key={a.id}>
                  <Td><span className="font-mono text-xs">{a.ref}</span></Td>
                  <Td>{a.memberName ?? a.memberId}</Td>
                  <Td><Badge tone={a.kind === "credit" ? "good" : "bad"}>{a.kind}</Badge></Td>
                  <Td className="text-right font-semibold tabular-nums">{formatMoney(a.amount)}</Td>
                  <Td className="whitespace-nowrap text-right text-xs tabular-nums text-text-muted">
                    {formatMoney(a.balanceBefore)} → {formatMoney(a.balanceAfter)}
                  </Td>
                  <Td className="max-w-[14rem] text-xs">{a.reason}</Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{formatDateTime(a.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        )}
      </Card>

      {kind === "debit" ? <p className="text-xs text-text-muted">A debit cannot take more than the member holds. The database refuses it.</p> : null}
    </div>
  );
}
