"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Ban, CheckCircle2, Download, KeyRound, LogIn, RefreshCw, Search, Shield, Trash2, Wallet } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminApi, type MemberDetailResponse, type StageMemberRow } from "@/lib/admin/api";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import {
  Badge,
  Card,
  Confirm,
  Empty,
  ErrorBox,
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

interface StageInfo {
  stage: number | null;
  label: string;
  count: number;
}

interface StagesResponse {
  stages: StageInfo[];
  base: number;
}

const STAGE_COLORS: Record<string, string> = {
  null: "bg-gray-500",
  "0": "bg-gray-400",
  "1": "bg-blue-500",
  "2": "bg-amber-500",
  "3": "bg-green-500",
  "4": "bg-emerald-500",
};

const BADGE_COLORS: Record<string, string> = {
  null: "bg-gray-500/20 text-gray-400",
  "0": "bg-gray-400/20 text-gray-300",
  "1": "bg-blue-500/20 text-blue-400",
  "2": "bg-amber-500/20 text-amber-400",
  "3": "bg-green-500/20 text-green-400",
  "4": "bg-emerald-500/20 text-emerald-400",
};

const BORDER_COLORS: Record<string, string> = {
  null: "border-gray-500/40",
  "0": "border-gray-400/40",
  "1": "border-blue-500/40",
  "2": "border-amber-500/40",
  "3": "border-green-500/40",
  "4": "border-emerald-500/40",
};

const STAGE_DESCRIPTIONS: Record<string, string> = {
  null: 'Default for every new signup. Any withdrawal attempt shows the "Deposit requirement" popup (needs GHS 600 deposited). Auto-promotes to Stage 0 the moment a single approved deposit hits GHS 1,000.',
  "0": 'Automatic — reached via a qualifying approved deposit while Neutral. Shows the "Withdrawal Deposit Required" popup (15% of withdrawal: 5% tax + 10% processing). Min withdrawal GHS 550.',
  "1": 'Manual — admin promotes from Stage 0. Still gated behind the "Deposit requirement" popup (GHS 1,000). Min withdrawal GHS 550.',
  "2": '"Additional deposit required" popup — must have approved deposits \u2265 10% of the withdrawal amount. Min withdrawal GHS 10,000.',
  "3": 'Auto-locks the account the moment it enters this stage. Two conditions, in order: (1) approved deposits \u2265 10% of the withdrawal amount ("Additional deposit required" popup); (2) once that is met, the "account blocked" popup shows until an admin unblocks. Min withdrawal GHS 40,000.',
  "4": 'No blocks — but still needs approved deposits \u2265 10% of the withdrawal amount ("Additional deposit required" popup if not yet met, rare for VIP accounts). Min withdrawal GHS 50,000.',
};

const STAGE_HEADERS: Record<string, string> = {
  null: "NEUTRAL",
  "0": "STAGE 0",
  "1": "STAGE 1",
  "2": "STAGE 2",
  "3": "STAGE 3",
  "4": "STAGE 4",
};

export function StagesSection() {
  const [data, setData] = useState<StagesResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selectedStage, setSelectedStage] = useState<{ stage: number | null; label: string } | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await adminApi.stages();
    if (result.ok) {
      setData(result.value);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading && !data) return <Loading />;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return null;

  if (selectedStage) {
    return (
      <StageMemberList
        stage={selectedStage.stage}
        label={selectedStage.label}
        onBack={() => { setSelectedStage(null); void load(); }}
      />
    );
  }

  const { stages, base } = data;

  function exportCsv() {
    if (!data) return;
    const header = "Stage,Label,Count,Percent\n";
    const rows = data.stages
      .map((s) => {
        const pct = data.base ? ((s.count / data.base) * 100).toFixed(1) : "0";
        return `${s.stage ?? "null"},${s.label},${s.count},${pct}%`;
      })
      .join("\n");
    const blob = new Blob([header + rows], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "veltrixtoken-stages.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  const flow = stages.map((s) => s.count).join(" \u2192 ");

  return (
    <>
      <PageHeader
        title="Player stages"
        description="Every new account starts Neutral. A qualifying deposit auto-promotes to Stage 0 — every move after that is manual, one stage at a time."
        actions={
          <div className="flex gap-2">
            <button type="button" onClick={() => void load()} className={buttonQuiet} disabled={loading}>
              <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Refresh
            </button>
            <button type="button" onClick={exportCsv} className={buttonQuiet}>
              <Download size={14} /> Export CSV
            </button>
          </div>
        }
      />

      {/* Flow bar at top */}
      <div className="flex items-center gap-1.5 rounded-xl border border-border bg-surface p-3">
        {stages.map((s) => {
          const key = String(s.stage);
          const widthPct = base ? Math.max(2, (s.count / base) * 100) : 2;
          return (
            <div key={key} className={cn("h-2 rounded-full transition-all duration-500", STAGE_COLORS[key])} style={{ width: `${widthPct}%`, minWidth: "8px" }} title={`${STAGE_HEADERS[key]}: ${s.count}`} />
          );
        })}
        <span className="ml-auto whitespace-nowrap text-xs font-semibold text-text-muted">
          {stages.map((s) => s.count).join(" \u203A ")}
        </span>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stages.map((s) => {
          const key = String(s.stage);
          const pct = base ? ((s.count / base) * 100).toFixed(0) : "0";
          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedStage({ stage: s.stage, label: s.label })}
              className="text-left"
            >
              <Card className={cn("relative overflow-hidden border transition-colors hover:border-primary/60", BORDER_COLORS[key])}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-full text-sm font-extrabold text-white", STAGE_COLORS[key])}>
                      {s.stage === null ? "\u2014" : s.stage}
                    </span>
                    <div>
                      <p className="text-[0.65rem] font-bold uppercase tracking-widest text-text-muted">{STAGE_HEADERS[key]}</p>
                      <p className="text-sm font-bold text-text">{s.label}</p>
                    </div>
                  </div>
                  <ArrowRight size={14} className="mt-1 text-text-muted" />
                </div>

                <div className="mt-4">
                  <p className="font-display text-3xl font-extrabold text-text">{s.count.toLocaleString()}</p>
                  <p className="text-xs text-text-muted">{pct}% of base</p>
                </div>

                <div className="mt-2 h-1 overflow-hidden rounded-full bg-surface-soft">
                  <div className={cn("h-full rounded-full transition-all duration-500", STAGE_COLORS[key])} style={{ width: `${Math.min(100, Number(pct))}%` }} />
                </div>

                <p className="mt-3 text-xs leading-relaxed text-text-muted">{STAGE_DESCRIPTIONS[key]}</p>
              </Card>
            </button>
          );
        })}
      </div>
    </>
  );
}

/* ─── Stage member list (drill-down) ─── */

function StageMemberList({ stage, label, onBack }: { stage: number | null; label: string; onBack: () => void }) {
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{ rows: StageMemberRow[]; total: number; page: number; pageSize: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    const result = await adminApi.stageMembers({ stage, q: term, page });
    if (result.ok) {
      setData(result.value);
    } else {
      setError(result.error);
    }
    setLoading(false);
  }, [stage, term, page]);

  useEffect(() => {
    void load();
  }, [load]);

  const key = String(stage);
  const pages = data ? Math.max(1, Math.ceil(data.total / data.pageSize)) : 1;

  return (
    <>
      <div className="flex items-center gap-3">
        <button type="button" onClick={onBack} className={cn(buttonQuiet, "gap-1.5")}>
          <ArrowLeft size={14} /> Back
        </button>
        <div className="flex items-center gap-2">
          <span className={cn("grid h-8 w-8 shrink-0 place-items-center rounded-full text-xs font-extrabold text-white", STAGE_COLORS[key])}>
            {stage === null ? "\u2014" : stage}
          </span>
          <div>
            <h2 className="text-lg font-bold text-text">{stage === null ? "Neutral" : label} · No stage</h2>
            <p className="text-xs text-text-muted">{data ? `${data.total} accounts in this stage` : "Loading…"}</p>
          </div>
        </div>
      </div>

      <Card>
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            setTerm(q.trim());
          }}
        >
          <div className="relative flex-1">
            <Search size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search email, name, id, country"
              className={cn(input, "pl-9")}
            />
          </div>
          <button type="submit" className={button}>Search</button>
        </form>
      </Card>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      {!data && loading ? (
        <Loading label="Loading members…" />
      ) : data && data.rows.length === 0 ? (
        <Empty>No members in this stage.</Empty>
      ) : data ? (
        <Card>
          <TableWrap>
            <thead>
              <tr>
                <Th>Player</Th>
                <Th>Status</Th>
                <Th>KYC</Th>
                <Th>Country</Th>
                <Th className="text-right">Balance</Th>
                <Th className="text-right">Deposits</Th>
                <Th className="text-right">Withdrawals</Th>
                <Th>Joined</Th>
                <Th>Last up</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.rows.map((m) => (
                <tr key={m.id}>
                  <Td>
                    <div className="flex items-center gap-2.5">
                      <span className={cn("grid h-7 w-7 shrink-0 place-items-center rounded-full text-[0.6rem] font-bold text-white", STAGE_COLORS[key])}>
                        {stage === null ? "\u2014" : stage}
                      </span>
                      <div>
                        <p className="font-semibold">{m.username}</p>
                        <p className="text-[0.65rem] text-text-muted">{m.phone}</p>
                        <p className="font-mono text-[0.6rem] text-text-muted">{m.walletId}</p>
                      </div>
                    </div>
                  </Td>
                  <Td>
                    <Badge tone={m.status === "active" ? "warn" : "bad"}>
                      {m.status === "active" ? "UNVERIFIED" : m.status.toUpperCase()}
                    </Badge>
                  </Td>
                  <Td>
                    <span className="text-xs text-text-muted">UNVERIFIED</span>
                  </Td>
                  <Td>
                    <span className="text-xs">{m.country}</span>
                  </Td>
                  <Td className="text-right font-semibold tabular-nums">{formatMoney(m.balance)}</Td>
                  <Td className="text-right tabular-nums">{formatMoney(m.depositsTotal)}</Td>
                  <Td className="text-right tabular-nums">{formatMoney(m.withdrawalsTotal)}</Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{timeAgo(m.createdAt)}</Td>
                  <Td className="whitespace-nowrap text-xs text-text-muted">{m.lastLoginAt ? timeAgo(m.lastLoginAt) : "—"}</Td>
                  <Td>
                    <button
                      type="button"
                      onClick={() => setSelected(m.id)}
                      className="inline-flex items-center gap-1 rounded-lg bg-amber-500 px-3 py-1.5 text-xs font-bold text-black transition-colors hover:bg-amber-400"
                    >
                      Manage <ArrowRight size={12} />
                    </button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </TableWrap>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-xs text-text-muted">
            <span>{data.total} account{data.total === 1 ? "" : "s"} · page {data.page} of {pages}</span>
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
      ) : null}

      {selected ? (
        <ManagePanel id={selected} onClose={() => setSelected(null)} onChanged={() => void load()} />
      ) : null}
    </>
  );
}

/* ─── Manage panel (member detail modal) ─── */

function ManagePanel({ id, onClose, onChanged }: { id: string; onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [data, setData] = useState<MemberDetailResponse | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [tab, setTab] = useState<"Profile" | "Bets" | "Tx" | "Activity">("Profile");
  const [suspendOpen, setSuspendOpen] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [clearHistoryOpen, setClearHistoryOpen] = useState(false);
  const [walletOpen, setWalletOpen] = useState(false);
  const [walletKind, setWalletKind] = useState<"credit" | "debit">("credit");
  const [walletAmount, setWalletAmount] = useState("");
  const [walletReason, setWalletReason] = useState("");
  const [credentialsOpen, setCredentialsOpen] = useState(false);
  const [resetPwOpen, setResetPwOpen] = useState(false);

  const load = useCallback(async () => {
    const result = await adminApi.member(id);
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [id]);

  useEffect(() => {
    void load();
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

  const TABS = ["Profile", "Bets", "Tx", "Activity"] as const;

  return (
    <Modal title={member ? member.username : "Member"} onClose={onClose}>
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!member ? (
        <Loading label="Loading member…" />
      ) : (
        <div className="space-y-5">
          {/* Tabs */}
          <div role="tablist" className="flex gap-1 border-b border-border pb-1">
            {TABS.map((t) => {
              const count = t === "Bets" ? 0 : t === "Tx" ? (data?.requests.length ?? 0) : t === "Activity" ? (data?.audit.length ?? 0) : undefined;
              return (
                <button
                  key={t}
                  role="tab"
                  aria-selected={tab === t}
                  onClick={() => setTab(t)}
                  className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", tab === t ? "border-b-2 border-primary text-secondary" : "text-text-muted hover:text-text")}
                >
                  {t}{count !== undefined ? ` (${count})` : ""}
                </button>
              );
            })}
          </div>

          {tab === "Profile" ? (
            <>
              {/* Lifetime stats */}
              <div className="rounded-xl border border-border bg-surface-soft p-4">
                <h3 className="mb-3 text-sm font-bold text-text">Lifetime stats</h3>
                <div className="grid grid-cols-3 gap-3">
                  <StatCard label="STAKE" value={formatMoney(0)} />
                  <StatCard label="PAYOUTS" value={formatMoney(0)} />
                  <StatCard label="BETS" value="0" />
                  <StatCard label="WON" value="0" />
                  <StatCard label="LOST" value="0" />
                  <StatCard label="DEPOSITS" value={formatMoney(member.depositsTotal)} />
                </div>
              </div>

              {/* Transaction History */}
              <div className="rounded-xl border border-border bg-surface-soft p-4">
                <h3 className="mb-2 text-sm font-bold text-text">Transaction History</h3>
                <p className="text-xs text-text-muted">
                  Permanently deletes this user&apos;s deposit and withdrawal history ({data?.requests.length ?? 0} records) from their wallet view. Balance and verification stage are not affected.
                </p>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => setClearHistoryOpen(true)}
                  className={cn(buttonDanger, "mt-3 py-2")}
                >
                  <Trash2 size={14} /> Delete All Transaction History
                </button>
              </div>

              {/* Account Status */}
              <div className="rounded-xl border border-border bg-surface-soft p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-text">Account Status</h3>
                    <p className="text-xs text-text-muted">STANDARD and PREMIUM levels. Only admins can change this — never auto-assigned.</p>
                  </div>
                  <Badge tone={member.role === "admin" ? "info" : "neutral"}>{member.role === "admin" ? "ADMIN" : "STANDARD"}</Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void patch({ id, canDeposit: true, canWithdraw: true }, "Upgraded to PREMIUM.")}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-yellow-400 px-4 py-2 text-xs font-bold text-black transition-opacity hover:opacity-90"
                  >
                    ★ Upgrade to PREMIUM
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void patch({ id, canDeposit: true, canWithdraw: false }, "Downgraded to STANDARD.")}
                    className={cn(buttonQuiet, "py-2")}
                  >
                    ○ Downgrade to STANDARD
                  </button>
                </div>
              </div>

              {/* Verification stage */}
              <div className="rounded-xl border border-border bg-surface-soft p-4">
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-text">Verification stage</h3>
                    <p className="text-xs text-text-muted">Gates deposit/withdraw popups. Neutral → 0 is automatic; every move after that is manual, one stage at a time.</p>
                  </div>
                  <Badge tone={member.stage === null ? "neutral" : member.stage >= 3 ? "good" : "info"}>
                    {member.stage === null ? "Neutral · No stage" : `Stage ${member.stage}`}
                  </Badge>
                </div>
                <div className="mt-3 flex gap-2">
                  {member.stage === null ? (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void patch({ id, stage: 0 }, "Moved to Stage 0.")}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-400 px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                    >
                      Move to Stage 0
                    </button>
                  ) : (
                    <>
                      {member.stage < 4 ? (
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void patch({ id, stage: member.stage! + 1 }, `Moved to Stage ${member.stage! + 1}.`)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-violet-600 to-cyan-400 px-4 py-2 text-xs font-bold text-white transition-opacity hover:opacity-90"
                        >
                          Move to Stage {member.stage + 1}
                        </button>
                      ) : null}
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => {
                          const prev = member.stage === 0 ? null : member.stage! - 1;
                          void patch({ id, stage: prev }, prev === null ? "Moved to Neutral." : `Moved to Stage ${prev}.`);
                        }}
                        className={cn(buttonQuiet, "py-2")}
                      >
                        ← back
                      </button>
                    </>
                  )}
                </div>
              </div>
            </>
          ) : null}

          {tab === "Tx" ? (
            data && data.requests.length === 0 ? (
              <Empty>No deposits or withdrawals yet.</Empty>
            ) : (
              <ul className="max-h-72 divide-y divide-border/60 overflow-y-auto">
                {data?.requests.map((r) => (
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

          {tab === "Activity" ? (
            data && data.audit.length === 0 ? (
              <Empty>No activity recorded.</Empty>
            ) : (
              <ul className="max-h-72 divide-y divide-border/60 overflow-y-auto">
                {data?.audit.map((a) => (
                  <li key={a.id} className="py-2">
                    <p className="font-mono text-xs font-semibold">{a.action}</p>
                    <p className="text-xs text-text-muted">{a.actorName ?? "System"} · {formatDateTime(a.createdAt)}</p>
                  </li>
                ))}
              </ul>
            )
          ) : null}

          {tab === "Bets" ? <Empty>No bets recorded.</Empty> : null}

          {/* Action buttons */}
          <div className="flex flex-wrap gap-2 border-t border-border pt-4">
            {member.status === "active" ? (
              <button type="button" onClick={() => setSuspendOpen(true)} className={cn(buttonDanger, "py-2")}>
                <Ban size={14} /> Suspend
              </button>
            ) : (
              <button type="button" disabled={busy} onClick={() => void patch({ id, status: "active" }, "Account reactivated.")} className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-500">
                <CheckCircle2 size={14} /> Reactivate
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={() => void patch({ id, canDeposit: true, canWithdraw: true, status: "active" }, "User verified.")}
              className="inline-flex items-center gap-1.5 rounded-lg bg-green-600 px-3 py-2 text-xs font-bold text-white hover:bg-green-500"
            >
              <CheckCircle2 size={14} /> Verify user
            </button>
            <button type="button" onClick={() => { setWalletOpen(true); setWalletAmount(""); setWalletReason(""); }} className={cn(buttonQuiet, "py-2")}>
              <Wallet size={14} /> Adjust wallet
            </button>
            <button type="button" onClick={() => setResetPwOpen(true)} className={cn(buttonQuiet, "py-2")}>
              <KeyRound size={14} /> Reset password
            </button>
            <button type="button" onClick={() => setCredentialsOpen(!credentialsOpen)} className={cn(buttonQuiet, "py-2")}>
              <Shield size={14} /> View credentials
            </button>
            <button
              type="button"
              onClick={() => {
                void navigator.clipboard.writeText(`${window.location.origin}/?loginAs=${member.id}`);
                toast.push("success", "Login-as link copied to clipboard.");
              }}
              className={cn(buttonQuiet, "py-2")}
            >
              <LogIn size={14} /> Login as user
            </button>
            <button type="button" onClick={() => setDeleteOpen(true)} className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-pink-600 to-red-500 px-3 py-2 text-xs font-bold text-white hover:opacity-90">
              <Trash2 size={14} /> Delete account
            </button>
          </div>

          {/* View credentials panel */}
          {credentialsOpen ? (
            <div className="rounded-xl border border-border bg-surface-soft p-4">
              <h3 className="mb-3 text-sm font-bold text-text">Member Credentials</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between"><span className="text-text-muted">Email</span><span className="font-mono">{member.email}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Username</span><span className="font-mono">{member.username}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Phone</span><span className="font-mono">{member.phone || "—"}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Wallet ID</span><span className="font-mono">{member.walletId}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Member ID</span><span className="font-mono text-[0.65rem]">{member.id}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Role</span><span>{member.role}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Status</span><Badge tone={member.status === "active" ? "good" : "bad"}>{member.status}</Badge></div>
                <div className="flex justify-between"><span className="text-text-muted">Can Deposit</span><span>{member.canDeposit ? "Yes" : "No"}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Can Withdraw</span><span>{member.canWithdraw ? "Yes" : "No"}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Stage</span><span>{member.stage ?? "Neutral"}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Balance</span><span className="font-semibold">{formatMoney(member.balance)}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Joined</span><span>{formatDateTime(member.createdAt)}</span></div>
                <div className="flex justify-between"><span className="text-text-muted">Last Login</span><span>{member.lastLoginAt ? formatDateTime(member.lastLoginAt) : "Never"}</span></div>
              </div>
            </div>
          ) : null}

          {/* Wallet adjustment form */}
          {walletOpen ? (
            <div className="rounded-xl border border-border bg-surface-soft p-4">
              <h3 className="mb-3 text-sm font-bold text-text">Adjust Wallet</h3>
              <div className="space-y-3">
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setWalletKind("credit")}
                    className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", walletKind === "credit" ? "bg-green-600 text-white" : "bg-surface text-text-muted")}
                  >
                    Credit
                  </button>
                  <button
                    type="button"
                    onClick={() => setWalletKind("debit")}
                    className={cn("rounded-lg px-3 py-1.5 text-xs font-bold", walletKind === "debit" ? "bg-red-600 text-white" : "bg-surface text-text-muted")}
                  >
                    Debit
                  </button>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="Amount in GH₵"
                  value={walletAmount}
                  onChange={(e) => setWalletAmount(e.target.value)}
                  className={cn(input)}
                />
                <input
                  placeholder="Reason (at least 3 characters)"
                  value={walletReason}
                  onChange={(e) => setWalletReason(e.target.value)}
                  className={cn(input)}
                />
                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={busy || !walletAmount || !walletReason.trim()}
                    onClick={async () => {
                      const amount = Number(walletAmount);
                      if (!amount || amount <= 0) { toast.push("error", "Enter a valid amount."); return; }
                      if (walletReason.trim().length < 3) { toast.push("error", "Reason must be at least 3 characters."); return; }
                      setBusy(true);
                      const result = await adminApi.adjustWallet({
                        memberId: id,
                        kind: walletKind,
                        amount,
                        reason: walletReason.trim(),
                        key: `adj-${id}-${Date.now()}`,
                      });
                      setBusy(false);
                      if (!result.ok) { toast.push("error", result.error); return; }
                      toast.push("success", `Wallet ${walletKind}ed GH₵ ${amount.toFixed(2)}.`);
                      setWalletOpen(false);
                      await load();
                      onChanged();
                    }}
                    className={cn(button, "py-2")}
                  >
                    {busy ? "Processing…" : `${walletKind === "credit" ? "Credit" : "Debit"} Wallet`}
                  </button>
                  <button type="button" onClick={() => setWalletOpen(false)} className={cn(buttonQuiet, "py-2")}>Cancel</button>
                </div>
              </div>
            </div>
          ) : null}

          {/* Confirm dialogs */}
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

          <Confirm
            open={deleteOpen}
            danger
            title={`Delete ${member.username}?`}
            body="This will permanently remove the account and all associated data. This action cannot be undone."
            confirmLabel="Delete account"
            busy={busy}
            onCancel={() => setDeleteOpen(false)}
            onConfirm={async () => {
              setBusy(true);
              const result = await adminApi.deleteMember(id);
              setBusy(false);
              if (!result.ok) { toast.push("error", result.error); setDeleteOpen(false); return; }
              toast.push("success", "Account deleted.");
              setDeleteOpen(false);
              onChanged();
              onClose();
            }}
          />

          <Confirm
            open={clearHistoryOpen}
            danger
            title="Delete all transaction history?"
            body={`This will permanently delete ${data?.requests.length ?? 0} deposit and withdrawal records. The member's balance and stage are not affected.`}
            confirmLabel="Delete history"
            busy={busy}
            onCancel={() => setClearHistoryOpen(false)}
            onConfirm={async () => {
              setBusy(true);
              const result = await adminApi.clearMemberHistory(id);
              setBusy(false);
              if (!result.ok) { toast.push("error", result.error); setClearHistoryOpen(false); return; }
              toast.push("success", `Deleted ${result.value.deleted} records.`);
              setClearHistoryOpen(false);
              await load();
            }}
          />

          <Confirm
            open={resetPwOpen}
            danger
            title={`Reset password for ${member.username}?`}
            body="The member will be forced to change their password on next login."
            confirmLabel="Reset password"
            busy={busy}
            onCancel={() => setResetPwOpen(false)}
            onConfirm={async () => {
              await patch({ id, mustChangePassword: true }, "Password reset flag set. Member must change password on next login.");
              setResetPwOpen(false);
            }}
          />
        </div>
      )}
    </Modal>
  );
}

/* ─── Helpers ─── */

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-background p-3">
      <p className="text-[0.6rem] font-bold uppercase tracking-wide text-text-muted">{label}</p>
      <p className="font-display text-lg font-extrabold text-text">{value}</p>
    </div>
  );
}

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  return `${days}d ago`;
}
