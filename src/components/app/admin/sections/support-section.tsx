"use client";
import { useCallback, useEffect, useState } from "react";
import { Search } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AdminTicket } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { Badge, Card, Empty, ErrorBox, Label, Loading, Modal, PageHeader, button, buttonQuiet, input, useToast } from "../kit";

const STATUSES = ["all", "open", "in_progress", "awaiting_response", "resolved", "closed"] as const;
const label = (value: string) => value.replace(/_/g, " ");

const tone = (status: string) =>
  status === "open" ? "warn" : status === "resolved" ? "good" : status === "closed" ? "neutral" : "info";

export function SupportSection() {
  const [status, setStatus] = useState<string>("all");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [rows, setRows] = useState<AdminTicket[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<AdminTicket | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.tickets({ status, q: term });
    if (result.ok) setRows(result.value.rows);
    else setError(result.error);
  }, [status, term]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader title="Support tickets" description="Read the message, answer the member, and set the state. Internal notes stay private." />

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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Subject, message, member or phone" aria-label="Search tickets" className={cn(input, "pl-9")} />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status" className={cn(input, "sm:w-48")}>
            {STATUSES.map((s) => (
              <option key={s} value={s}>{s === "all" ? "All tickets" : label(s)}</option>
            ))}
          </select>
          <button type="submit" className={button}>Search</button>
        </form>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!rows ? (
        <Loading label="Loading tickets…" />
      ) : rows.length === 0 ? (
        <Empty>No ticket matches.</Empty>
      ) : (
        <ul className="space-y-2">
          {rows.map((t) => (
            <li key={t.id}>
              <button type="button" onClick={() => setOpen(t)} className="w-full rounded-2xl border border-border bg-surface p-4 text-left transition hover:border-primary/40">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <p className="font-semibold text-text">{t.subject}</p>
                  <div className="flex gap-1">
                    <Badge tone={tone(t.status) as "good" | "warn" | "bad" | "info" | "neutral"}>{label(t.status)}</Badge>
                    <Badge tone={t.priority === "urgent" || t.priority === "high" ? "bad" : "neutral"}>{t.priority}</Badge>
                  </div>
                </div>
                <p className="mt-1 line-clamp-2 text-sm text-text-muted">{t.message}</p>
                <p className="mt-1 text-xs text-text-muted">
                  {t.memberName} · {t.memberPhone} · {formatDateTime(t.createdAt)}
                  {t.adminReply ? " · answered" : ""}
                </p>
              </button>
            </li>
          ))}
        </ul>
      )}

      {open ? <TicketDetail ticket={open} onClose={() => setOpen(null)} onSaved={() => { setOpen(null); void Promise.resolve().then(load); }} /> : null}
    </div>
  );
}

function TicketDetail({ ticket, onClose, onSaved }: { ticket: AdminTicket; onClose: () => void; onSaved: () => void }) {
  const toast = useToast();
  const [status, setStatus] = useState(ticket.status);
  const [priority, setPriority] = useState(ticket.priority);
  const [reply, setReply] = useState(ticket.adminReply);
  const [note, setNote] = useState(ticket.internalNote);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    const result = await adminApi.updateTicket({ id: ticket.id, status, priority, adminReply: reply, internalNote: note });
    setBusy(false);
    if (!result.ok) return toast.push("error", result.error);
    toast.push("success", "Ticket saved.");
    onSaved();
  }

  return (
    <Modal title={ticket.subject} onClose={onClose}>
      <div className="space-y-4 text-sm">
        <p className="text-xs text-text-muted">{ticket.memberName} · {ticket.memberPhone} · {formatDateTime(ticket.createdAt)}</p>
        <div className="rounded-xl border border-border bg-background p-3">
          <p className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">Member wrote</p>
          <p className="mt-1 whitespace-pre-line text-text">{ticket.message}</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <Label htmlFor="t-status">Status</Label>
            <select id="t-status" value={status} onChange={(e) => setStatus(e.target.value as AdminTicket["status"])} className={input}>
              {STATUSES.filter((s) => s !== "all").map((s) => (
                <option key={s} value={s}>{label(s)}</option>
              ))}
            </select>
          </div>
          <div>
            <Label htmlFor="t-priority">Priority</Label>
            <select id="t-priority" value={priority} onChange={(e) => setPriority(e.target.value as AdminTicket["priority"])} className={input}>
              {["low", "normal", "high", "urgent"].map((p) => (
                <option key={p} value={p}>{p}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <Label htmlFor="t-reply">Reply to the member (they see this)</Label>
          <textarea id="t-reply" rows={3} value={reply} onChange={(e) => setReply(e.target.value)} maxLength={1000} className={input} />
        </div>
        <div>
          <Label htmlFor="t-note">Internal note (members never see this)</Label>
          <textarea id="t-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={input} />
        </div>

        <div className="grid grid-cols-2 gap-2">
          <button type="button" disabled={busy} onClick={() => void save()} className={button}>{busy ? "Saving…" : "Save ticket"}</button>
          <button type="button" onClick={onClose} className={buttonQuiet}>Close</button>
        </div>
      </div>
    </Modal>
  );
}
