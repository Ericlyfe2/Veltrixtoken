"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  BadgeDollarSign,
  CheckCircle2,
  Clock,
  Gift,
  HandCoins,
  LifeBuoy,
  UserCheck,
  UserX,
  Users,
  Wallet,
  XCircle,
} from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AdminStats } from "@/lib/admin/types";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import type { Section } from "../admin-shell";
import { Bars, Card, CountUp, Donut, Empty, ErrorBox, Item, Label, Loading, Meters, Segmented, Stagger, Stat, TrendChart, button, buttonQuiet, input } from "../kit";

type Range = "1" | "7" | "30" | "90" | "year" | "custom";

const RANGES: { value: Range; label: string }[] = [
  { value: "1", label: "Today" },
  { value: "7", label: "7 days" },
  { value: "30", label: "30 days" },
  { value: "90", label: "90 days" },
  { value: "year", label: "This year" },
  { value: "custom", label: "Custom" },
];

const today = () => new Date().toISOString().slice(0, 10);

export function OverviewSection({ onOpen }: { onOpen: (section: Section, id?: string) => void }) {
  const [range, setRange] = useState<Range>("30");
  const [custom, setCustom] = useState(() => ({ from: `${today().slice(0, 8)}01`, to: today() }));
  const [applied, setApplied] = useState(custom);
  const [data, setData] = useState<AdminStats | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.stats(
      range === "custom" ? applied : range === "year" ? { from: `${today().slice(0, 4)}-01-01`, to: today() } : Number(range),
    );
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, [range, applied]);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  // Keep the numbers fresh while the page is open.
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.visibilityState === "visible") void load();
    }, 45_000);
    return () => clearInterval(timer);
  }, [load]);

  if (!data) return error ? <ErrorBox message={error} onRetry={() => void load()} /> : <Loading label="Reading the platform numbers…" />;

  const { members, deposits, withdrawals, tickets, promotion } = data;
  const points = (key: "members" | "deposits" | "withdrawals" | "bonus" | "transactions") => data.series.map((s) => ({ day: s.day, value: s[key] }));
  const waiting = deposits.pending + withdrawals.pending;
  const donut = (g: AdminStats["deposits"]) => [
    { name: "Approved", value: g.approved, color: "#10b981" },
    { name: "Pending", value: g.pending, color: "#f59e0b" },
    { name: "Rejected", value: g.rejected, color: "#ef4444" },
  ];

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* hero */}
      <motion.section
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
        className="vt-hero relative overflow-hidden rounded-3xl p-5 text-white shadow-[0_24px_50px_-24px_rgba(181,18,27,0.8)] sm:p-7"
      >
        <div aria-hidden="true" className="pointer-events-none absolute -right-16 -top-24 h-64 w-64">
          <span className="vt-orbit inset-0" />
          <span className="vt-orbit inset-8" style={{ animationDuration: "18s", animationDirection: "reverse" }} />
          <span className="vt-orbit inset-16" style={{ animationDuration: "11s" }} />
        </div>
        <div className="relative">
          <h1 className="text-xs font-bold uppercase tracking-[0.22em] text-white/75">Platform overview</h1>
          <p className="mt-3 break-words font-display text-3xl font-extrabold tabular-nums sm:text-5xl">
            <CountUp value={formatMoney(data.balances)} />
          </p>
          <p className="mt-1 text-sm text-white/80">held in {members.total} member wallet{members.total === 1 ? "" : "s"} right now</p>
          <div className="mt-5 flex flex-wrap gap-2">
            {[
              { label: `${deposits.pending} deposit${deposits.pending === 1 ? "" : "s"} waiting`, to: "deposits" as const },
              { label: `${withdrawals.pending} withdrawal${withdrawals.pending === 1 ? "" : "s"} waiting`, to: "withdrawals" as const },
              { label: `${tickets.open} open ticket${tickets.open === 1 ? "" : "s"}`, to: "support" as const },
            ].map((chip, i) => (
              <motion.button
                key={chip.to}
                type="button"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.25 + i * 0.09 }}
                whileHover={{ y: -2 }}
                whileTap={{ scale: 0.95 }}
                onClick={() => onOpen(chip.to)}
                className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/15 px-3.5 py-2 text-xs font-bold backdrop-blur hover:bg-white/25"
              >
                {chip.label} <ArrowRight size={13} aria-hidden="true" />
              </motion.button>
            ))}
          </div>
          {waiting === 0 ? <p className="mt-3 text-xs text-white/70">No money requests are waiting for a decision.</p> : null}
        </div>
      </motion.section>

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}

      <Stagger className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
        <Item><Stat icon={Users} label="Registered members" value={String(members.total)} hint={`${members.newToday} new today`} onClick={() => onOpen("members")} /></Item>
        <Item><Stat icon={UserCheck} label="Active members" value={String(members.active)} tone="good" onClick={() => onOpen("members")} /></Item>
        <Item><Stat icon={UserX} label="Suspended members" value={String(members.suspended)} tone={members.suspended ? "bad" : undefined} onClick={() => onOpen("members")} /></Item>
        <Item><Stat icon={Wallet} label="Total wallet balances" value={formatMoney(data.balances)} hint="Owed to members" onClick={() => onOpen("wallet")} /></Item>
        <Item><Stat icon={BadgeDollarSign} label="Total deposits" value={String(deposits.pending + deposits.approved + deposits.rejected)} hint={`${formatMoney(deposits.amount)} approved`} onClick={() => onOpen("deposits")} /></Item>
        <Item><Stat icon={Clock} label="Pending deposits" value={String(deposits.pending)} tone={deposits.pending ? "warn" : undefined} onClick={() => onOpen("deposits")} /></Item>
        <Item><Stat icon={CheckCircle2} label="Approved deposits" value={String(deposits.approved)} tone="good" onClick={() => onOpen("deposits")} /></Item>
        <Item><Stat icon={XCircle} label="Rejected deposits" value={String(deposits.rejected)} onClick={() => onOpen("deposits")} /></Item>
        <Item><Stat icon={HandCoins} label="Withdrawal requests" value={String(withdrawals.pending + withdrawals.approved + withdrawals.rejected)} hint={`${formatMoney(withdrawals.amount)} approved`} onClick={() => onOpen("withdrawals")} /></Item>
        <Item><Stat icon={Clock} label="Pending withdrawals" value={String(withdrawals.pending)} tone={withdrawals.pending ? "warn" : undefined} onClick={() => onOpen("withdrawals")} /></Item>
        <Item><Stat icon={CheckCircle2} label="Approved withdrawals" value={String(withdrawals.approved)} tone="good" onClick={() => onOpen("withdrawals")} /></Item>
        <Item><Stat icon={XCircle} label="Rejected withdrawals" value={String(withdrawals.rejected)} onClick={() => onOpen("withdrawals")} /></Item>
        <Item><Stat icon={LifeBuoy} label="Support tickets" value={String(tickets.total)} onClick={() => onOpen("support")} /></Item>
        <Item><Stat icon={LifeBuoy} label="Open tickets" value={String(tickets.open)} tone={tickets.open ? "warn" : undefined} onClick={() => onOpen("support")} /></Item>
        <Item><Stat icon={Gift} label="Bonus credited" value={formatMoney(promotion.bonusPaid)} onClick={() => onOpen("promotion")} /></Item>
        <Item><Stat icon={Gift} label="Bonus pending" value={formatMoney(promotion.bonusPending)} tone={promotion.bonusPending ? "warn" : undefined} onClick={() => onOpen("promotion")} /></Item>
      </Stagger>

      <div className="flex flex-wrap items-end justify-between gap-3 pt-1">
        <h2 className="font-display text-lg font-extrabold text-text">Trends</h2>
        <Segmented label="Date range" options={RANGES} value={range} onChange={setRange} />
      </div>
      {range === "custom" ? (
        <form
          className="flex flex-wrap items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setApplied(custom);
          }}
        >
          <div className="min-w-36 flex-1 sm:flex-none">
            <Label htmlFor="ov-from">From</Label>
            <input id="ov-from" type="date" max={custom.to} value={custom.from} onChange={(e) => setCustom({ ...custom, from: e.target.value })} className={input} />
          </div>
          <div className="min-w-36 flex-1 sm:flex-none">
            <Label htmlFor="ov-to">To</Label>
            <input id="ov-to" type="date" min={custom.from} value={custom.to} onChange={(e) => setCustom({ ...custom, to: e.target.value })} className={input} />
          </div>
          <button type="submit" className={button}>Apply</button>
        </form>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card title="Deposits over time" subtitle="Approved money paid in">
          <TrendChart key={`d-${data.from}`} data={points("deposits")} format={formatMoney} label="Approved deposits over time" />
        </Card>
        <Card title="Withdrawals over time" subtitle="Approved money paid out">
          <TrendChart key={`w-${data.from}`} data={points("withdrawals")} format={formatMoney} label="Approved withdrawals over time" />
        </Card>
        <Card title="Member registration" subtitle="New accounts per day">
          <Bars key={`m-${data.from}`} data={points("members")} label="New members per day" />
        </Card>
        <Card title="Daily transaction activity" subtitle="Requests and manual adjustments per day">
          <Bars key={`t-${data.from}`} data={points("transactions")} label="Transactions per day" />
        </Card>
        <Card title="Promotional bonus activity" subtitle="Bonus on approved deposits, by day submitted">
          <TrendChart key={`b-${data.from}`} data={points("bonus")} format={formatMoney} label="Promotional bonus over time" />
        </Card>
        <Card title="Wallet balance distribution" subtitle="Members by balance in GH₵, now">
          <Meters rows={data.distribution} />
        </Card>
        <Card title="Deposit decisions" subtitle="All time">
          <Donut parts={donut(deposits)} label="Deposit decisions" />
        </Card>
        <Card title="Withdrawal decisions" subtitle="All time">
          <Donut parts={donut(withdrawals)} label="Withdrawal decisions" />
        </Card>
      </div>

      <h2 className="pt-1 font-display text-lg font-extrabold text-text">Recent activity</h2>
      <div className="grid gap-4 lg:grid-cols-2 2xl:grid-cols-3">
        <Recent
          title="Latest registrations"
          empty="No members yet."
          rows={data.recent.members.map((m) => ({ id: m.id, title: m.username, sub: `${m.phone} · ${formatDateTime(m.createdAt)}`, open: () => onOpen("members", m.id) }))}
        />
        <Recent
          title="Deposit requests"
          empty="No deposits yet."
          rows={data.recent.requests.filter((r) => r.type === "deposit").map((r) => ({ id: r.id, title: `${formatMoney(r.amount)} · ${r.username}`, sub: `${r.status} · ${formatDateTime(r.createdAt)}`, open: () => onOpen("deposits") }))}
        />
        <Recent
          title="Withdrawal requests"
          empty="No withdrawals yet."
          rows={data.recent.requests.filter((r) => r.type === "withdrawal").map((r) => ({ id: r.id, title: `${formatMoney(r.amount)} · ${r.username}`, sub: `${r.status} · ${formatDateTime(r.createdAt)}`, open: () => onOpen("withdrawals") }))}
        />
        <Recent
          title="Wallet adjustments"
          empty="No manual adjustment yet."
          rows={data.recent.adjustments.map((a) => ({ id: a.id, title: `${a.kind === "credit" ? "+" : "−"}${formatMoney(a.amount)} · ${a.username}`, sub: `${a.ref} · ${formatDateTime(a.createdAt)}`, open: () => onOpen("members", a.memberId) }))}
        />
        <Recent
          title="Support tickets"
          empty="No tickets yet."
          rows={data.recent.tickets.map((t) => ({ id: t.id, title: t.subject, sub: `${t.username} · ${t.status.replace(/_/g, " ")}`, open: () => onOpen("support") }))}
        />
        <Recent
          title="Administrator actions"
          empty="Nothing recorded yet."
          rows={data.recent.actions.map((a) => ({ id: a.id, title: a.action.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase()), sub: `${a.actorName} · ${formatDateTime(a.createdAt)}`, open: () => onOpen("audit") }))}
        />
      </div>

      <button type="button" onClick={() => onOpen("reports")} className={buttonQuiet}>
        Open reports <ArrowRight size={14} aria-hidden="true" />
      </button>
    </div>
  );
}

function Recent({ title, empty, rows }: { title: string; empty: string; rows: { id: string; title: string; sub: string; open: () => void }[] }) {
  return (
    <Card title={title}>
      {rows.length === 0 ? (
        <Empty>{empty}</Empty>
      ) : (
        <ul className="divide-y divide-border/60">
          {rows.slice(0, 5).map((r) => (
            <li key={r.id}>
              <button type="button" onClick={r.open} className="group flex w-full items-center justify-between gap-3 py-2.5 text-left">
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold text-text">{r.title}</span>
                  <span className="block truncate text-xs text-text-muted">{r.sub}</span>
                </span>
                <ArrowRight size={14} aria-hidden="true" className="shrink-0 text-primary transition-transform group-hover:translate-x-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
