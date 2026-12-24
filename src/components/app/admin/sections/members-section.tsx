"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { Ban, CheckCircle2, Download, Pencil, Search, Wallet } from "lucide-react";
import { adminApi, qs, type MemberDetailResponse, type MemberListResponse } from "@/lib/admin/api";
import type { AdminMemberRow } from "@/lib/admin/types";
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

export function MembersSection({ initialMember, initialQuery = "", onOpenWallet }: { initialMember: string | null; initialQuery?: string; onOpenWallet: (id: string) => void }) {
  const [q, setQ] = useState(initialQuery);
  const [term, setTerm] = useState(initialQuery);
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("recent");
  const [page, setPage] = useState(1);
  const [joined, setJoined] = useState({ from: "", to: "" });
  const [data, setData] = useState<MemberListResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selected, setSelected] = useState<string | null>(initialMember);

  // The console search bar and notification links can change these while the section is open.
  // Adjusting state during render is the documented React pattern for a changed prop.
  const [prevMember, setPrevMember] = useState(initialMember);
  if (initialMember !== prevMember) {
    setPrevMember(initialMember);
    setSelected(initialMember);
  }
  const [prevQuery, setPrevQuery] = useState(initialQuery);
  if (initialQuery !== prevQuery) {
    setPrevQuery(initialQuery);
    setQ(initialQuery);
    setTerm(initialQuery);
    setStatus("all");
    setPage(1);
  }

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.members({ q: term, status, sort, page, ...joined });
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [term, status, sort, page, joined]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Members"
        description="Every registered account. Search by name, phone, email or wallet ID."
        actions={
          <a href={`/api/admin/members?${qs({ q: term, status, sort, ...joined, format: "csv" })}`} download className={buttonQuiet}>
            <Download size={14} aria-hidden="true" /> Export CSV
          </a>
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
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, phone, email or wallet ID" aria-label="Search members" className={cn(input, "pl-9")} />
          </div>
          <select value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }} aria-label="Filter by status" className={cn(input, "sm:w-40")}>
            <option value="all">All accounts</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort members" className={cn(input, "sm:w-44")}>
            <option value="recent">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="balance">Highest balance</option>
            <option value="deposits">Most deposited</option>
            <option value="username">Name A to Z</option>
          </select>
          <button type="submit" className={button}>Search</button>
        </form>
        <div className="mt-3 grid grid-cols-2 gap-2 sm:flex">
          <div>
            <Label htmlFor="joined-from">Joined from</Label>
            <input id="joined-from" type="date" value={joined.from} onChange={(e) => { setJoined({ ...joined, from: e.target.value }); setPage(1); }} className={input} />
          </div>
          <div>
            <Label htmlFor="joined-to">Joined to</Label>
            <input id="joined-to" type="date" value={joined.to} onChange={(e) => { setJoined({ ...joined, to: e.target.value }); setPage(1); }} className={input} />
          </div>
        </div>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      {!data ? (
        <Loading label="Loading members…" />
      ) : data.rows.length === 0 ? (
        <Empty>No member matches that search.</Empty>
      ) : (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Member</Th>
                <Th>Wallet ID</Th>
                <Th className="text-right">Balance</Th>
                <Th className="text-right">Deposits</Th>
                <Th>Status</Th>
                <Th>Joined</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <p className="font-semibold">{m.username}</p>
                    <p className="text-xs text-text-muted">{m.phone} · {m.email}</p>
                  </Td>
                  <Td><span className="font-mono text-xs">{m.walletId}</span></Td>
                  <Td className="text-right font-semibold tabular-nums">
                    {formatMoney(m.balance)}
                    {m.promoBalance > 0 ? (
                      <span className="block text-xs font-normal text-amber-500">{formatMoney(m.promoBalance)} promo</span>
                    ) : null}
                  </Td>
                  <Td className="text-right tabular-nums">{formatMoney(m.depositsTotal)}</Td>
                  <Td>
                    <div className="flex flex-wrap gap-1">
                      <Badge tone={m.status === "active" ? "good" : "bad"}>{m.status}</Badge>
                      {m.pendingCount > 0 ? <Badge tone="warn">{m.pendingCount} pending</Badge> : null}
                    </div>
                  </Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{formatDateTime(m.createdAt)}</Td>
                  <Td>
                    <button type="button" onClick={() => setSelected(m.id)} className="text-xs font-bold text-primary">
                      Open
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
            <span>
              {data.total} member{data.total === 1 ? "" : "s"} · page {data.page} of {pages}
            </span>
            <div className="flex gap-2">
              <button type="button" disabled={page <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))} className={cn(buttonQuiet, "py-1.5")}>
                Previous
              </button>
              <button type="button" disabled={page >= pages} onClick={() => setPage((p) => p + 1)} className={cn(buttonQuiet, "py-1.5")}>
                Next
              </button>
            </div>
          </div>
        </Card>
      )}

      {selected ? (
        <MemberDetail
          id={selected}
          onClose={() => setSelected(null)}
          onChanged={() => void load()}
          onOpenWallet={() => {
            const id = selected;
            setSelected(null);
            onOpenWallet(id);
          }}
        />
      ) : null}
    </div>
  );
}

const TABS = ["Profile", "Money", "Adjustments", "Tickets", "Audit"] as const;

function MemberDetail({ id, onClose, onChanged, onOpenWallet }: { id: string; onClose: () => void; onChanged: () => void; onOpenWallet: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<MemberDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<(typeof TABS)[number]>("Profile");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [edit, setEdit] = useState<{ username: string; phone: string } | null>(null);
  const [suspendOpen, setSuspendOpen] = useState(false);

  const load = useCallback(async () => {
    const result = await adminApi.member(id);
    if (result.ok) {
      setData(result.value);
      setNote(result.value.member.adminNote);
    } else setError(result.error);
  }, [id]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function patch(input: Parameters<typeof adminApi.updateMember>[0], message: string) {
    setBusy(true);
    const result = await adminApi.updateMember(input);
    setBusy(false);
    if (!result.ok) {
      toast.push("error", result.error);
      return;
    }
    toast.push("success", message);
    await load();
    onChanged();
  }

  const member = data?.member;

  return (
    <Modal title={member ? member.username : "Member"} onClose={onClose}>
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!member ? (
        <Loading label="Loading the member…" />
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-[0.65rem] font-bold uppercase text-text-muted">Balance</p>
              <p className="font-display text-lg font-extrabold text-text">{formatMoney(member.balance)}</p>
              {member.promoBalance > 0 ? (
                <p className="text-xs text-amber-500">{formatMoney(member.promoBalance)} promo (not withdrawable)</p>
              ) : null}
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-[0.65rem] font-bold uppercase text-text-muted">Deposits</p>
              <p className="font-display text-lg font-extrabold text-text">{formatMoney(member.depositsTotal)}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-[0.65rem] font-bold uppercase text-text-muted">Withdrawals</p>
              <p className="font-display text-lg font-extrabold text-text">{formatMoney(member.withdrawalsTotal)}</p>
            </div>
            <div className="rounded-xl border border-border bg-background p-3">
              <p className="text-[0.65rem] font-bold uppercase text-text-muted">Promo credit</p>
              <p className="font-display text-lg font-extrabold text-text">{formatMoney(member.promoBalance)}</p>
              <p className="text-[0.65rem] text-text-muted">Not withdrawable</p>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            <button type="button" onClick={onOpenWallet} className={cn(button, "py-2")}>
              <Wallet size={14} aria-hidden="true" /> Adjust wallet
            </button>
            {member.status === "active" ? (
              <button type="button" onClick={() => setSuspendOpen(true)} className={cn(buttonDanger, "py-2")}>
                <Ban size={14} aria-hidden="true" /> Suspend
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => void patch({ id, status: "active" }, "Account reactivated.")} className={cn(buttonQuiet, "py-2")}>
                <CheckCircle2 size={14} aria-hidden="true" /> Reactivate
              </button>
            )}
            <button type="button" disabled={busy} onClick={() => setEdit(edit ? null : { username: member.username, phone: member.phone })} className={cn(buttonQuiet, "py-2")}>
              <Pencil size={14} aria-hidden="true" /> Edit profile
            </button>
          </div>

          {edit ? (
            <form
              className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                void patch({ id, username: edit.username, phone: edit.phone }, "Profile saved.");
                setEdit(null);
              }}
            >
              <div>
                <Label htmlFor="m-username">Username</Label>
                <input id="m-username" value={edit.username} onChange={(e) => setEdit({ ...edit, username: e.target.value })} className={input} />
              </div>
              <div>
                <Label htmlFor="m-phone">Phone</Label>
                <input id="m-phone" value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} className={input} />
              </div>
              <div className="sm:col-span-2">
                <button type="submit" disabled={busy} className={button}>Save profile</button>
              </div>
            </form>
          ) : null}

          <div className="grid gap-2 rounded-xl border border-border bg-background p-3 sm:grid-cols-2">
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" checked={member.canDeposit} disabled={busy} onChange={(e) => void patch({ id, canDeposit: e.target.checked }, e.target.checked ? "Deposits allowed." : "Deposits blocked.")} />
              Can make deposits
            </label>
            <label className="flex items-center gap-2 text-sm text-text">
              <input type="checkbox" checked={member.canWithdraw} disabled={busy} onChange={(e) => void patch({ id, canWithdraw: e.target.checked }, e.target.checked ? "Withdrawals allowed." : "Withdrawals blocked.")} />
              Can request withdrawals
            </label>
          </div>

          <div className="grid gap-3 rounded-xl border border-border bg-background p-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="m-stage">Withdrawal stage</Label>
              <select
                id="m-stage"
                value={member.stage === null ? "" : String(member.stage)}
                disabled={busy}
                onChange={(e) => {
                  const val = e.target.value === "" ? null : Number(e.target.value);
                  void patch({ id, stage: val }, val === null ? "Stage cleared." : `Stage set to ${val}.`);
                }}
                className={input}
              >
                <option value="">Neutral (no stage)</option>
                <option value="0">Stage 0 — New</option>
                <option value="1">Stage 1 — Verified</option>
                <option value="2">Stage 2 — Active</option>
                <option value="3">Stage 3 — Locked</option>
                <option value="4">Stage 4 — VIP</option>
              </select>
              <p className="mt-1 text-[0.65rem] text-text-muted">
                Stages 0–1 block withdrawals. Stage 3 requires deposit ratio + admin unblock. Stage 4 is VIP.
              </p>
            </div>
            <div>
              <label className="flex items-center gap-2 text-sm text-text">
                <input
                  type="checkbox"
                  checked={member.blocked}
                  disabled={busy}
                  onChange={(e) => void patch({ id, blocked: e.target.checked }, e.target.checked ? "Member blocked from withdrawals." : "Member unblocked.")}
                />
                Blocked from withdrawals
              </label>
              <p className="mt-1 text-[0.65rem] text-text-muted">
                Separate from suspension. Stage 3 members are auto-blocked until admin unblocks.
              </p>
            </div>
          </div>

          <div>
            <Label htmlFor="admin-note">Internal note (members never see this)</Label>
            <textarea id="admin-note" rows={2} value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} className={input} />
            <button type="button" disabled={busy} onClick={() => void patch({ id, adminNote: note }, "Note saved.")} className={cn(buttonQuiet, "mt-2 py-1.5")}>
              Save note
            </button>
          </div>

          <div role="tablist" aria-label="Member details" className="flex flex-wrap gap-1 border-b border-border pb-1">
            {TABS.map((t) => (
              <button
                key={t}
                role="tab"
                aria-selected={tab === t}
                onClick={() => setTab(t)}
                className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", tab === t ? "bg-primary/15 text-secondary" : "text-text-muted hover:text-text")}
              >
                {t}
              </button>
            ))}
          </div>

          <div className="max-h-72 overflow-y-auto text-sm">
            {tab === "Profile" ? (
              <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-2">
                <Info label="Phone" value={member.phone} />
                <Info label="Email" value={member.email} />
                <Info label="Wallet ID" value={member.walletId} />
                <Info label="Role" value={member.role} />
                <Info label="Status" value={member.status} />
                <Info label="Joined" value={formatDateTime(member.createdAt)} />
                <Info label="Last sign-in" value={member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Not recorded"} />
                <Info label="Withdrawal stage" value={member.stage === null ? "Neutral" : `Stage ${member.stage}`} />
                <Info label="Blocked" value={member.blocked ? "Yes" : "No"} />
                <Info label="Pending requests" value={String(member.pendingCount)} />
              </dl>
            ) : null}

            {tab === "Money" ? (
              data.requests.length === 0 ? (
                <Empty>No deposits or withdrawals yet.</Empty>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.requests.map((r) => (
                    <li key={r.id} className="flex items-center justify-between gap-2 py-2">
                      <div>
                        <p className="font-semibold capitalize">{r.type} · {formatMoney(r.amount)}</p>
                        <p className="text-xs text-text-muted">{r.ref} · {formatDateTime(r.createdAt)}</p>
                      </div>
                      <Badge tone={r.status === "approved" ? "good" : r.status === "rejected" ? "bad" : "warn"}>{r.status}</Badge>
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            {tab === "Adjustments" ? (
              data.adjustments.length === 0 ? (
                <Empty>No manual adjustment for this member.</Empty>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.adjustments.map((a) => (
                    <li key={a.id} className="py-2">
                      <p className="font-semibold">
                        {a.kind === "credit" ? "+" : "−"}
                        {formatMoney(a.amount)} · {a.reason}
                      </p>
                      <p className="text-xs text-text-muted">
                        {a.ref} · {formatMoney(a.balanceBefore)} → {formatMoney(a.balanceAfter)} · {formatDateTime(a.createdAt)}
                      </p>
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            {tab === "Tickets" ? (
              data.tickets.length === 0 ? (
                <Empty>No tickets from this member.</Empty>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.tickets.map((t) => (
                    <li key={t.id} className="py-2">
                      <p className="font-semibold">{t.subject}</p>
                      <p className="text-xs text-text-muted">{t.status} · {formatDateTime(t.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )
            ) : null}

            {tab === "Audit" ? (
              data.audit.length === 0 ? (
                <Empty>No administrator action on this account.</Empty>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.audit.map((a) => (
                    <li key={a.id} className="py-2">
                      <p className="font-mono text-xs font-semibold">{a.action}</p>
                      <p className="text-xs text-text-muted">{a.actorName ?? "System"} · {formatDateTime(a.createdAt)}</p>
                    </li>
                  ))}
                </ul>
              )
            ) : null}
          </div>

          <Confirm
            open={suspendOpen}
            danger
            title={`Suspend ${member.username}?`}
            body="The account keeps its money and history. The member cannot deposit or withdraw until you reactivate it."
            confirmLabel="Suspend account"
            busy={busy}
            onCancel={() => setSuspendOpen(false)}
            onConfirm={async () => {
              await patch({ id, status: "suspended" }, "Account suspended.");
              setSuspendOpen(false);
            }}
          />
        </div>
      )}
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

export function useMemberOptions(query: string) {
  const [rows, setRows] = useState<AdminMemberRow[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let alive = true;
    if (query.trim().length < 2) return;
    const timer = setTimeout(async () => {
      setLoading(true);
      const result = await adminApi.members({ q: query.trim(), page: 1 });
      if (!alive) return;
      setLoading(false);
      if (result.ok) setRows(result.value.rows);
    }, 300);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [query]);

  return useMemo(() => ({ rows, loading }), [rows, loading]);
}
