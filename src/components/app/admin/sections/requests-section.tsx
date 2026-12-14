"use client";
import { useCallback, useEffect, useState } from "react";
import { ImageIcon, Search } from "lucide-react";
import { adminApi, type RequestListResponse } from "@/lib/admin/api";
import { formatDateTime, formatMoney, formatRatio } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorBox,
  Label,
  Loading,
  Modal,
  PageHeader,
  TableWrap,
  Td,
  Th,
  button,
  buttonDanger,
  buttonQuiet,
  input,
  useToast,
} from "../kit";

type Row = RequestListResponse["rows"][number];

/** One queue for deposits and one for withdrawals. Decisions run in the SQL function. */
export function RequestsSection({ type }: { type: "deposit" | "withdrawal" }) {
  const [status, setStatus] = useState("pending");
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<RequestListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState<Row | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.requests({ type, status, q: term, page });
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [type, status, term, page]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;
  const title = type === "deposit" ? "Deposits" : "Withdrawals";

  return (
    <div className="space-y-4">
      <PageHeader
        title={title}
        description={
          type === "deposit"
            ? "Approve a deposit once the payment is checked. Approval credits the wallet one time."
            : "Approving means the request is processed. Money was held when the member asked."
        }
      />

      <Card>
        <form
          className="flex flex-col gap-2 sm:flex-row"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setTerm(q.trim());
          }}
        >
          <div className="relative flex-1">
            <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Reference, token, phone or member" aria-label="Search requests" className={cn(input, "pl-9")} />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={cn(input, "sm:w-44")}>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
            <option value="all">All</option>
          </select>
          <button type="submit" className={button}>Search</button>
        </form>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      {!data ? (
        <Loading label={`Loading ${title.toLowerCase()}…`} />
      ) : data.rows.length === 0 ? (
        <Empty>No {status === "all" ? "" : status} {title.toLowerCase()}.</Empty>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Reference</Th>
                <Th>Member</Th>
                <Th className="text-right">Amount</Th>
                {type === "deposit" ? <Th className="text-right">Promo credit</Th> : <Th>Network</Th>}
                <Th>Status</Th>
                <Th>Submitted</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.id}>
                  <Td><span className="font-mono text-xs">{r.ref}</span></Td>
                  <Td>
                    <p className="font-semibold">{r.memberName}</p>
                    <p className="text-xs text-text-muted">{r.phone}</p>
                  </Td>
                  <Td className="text-right font-semibold tabular-nums">{formatMoney(r.amount)}</Td>
                  {type === "deposit" ? (
                    <Td className="text-right text-xs tabular-nums text-amber-500">
                      {r.bonus > 0 ? `+${formatMoney(r.bonus)}` : "—"}
                      <span className="block text-text-muted">{formatMoney(r.credit)} credit</span>
                    </Td>
                  ) : (
                    <Td className="text-xs">{r.network ?? "—"}</Td>
                  )}
                  <Td><Badge tone={r.status === "approved" ? "good" : r.status === "rejected" ? "bad" : "warn"}>{r.status}</Badge></Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{formatDateTime(r.createdAt)}</Td>
                  <Td>
                    <button type="button" onClick={() => setOpen(r)} className="text-xs font-bold text-primary">
                      Open
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
            <span>{data.total} request{data.total === 1 ? "" : "s"} · page {data.page} of {pages}</span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={cn(buttonQuiet, "py-1.5")}>Previous</button>
              <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={cn(buttonQuiet, "py-1.5")}>Next</button>
            </div>
          </div>
        </Card>
      )}

      {open ? (
        <RequestDetail
          row={open}
          onClose={() => setOpen(null)}
          onChanged={() => {
            setOpen(null);
            void Promise.resolve().then(load);
          }}
        />
      ) : null}
    </div>
  );
}

function RequestDetail({ row, onClose, onChanged }: { row: Row; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [decision, setDecision] = useState<"approved" | "rejected" | null>(null);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [shot, setShot] = useState<string | null>(null);
  const [shotError, setShotError] = useState<string | null>(null);
  const [shotBusy, setShotBusy] = useState(false);
  const deposit = row.type === "deposit";

  async function openShot() {
    setShotBusy(true);
    setShotError(null);
    const result = await adminApi.screenshotUrl(row.id);
    setShotBusy(false);
    if (result.ok) setShot(result.value.url);
    else setShotError(result.error);
  }

  async function decide() {
    if (!decision) return;
    setBusy(true);
    const result = await adminApi.decide(row.id, decision, note);
    setBusy(false);
    if (!result.ok) {
      toast.push("error", result.error);
      return;
    }
    toast.push("success", decision === "approved" ? "Request approved." : "Request rejected.");
    onChanged();
  }

  return (
    <Modal title={`${deposit ? "Deposit" : "Withdrawal"} ${row.ref}`} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={row.status === "approved" ? "good" : row.status === "rejected" ? "bad" : "warn"}>{row.status}</Badge>
          <span className="text-sm text-text-muted">{formatDateTime(row.createdAt)}</span>
        </div>

        <dl className="grid gap-x-4 gap-y-2 text-sm sm:grid-cols-2">
          <Info label="Member" value={row.memberName} />
          <Info label="Wallet ID" value={row.memberWallet} />
          <Info label={deposit ? "Paid from" : "Pay out to"} value={row.phone} />
          <Info label={deposit ? "Token number" : "Network"} value={deposit ? row.tokenNumber ?? "—" : row.network ?? "—"} />
          <Info label={deposit ? "Amount paid" : "Amount"} value={formatMoney(row.amount)} />
          {deposit ? <Info label={`Credit at ${formatRatio(row.multiplier)}`} value={formatMoney(row.credit)} /> : null}
          {deposit && row.promoCredit > 0 ? (
            <Info label="Promo credit (not withdrawable)" value={formatMoney(row.promoCredit)} />
          ) : null}
          {deposit ? <Info label="Adds to withdrawable balance" value={formatMoney(row.amount)} /> : null}
          {row.decidedAt ? <Info label="Decided" value={formatDateTime(row.decidedAt)} /> : null}
          {row.note ? <Info label="Note" value={row.note} /> : null}
        </dl>

        {deposit && row.hasScreenshot ? (
          <div>
            <button type="button" onClick={openShot} disabled={shotBusy} className={buttonQuiet}>
              <ImageIcon size={14} aria-hidden="true" /> {shotBusy ? "Opening…" : "View payment screenshot"}
            </button>
            {shotError ? <p className="mt-1 text-xs text-red-500">{shotError}</p> : null}
            {shot ? (
              <div className="mt-2 rounded-xl border border-border bg-background p-2">
                {/* Signed URL, valid for one minute. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot} alt="Payment screenshot submitted by the member" className="max-h-80 w-auto rounded-lg object-contain" />
              </div>
            ) : null}
          </div>
        ) : null}

        {row.status === "pending" ? (
          <div className="space-y-3 border-t border-border pt-4">
            <Label htmlFor="decision-note">Decision note for the member (optional)</Label>
            <input id="decision-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} className={input} />
            <div className="grid grid-cols-2 gap-2">
              <button type="button" onClick={() => setDecision("approved")} className={button}>Approve</button>
              <button type="button" onClick={() => setDecision("rejected")} className={buttonDanger}>Reject</button>
            </div>
            <p className="text-xs text-text-muted">
              {deposit
                ? "Approval adds the paid amount to the withdrawable balance and the rest to promo credit. Rejection credits nothing."
                : "Approval pays out the held money. Rejection returns it to the wallet."}
            </p>
          </div>
        ) : null}

        <Confirm
          open={decision !== null}
          danger={decision === "rejected"}
          title={decision === "approved" ? "Approve this request?" : "Reject this request?"}
          body={
            deposit
              ? decision === "approved"
                ? `Add ${formatMoney(row.amount)} to ${row.memberName}'s withdrawable balance${
                    row.promoCredit > 0
                      ? ` and ${formatMoney(row.promoCredit)} to promo credit (not withdrawable)`
                      : ""
                  }. This cannot be undone.`
                : `Reject the deposit from ${row.memberName}. Nothing is credited.`
              : decision === "approved"
                ? `Mark ${formatMoney(row.amount)} as paid to ${row.memberName}.`
                : `Reject the withdrawal and return ${formatMoney(row.amount)} to ${row.memberName}.`
          }
          confirmLabel={decision === "approved" ? "Approve" : "Reject"}
          busy={busy}
          onCancel={() => setDecision(null)}
          onConfirm={() => void decide()}
        />
      </div>
    </Modal>
  );
}

function Info({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-[0.65rem] font-bold uppercase tracking-wide text-text-muted">{label}</dt>
      <dd className="break-words text-text">{value}</dd>
    </div>
  );
}
