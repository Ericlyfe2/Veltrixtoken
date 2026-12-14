"use client";
import { useCallback, useEffect, useState } from "react";
import { Download, Search } from "lucide-react";
import { adminApi, qs, type TransactionListResponse } from "@/lib/admin/api";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { Badge, Card, Empty, ErrorBox, Label, Loading, PageHeader, Pager, Segmented, TableWrap, Td, Th, button, buttonQuiet, input, statusTone } from "../kit";

type Type = "all" | "deposit" | "withdrawal" | "credit" | "debit" | "bonus";

const TYPES: { value: Type; label: string }[] = [
  { value: "all", label: "Everything" },
  { value: "deposit", label: "Deposits" },
  { value: "withdrawal", label: "Withdrawals" },
  { value: "credit", label: "Manual credits" },
  { value: "debit", label: "Manual debits" },
  { value: "bonus", label: "With bonus" },
];

const NAMES = { deposit: "Deposit", withdrawal: "Withdrawal", credit: "Manual credit", debit: "Manual debit" };

/** Read-only. A mistake is corrected with a new wallet adjustment, never by editing history. */
export function TransactionsSection({ onOpenMember }: { onOpenMember: (id: string) => void }) {
  const [type, setType] = useState<Type>("all");
  const [status, setStatus] = useState("all");
  const [form, setForm] = useState({ q: "", from: "", to: "" });
  const [filter, setFilter] = useState(form);
  const [page, setPage] = useState(1);
  const [data, setData] = useState<TransactionListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.transactions({ type, status, ...filter, page });
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [type, status, filter, page]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const exportUrl = `/api/admin/transactions?${qs({ type, status, ...filter, format: "csv" })}`;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Transactions and activity"
        description="Every deposit, withdrawal and manual wallet change. History cannot be edited."
        actions={
          <a href={exportUrl} download className={buttonQuiet}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </a>
        }
      />

      <Segmented label="Transaction type" options={TYPES} value={type} onChange={(v) => { setType(v); setPage(1); }} />

      <Card>
        <form
          className="grid gap-3 sm:grid-cols-2 lg:grid-cols-[2fr_1fr_1fr_1fr_auto] lg:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setFilter({ ...form, q: form.q.trim() });
          }}
        >
          <div>
            <Label htmlFor="tx-q">Reference, member, phone or wallet</Label>
            <div className="relative">
              <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
              <input id="tx-q" value={form.q} onChange={(e) => setForm({ ...form, q: e.target.value })} className={cn(input, "pl-9")} />
            </div>
          </div>
          <div>
            <Label htmlFor="tx-status">Status</Label>
            <select id="tx-status" value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} className={input}>
              <option value="all">All</option>
              <option value="pending">Pending</option>
              <option value="approved">Approved</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>
          <div>
            <Label htmlFor="tx-from">From</Label>
            <input id="tx-from" type="date" value={form.from} onChange={(e) => setForm({ ...form, from: e.target.value })} className={input} />
          </div>
          <div>
            <Label htmlFor="tx-to">To</Label>
            <input id="tx-to" type="date" value={form.to} onChange={(e) => setForm({ ...form, to: e.target.value })} className={input} />
          </div>
          <button type="submit" className={button}>Filter</button>
        </form>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!data ? (
        <Loading label="Loading transactions…" />
      ) : data.rows.length === 0 ? (
        <Empty>No transaction matches.</Empty>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Reference</Th>
                <Th>Member</Th>
                <Th>Type</Th>
                <Th className="text-right">Amount</Th>
                <Th className="text-right">Balance change</Th>
                <Th>Status</Th>
                <Th>Date</Th>
              </tr>
            </thead>
            <tbody>
              {data.rows.map((t) => (
                <tr key={t.id}>
                  <Td><span className="font-mono text-xs">{t.ref}</span></Td>
                  <Td>
                    <button type="button" onClick={() => onOpenMember(t.memberId)} className="font-semibold text-primary hover:underline">
                      {t.memberName}
                    </button>
                  </Td>
                  <Td>
                    <span className="text-sm">{NAMES[t.type]}</span>
                    {t.adminName ? <span className="block text-xs text-text-muted">by {t.adminName}</span> : null}
                  </Td>
                  <Td className="text-right font-semibold tabular-nums">
                    {formatMoney(t.amount)}
                    {t.type === "deposit" && t.bonus > 0 ? (
                      <span className="block text-xs text-amber-500">
                        {formatMoney(t.credit)} total · {formatMoney(t.bonus)} promo
                      </span>
                    ) : null}
                  </Td>
                  <Td className="text-right text-xs tabular-nums text-text-muted">
                    {t.balanceBefore !== null && t.balanceAfter !== null ? `${formatMoney(t.balanceBefore)} → ${formatMoney(t.balanceAfter)}` : "—"}
                  </Td>
                  <Td><Badge tone={statusTone(t.status)}>{t.status}</Badge></Td>
                  <Td className="text-xs text-text-muted">{formatDateTime(t.createdAt)}</Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <Pager page={data.page} pages={Math.max(1, Math.ceil(data.total / data.pageSize))} total={data.total} noun="transaction" onPage={setPage} />
        </Card>
      )}
    </div>
  );
}
