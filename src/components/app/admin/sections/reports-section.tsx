"use client";
import { useCallback, useEffect, useState } from "react";
import { Download } from "lucide-react";
import { adminApi, type ReportResponse } from "@/lib/admin/api";
import { formatMoney } from "@/lib/wallet/format";
import { Card, Empty, ErrorBox, Label, Loading, PageHeader, TableWrap, Td, Th, TrendChart, button, input } from "../kit";

const today = () => new Date().toISOString().slice(0, 10);
const monthAgo = () => new Date(Date.now() - 29 * 86_400_000).toISOString().slice(0, 10);

export function ReportsSection() {
  const [from, setFrom] = useState(monthAgo);
  const [to, setTo] = useState(today);
  const [data, setData] = useState<ReportResponse | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.reports(from, to);
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [from, to]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  function exportCsv() {
    if (!data) return;
    const lines = ["Period,Type,Status,Count,Amount in GH₵"];
    for (const r of data.rows) {
      lines.push([`${data.from} to ${data.to}`, r.kind, r.status ?? "-", String(r.count), (r.amount / 100).toFixed(2)].join(","));
    }
    lines.push("", "Day,New members,Deposits,Withdrawals,Adjustments");
    for (const d of data.daily) lines.push([d.day, d.members, d.deposits, d.withdrawals, d.adjustments].join(","));
    const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `veltrixtoken-report-${data.from}-to-${data.to}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <PageHeader
        title="Reports and analytics"
        description="All figures come from the requests and adjustment tables. Pending money is never counted as completed."
        actions={
          <button type="button" onClick={exportCsv} disabled={!data} className={button}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </button>
        }
      />

      <Card>
        <form
          className="flex flex-col gap-2 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            void Promise.resolve().then(load);
          }}
        >
          <div>
            <Label htmlFor="from">From</Label>
            <input id="from" type="date" value={from} onChange={(e) => setFrom(e.target.value)} className={input} />
          </div>
          <div>
            <Label htmlFor="to">To</Label>
            <input id="to" type="date" value={to} onChange={(e) => setTo(e.target.value)} className={input} />
          </div>
          <button type="submit" className={button}>Run report</button>
        </form>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!data ? (
        <Loading label="Running the report…" />
      ) : (
        <>
          <Card title="Deposits approved per day" subtitle={`${data.from} to ${data.to}`}>
            <TrendChart data={data.daily.map((d) => ({ day: d.day, value: d.deposits }))} format={formatMoney} label="Deposits approved per day" />
          </Card>

          <Card title="Summary" subtitle="Submitted, approved and rejected are counted apart.">
            {data.rows.length === 0 ? (
              <Empty>Nothing in this period.</Empty>
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Type</Th>
                    <Th>Status</Th>
                    <Th className="text-right">Count</Th>
                    <Th className="text-right">Amount</Th>
                    <Th className="text-right">Bonus</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.rows.map((r) => (
                    <tr key={`${r.kind}-${r.status}`}>
                      <Td className="capitalize">{r.kind.replace("_", " ")}</Td>
                      <Td className="capitalize">{r.status ?? "—"}</Td>
                      <Td className="text-right tabular-nums">{r.count}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(r.amount)}</Td>
                      <Td className="text-right tabular-nums text-amber-500">{r.bonus ? formatMoney(r.bonus) : "—"}</Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>

          <Card title="Top depositors in this period">
            {data.topMembers.length === 0 ? (
              <Empty>No members.</Empty>
            ) : (
              <TableWrap>
                <thead>
                  <tr>
                    <Th>Member</Th>
                    <Th>Wallet</Th>
                    <Th className="text-right">Deposits</Th>
                    <Th className="text-right">Balance now</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.topMembers.map((m) => (
                    <tr key={m.wallet_id}>
                      <Td className="font-semibold">{m.username}</Td>
                      <Td className="font-mono text-xs">{m.wallet_id}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(m.deposits)}</Td>
                      <Td className="text-right tabular-nums">{formatMoney(m.balance)}</Td>
                    </tr>
                  ))}
                </tbody>
              </TableWrap>
            )}
          </Card>
        </>
      )}
    </div>
  );
}
