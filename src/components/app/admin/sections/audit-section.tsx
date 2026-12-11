"use client";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AuditEntry } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { Badge, Card, Empty, ErrorBox, Loading, PageHeader, TableWrap, Td, Th, button, input } from "../kit";

const label = (action: string) => action.replace(/_/g, " ");

export function AuditSection() {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState<AuditEntry[] | null>(null);
  const [actions, setActions] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.audit(term);
    if (result.ok) {
      setRows(result.value.rows);
      setActions(result.value.actions);
    } else setError(result.error);
  }, [term]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader title="Administrator activity" description="Every sensitive action, newest first. There is no delete button here, by design." />

      <Card>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            setTerm(q.trim());
          }}
        >
          <div className="relative flex-1">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Action or administrator" aria-label="Search the log" className={cn(input, "pl-9")} />
          </div>
          <button type="submit" className={button}>Search</button>
        </form>
        {actions.length > 0 ? (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {actions.slice(0, 12).map((a) => (
              <button
                key={a}
                type="button"
                onClick={() => {
                  setQ(a);
                  setTerm(a);
                }}
                className="rounded-full border border-border px-2.5 py-1 text-[0.7rem] font-semibold text-text-muted hover:border-primary/40 hover:text-text"
              >
                {label(a)}
              </button>
            ))}
          </div>
        ) : null}
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!rows ? (
        <Loading label="Reading the log…" />
      ) : rows.length === 0 ? (
        <Empty>No entry matches.</Empty>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>When</Th>
                <Th>Administrator</Th>
                <Th>Action</Th>
                <Th>Target</Th>
                <Th>Detail</Th>
              </tr>
            </thead>
            <tbody>
              {rows.map((entry) => (
                <tr key={entry.id}>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{formatDateTime(entry.createdAt)}</Td>
                  <Td className="text-sm">{entry.actorName ?? "System"}</Td>
                  <Td><Badge tone="info">{label(entry.action)}</Badge></Td>
                  <Td className="font-mono text-[0.7rem] text-text-muted">{entry.targetId ? `${entry.targetId.slice(0, 8)}…` : "—"}</Td>
                  <Td className="max-w-[22rem] break-words font-mono text-[0.68rem] text-text-muted">
                    {entry.detail ? JSON.stringify(entry.detail).slice(0, 180) : "—"}
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
        </Card>
      )}
    </div>
  );
}
