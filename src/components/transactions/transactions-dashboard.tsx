"use client";

import { useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { transactions, type TxCategory, type TxRow } from "./transaction-data";

type Filter = "all" | TxCategory;
const filters: { id: Filter; label: (count: number) => string }[] = [
  { id: "all", label: (c) => `All Transactions (${c})` },
  { id: "deposits", label: () => "Deposits" },
  { id: "withdrawals", label: () => "Withdrawals" },
  { id: "swaps", label: () => "Swaps" },
  { id: "momo", label: () => "Mobile Money" },
  { id: "staking", label: () => "Staking Rewards" },
];
const dateRanges = ["Last 30 Days", "Last 7 Days", "All Time", "This Quarter"];

function statusClass(status: TxRow["status"]) {
  if (status === "pending") return "bg-secondary-fixed/50 text-secondary";
  if (status === "verified") return "bg-surface-container text-on-surface";
  return "bg-surface-container-high text-on-surface";
}
function dotClass(status: TxRow["status"]) {
  if (status === "pending") return "bg-secondary animate-pulse";
  if (status === "verified") return "bg-secondary-container";
  return "bg-primary";
}

export function TransactionsDashboard() {
  const [filter, setFilter] = useState<Filter>("all");
  const [search, setSearch] = useState("");
  const [dateRangeIdx, setDateRangeIdx] = useState(0);
  const [selectedId, setSelectedId] = useState(transactions[0].id);
  const [toast, setToast] = useState("");
  const [page, setPage] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ recipient: "", amount: "", asset: "USDC" });
  const [formMsg, setFormMsg] = useState<{ type: "error" | "ok"; text: string } | null>(null);

  const filtered = useMemo(() => {
    const q = search.toLowerCase().trim();
    return transactions.filter((t) => {
      const byFilter = filter === "all" || t.categories.includes(filter);
      if (!byFilter) return false;
      if (!q) return true;
      const hay = [t.type, t.typeDetail, t.hash, t.hashShort, t.assetLabel, t.assetSymbol, t.amount, t.amountUnit, t.statusLabel, t.timestampLabel, t.inspector.recipient, t.inspector.type, t.inspector.proof].join(" ").toLowerCase();
      return hay.includes(q);
    });
  }, [filter, search]);

  const pageSize = 7;
  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pageRows = filtered.slice((safePage - 1) * pageSize, safePage * pageSize);
  const selected = filtered.find((t) => t.id === selectedId) ?? filtered[0] ?? transactions[0];

  function showToast(text: string) {
    setToast(text);
    window.setTimeout(() => setToast(""), 2200);
  }
  async function copy(text: string) {
    try { await navigator.clipboard.writeText(text); } catch {}
    showToast(`Copied to clipboard: ${text.slice(0, 18)}...`);
  }
  function exportCsv() {
    const header = ["Type","Hash","Asset","Amount","Status","Timestamp","Recipient"];
    const rows = filtered.map((t) => [t.type,t.hash,t.assetSymbol,t.amount+" "+t.amountUnit,t.statusLabel,t.timestampLabel,t.inspector.recipient]);
    const csv = [header, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g,'""')}"`).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = "veltrixtoken-transactions-demo.csv"; a.click();
    URL.revokeObjectURL(url);
    showToast("Demo CSV export generated locally.");
  }
  function submitSettlement(e: React.FormEvent) {
    e.preventDefault();
    const amount = Number(form.amount);
    if (!form.recipient.trim() || form.recipient.trim().length < 6) return setFormMsg({ type: "error", text: "Enter a valid recipient address or destination." });
    if (!Number.isFinite(amount) || amount <= 0) return setFormMsg({ type: "error", text: "Enter an amount greater than 0." });
    setFormMsg({ type: "ok", text: "Settlement request queued for demo review. No real funds were moved." });
    window.setTimeout(() => { setModalOpen(false); setFormMsg(null); setForm({ recipient: "", amount: "", asset: "USDC" }); }, 1200);
  }

  return (
    <div className="w-full bg-background text-on-surface">
      <div className="max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-10 py-6 lg:py-8 flex flex-col gap-6">
        <div className="w-full bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 md:p-6 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-4 relative overflow-hidden border border-outline-variant/20 dark:border-[#2D333F]">
          <div className="absolute -right-16 -top-16 w-52 h-52 bg-primary/5 rounded-full pointer-events-none blur-2xl" />
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-lg bg-surface-container dark:bg-[#1F232B] flex items-center justify-center text-primary dark:text-[#ff5c47] shrink-0 shadow-sm"><span className="material-symbols-outlined text-[24px]">history_edu</span></div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="w-2 h-2 rounded-full bg-secondary-container animate-pulse" />
                <span className="font-mono text-[10px] text-primary dark:text-[#ff5c47] uppercase font-bold tracking-wider">Verified Ledger Stream</span>
                <span className="font-mono text-[10px] text-on-surface-variant dark:text-[#94A3B8]">? Demo snapshot</span>
              </div>
              <h1 className="font-display text-2xl md:text-3xl font-bold tracking-tight">Transaction History &amp; Settlement Requests</h1>
            </div>
          </div>
          <div className="flex items-center gap-2 w-full md:w-auto">
            <button onClick={exportCsv} className="flex-1 md:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded bg-surface-container dark:bg-[#1F232B] hover:bg-surface-container-high dark:hover:bg-[#262B35] font-mono text-[11px] font-semibold transition-all active:scale-95 border border-transparent dark:border-[#2D333F]" type="button"><span className="material-symbols-outlined text-[18px]">download</span><span>Export CSV</span></button>
            <button onClick={() => setModalOpen(true)} className="action-btn-crimson flex-1 md:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-primary-container text-on-primary hover:bg-primary font-mono text-[11px] font-semibold transition-all shadow-[0_4px_16px_rgba(181,18,27,0.25)] active:scale-95" type="button"><span className="material-symbols-outlined text-[18px]">send_money</span><span>New Settlement</span></button>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F]"><div className="flex items-center justify-between mb-2"><span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant dark:text-[#94A3B8] font-semibold">Total Net Inflow</span><span className="material-symbols-outlined text-primary text-[20px]">south_west</span></div><div className="font-display text-3xl font-bold tracking-tight">$120,400.00</div><div className="mt-2 flex items-center justify-between font-mono text-[11px]"><span className="text-on-surface dark:text-[#F8FAFC] font-medium">+18.4% vs last cycle</span><span className="text-primary dark:text-[#ff5c47] font-semibold">48 Inbounds</span></div><div className="w-full bg-surface-container dark:bg-[#121418] h-1 rounded-full mt-3 overflow-hidden"><div className="bg-primary-container h-full w-[76%] rounded-full" /></div></div>
          <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F]"><div className="flex items-center justify-between mb-2"><span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant dark:text-[#94A3B8] font-semibold">Total Net Outflow</span><span className="material-symbols-outlined text-secondary text-[20px]">north_east</span></div><div className="font-display text-3xl font-bold tracking-tight text-secondary">$35,480.12</div><div className="mt-2 flex items-center justify-between font-mono text-[11px] text-on-surface-variant dark:text-[#94A3B8]"><span>Automated &amp; Manual</span><span className="text-secondary font-semibold">14 Batches</span></div><div className="w-full bg-surface-container dark:bg-[#121418] h-1 rounded-full mt-3 overflow-hidden"><div className="bg-secondary-container h-full w-[32%] rounded-full" /></div></div>
          <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F]"><div className="flex items-center justify-between mb-2"><span className="font-mono text-[10px] uppercase tracking-wider text-on-surface-variant dark:text-[#94A3B8] font-semibold">Pending Multi-Sig Audits</span><span className="w-2.5 h-2.5 rounded-full bg-secondary-container animate-ping" /></div><div className="font-display text-3xl font-bold tracking-tight text-primary dark:text-[#ff5c47]">02 <span className="text-lg text-on-surface-variant dark:text-[#94A3B8] font-normal">reqs</span></div><div className="mt-2 flex items-center justify-between font-mono text-[11px]"><span className="text-secondary font-medium">Awaiting Quorum (2/3)</span><span className="font-semibold">~$14,200</span></div><div className="w-full bg-surface-container dark:bg-[#121418] h-1 rounded-full mt-3 overflow-hidden"><div className="bg-primary h-full w-[66%] rounded-full" /></div></div>
          <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F] relative flex flex-col justify-between overflow-hidden"><div className="flex items-center justify-between"><div className="flex items-center gap-2"><span className="w-2 h-2 rounded-full bg-secondary-container" /><span className="font-mono text-[10px] text-on-surface-variant dark:text-[#94A3B8] uppercase font-bold tracking-wider">Mobile Settlement</span></div><span className="material-symbols-outlined text-secondary-container text-[18px]">verified</span></div><div className="my-2"><span className="font-mono text-[10px] text-on-surface-variant dark:text-[#94A3B8]">024*****06 withdrew</span><div className="font-display text-2xl font-bold tracking-tight">GH? 2,500.00</div></div><div className="flex items-center justify-between pt-1"><span className="font-mono text-[10px] text-secondary font-semibold">MOMO EXPRESS PAY</span><span className="px-2 py-0.5 rounded bg-surface-container dark:bg-[#1F232B] font-mono text-[10px]">Instant Cleared</span></div></div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-8 flex flex-col gap-4">
            <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F] flex flex-col gap-3">
              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
                <div className="flex-1 relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-on-surface-variant dark:text-[#94A3B8] text-[20px] pointer-events-none">search</span>
                  <input value={search} onChange={(e) => { setSearch(e.target.value); setPage(1); }} className="w-full bg-surface-container-low dark:bg-[#121418] pl-10 pr-10 py-2.5 rounded text-sm focus:bg-surface-container-lowest dark:focus:bg-[#181B20] focus:outline-none focus:ring-1 focus:ring-primary dark:focus:ring-[#ff5c47] border border-transparent dark:border-[#2D333F]" placeholder="Search by TxHash, wallet address (0x...), or recipient phone..." type="text" aria-label="Search transactions" />
                  {search && <button onClick={() => { setSearch(""); setPage(1); }} className="absolute right-3 text-on-surface-variant hover:text-on-surface" aria-label="Clear search"><span className="material-symbols-outlined text-[16px]">close</span></button>}
                </div>
                <button onClick={() => setDateRangeIdx((i) => (i + 1) % dateRanges.length)} className="flex items-center gap-2 px-3 py-2.5 rounded bg-surface-container dark:bg-[#1F232B] hover:bg-surface-container-high dark:hover:bg-[#262B35] font-mono text-[11px] border border-transparent dark:border-[#2D333F]" type="button">
                  <span className="material-symbols-outlined text-[18px]">calendar_today</span><span>{dateRanges[dateRangeIdx]}</span><span className="material-symbols-outlined text-[16px]">expand_more</span>
                </button>
              </div>
              <div className="flex items-center gap-2 overflow-x-auto pb-1">
                {filters.map((f) => (
                  <button key={f.id} onClick={() => { setFilter(f.id); setPage(1); }} className={cn("px-3 py-1.5 rounded-full font-mono text-[10px] font-semibold transition-all whitespace-nowrap", filter === f.id ? "bg-primary-container text-on-primary shadow-sm" : "bg-surface-container dark:bg-[#1F232B] text-on-surface dark:text-[#F8FAFC] hover:bg-surface-container-high dark:hover:bg-[#262B35] border border-transparent dark:border-[#2D333F]")} type="button">
                    {f.label(transactions.length)}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl shadow-sm overflow-hidden border border-outline-variant/20 dark:border-[#2D333F]">
              <div className="overflow-x-auto w-full">
                <table className="w-full text-left text-sm">
                  <thead className="bg-surface-container-low dark:bg-[#121418] text-on-surface-variant dark:text-[#94A3B8] font-mono text-[10px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 font-semibold">Type</th><th className="py-3.5 px-4 font-semibold">Reference / Hash</th><th className="py-3.5 px-4 font-semibold">Asset</th><th className="py-3.5 px-4 font-semibold text-right">Amount</th><th className="py-3.5 px-4 font-semibold text-center">Status</th><th className="py-3.5 px-4 font-semibold">Timestamp</th><th className="py-3.5 px-4 font-semibold text-center">Inspector</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-surface-container-high/40 dark:divide-[#2D333F]/60">
                    {pageRows.map((tx) => (
                      <tr key={tx.id} onClick={() => setSelectedId(tx.id)} className={cn("hover:bg-surface-container-low/70 dark:hover:bg-[#1F232B]/70 transition-colors cursor-pointer", selected?.id === tx.id && "bg-surface-container-high/60 dark:bg-[#1F232B]")}>
                        <td className="py-4 px-4">
                          <div className="flex items-center gap-3">
                            <div className={cn("w-8 h-8 rounded-lg bg-surface-container dark:bg-[#262B35] flex items-center justify-center shrink-0 shadow-sm", tx.typeIconTone === "secondary" ? "text-secondary" : tx.typeIconTone === "accent" ? "text-primary-container dark:text-[#ff5c47]" : "text-primary dark:text-[#ff5c47]")}><span className="material-symbols-outlined text-[18px]">{tx.typeIcon}</span></div>
                            <div className="flex flex-col"><span className="font-semibold">{tx.type}</span><span className="font-mono text-[10px] text-on-surface-variant dark:text-[#94A3B8]">{tx.typeDetail}</span></div>
                          </div>
                        </td>
                        <td className="py-4 px-4 font-mono text-xs">
                          <div className="flex items-center gap-1.5"><span className="hover:text-primary dark:hover:text-[#ff5c47]">{tx.hashShort}</span><button onClick={(e) => { e.stopPropagation(); copy(tx.hash); }} className="text-on-surface-variant hover:text-primary dark:hover:text-[#ff5c47]" title="Copy Hash" aria-label="Copy hash"><span className="material-symbols-outlined text-[14px]">content_copy</span></button></div>
                        </td>
                        <td className="py-4 px-4"><div className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-surface-container dark:bg-[#262B35] font-mono text-[10px]"><span className={cn("font-bold", tx.assetTone === "secondary" ? "text-secondary" : tx.assetTone === "primary" ? "text-primary dark:text-[#ff5c47]" : "text-on-surface dark:text-[#F8FAFC]")}>{tx.assetSymbol}</span> {tx.assetLabel}</div></td>
                        <td className={cn("py-4 px-4 text-right font-mono font-bold", tx.amountDirection === "out" ? "text-secondary" : tx.amountDirection === "in" ? "text-primary dark:text-[#ff5c47]" : "text-on-surface dark:text-[#F8FAFC]")}>{tx.amount} <span className="text-[10px] text-on-surface-variant dark:text-[#94A3B8] font-normal">{tx.amountUnit}</span></td>
                        <td className="py-4 px-4 text-center"><span className={cn("inline-flex items-center gap-1 px-2.5 py-1 rounded-full font-mono text-[10px] font-semibold", statusClass(tx.status))}><span className={cn("w-1.5 h-1.5 rounded-full", dotClass(tx.status))} />{tx.statusLabel}</span></td>
                        <td className="py-4 px-4 text-on-surface-variant dark:text-[#94A3B8] font-mono text-[11px]">{tx.timestampLabel}</td>
                        <td className="py-4 px-4 text-center"><button onClick={(e) => { e.stopPropagation(); setSelectedId(tx.id); }} className="p-1.5 rounded bg-surface-container dark:bg-[#262B35] hover:bg-primary-container hover:text-on-primary transition-colors" aria-label="Inspect transaction"><span className="material-symbols-outlined text-[18px]">receipt_long</span></button></td>
                      </tr>
                    ))}
                    {pageRows.length === 0 && <tr><td colSpan={7} className="py-10 px-4 text-center text-on-surface-variant dark:text-[#94A3B8]">No transactions match the current filter.</td></tr>}
                  </tbody>
                </table>
              </div>
              <div className="p-3 bg-surface-container-lowest dark:bg-[#181B20] flex flex-col sm:flex-row items-center justify-between gap-3 font-mono text-[11px] text-on-surface-variant dark:text-[#94A3B8] border-t border-outline-variant/20 dark:border-[#2D333F]">
                <div>Showing <span className="font-bold text-on-surface dark:text-[#F8FAFC]">{filtered.length === 0 ? 0 : (safePage - 1) * pageSize + 1} - {Math.min(safePage * pageSize, filtered.length)}</span> of {filtered.length} filtered records</div>
                <div className="flex items-center gap-1">
                  <button onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={safePage === 1} className="px-2.5 py-1.5 rounded bg-surface-container dark:bg-[#1F232B] disabled:opacity-40" aria-label="Previous page"><span className="material-symbols-outlined text-[16px]">chevron_left</span></button>
                  {Array.from({ length: totalPages }, (_, i) => i + 1).slice(0, 5).map((n) => <button key={n} onClick={() => setPage(n)} className={cn("px-3 py-1 rounded", n === safePage ? "bg-primary-container text-on-primary font-bold" : "hover:bg-surface-container dark:hover:bg-[#1F232B]")}>{n}</button>)}
                  <button onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={safePage === totalPages} className="px-2.5 py-1.5 rounded bg-surface-container dark:bg-[#1F232B] disabled:opacity-40" aria-label="Next page"><span className="material-symbols-outlined text-[16px]">chevron_right</span></button>
                </div>
              </div>
            </div>

            <div className="bg-surface-container dark:bg-[#181B20] rounded-xl p-4 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 border border-outline-variant/20 dark:border-[#2D333F]">
              <div className="flex items-center gap-3"><span className="material-symbols-outlined text-primary dark:text-[#ff5c47] text-[28px]">shield</span><div><h4 className="font-display font-semibold">Zero-Knowledge Ledger Proof Active</h4><p className="text-sm text-on-surface-variant dark:text-[#94A3B8]">All outbounds and Mobile Money settlements are cryptographically attested in this demo view.</p></div></div>
              <button onClick={() => showToast("Demo: connect a proof explorer to verify Merkle roots.")} className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-surface-container-lowest dark:bg-[#121418] hover:text-primary dark:hover:text-[#ff5c47] font-mono text-[11px] font-semibold transition-colors border border-transparent dark:border-[#2D333F]" type="button"><span>Verify Merkle Tree</span><span className="material-symbols-outlined text-[16px]">open_in_new</span></button>
            </div>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-4 lg:sticky lg:top-24">
            <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-5 shadow-sm border border-outline-variant/20 dark:border-[#2D333F] flex flex-col gap-4" id="inspector-card">
              <div className="flex items-center justify-between pb-1"><div className="flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full bg-secondary-container" /><span className="font-mono text-[10px] uppercase font-bold tracking-wider">Audit Receipt</span></div><span className={cn("px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold", selected?.inspector.status.includes("Pending") ? "bg-secondary-fixed/60 text-secondary" : "bg-surface-container dark:bg-[#262B35] text-on-surface dark:text-[#F8FAFC]")}>{selected?.inspector.status}</span></div>
              <div className="bg-surface-container-low dark:bg-[#121418] rounded-lg p-4 flex flex-col gap-1 relative overflow-hidden border border-transparent dark:border-[#2D333F]">
                <div className="absolute right-2 -bottom-4 text-surface-container-highest/40 dark:text-white/5 select-none pointer-events-none"><span className="material-symbols-outlined text-[80px]">receipt</span></div>
                <span className="font-mono text-[10px] text-on-surface-variant dark:text-[#94A3B8] uppercase font-medium">Settlement Amount</span>
                <div className={cn("font-display text-2xl font-bold tracking-tight", selected?.amountDirection === "out" ? "text-secondary" : "text-on-surface dark:text-[#F8FAFC]")}>{selected?.inspector.amount}</div>
                <div className="flex items-center gap-2 mt-1 font-mono text-[10px]"><span className="font-semibold">{selected?.inspector.type}</span><span className="text-on-surface-variant dark:text-[#94A3B8]">?</span><span className="text-primary dark:text-[#ff5c47] font-semibold">{selected?.inspector.asset}</span></div>
              </div>
              <div className="flex flex-col gap-2 font-mono text-[11px]">
                <div className="flex items-center justify-between py-1.5 gap-2"><span className="text-on-surface-variant dark:text-[#94A3B8]">Tx Reference:</span><div className="flex items-center gap-1.5 font-medium"><span>{selected?.hashShort}</span><button onClick={() => copy(selected.hash)} className="text-primary dark:text-[#ff5c47] hover:text-secondary" aria-label="Copy reference"><span className="material-symbols-outlined text-[14px]">content_copy</span></button></div></div>
                <div className="flex items-center justify-between py-1.5 gap-2"><span className="text-on-surface-variant dark:text-[#94A3B8]">Destination / Recipient:</span><span className="font-semibold text-right">{selected?.inspector.recipient}</span></div>
                <div className="flex items-center justify-between py-1.5 gap-2"><span className="text-on-surface-variant dark:text-[#94A3B8]">Network Execution Fee:</span><span className="font-medium">{selected?.inspector.fee}</span></div>
                <div className="flex items-center justify-between py-1.5 gap-2"><span className="text-on-surface-variant dark:text-[#94A3B8]">Block Timestamp:</span><span className="font-medium text-right">{selected?.inspector.time}</span></div>
                <div className="flex flex-col gap-1 py-1.5"><span className="text-on-surface-variant dark:text-[#94A3B8]">Cryptographic Proof:</span><div className="p-2.5 rounded bg-surface-container dark:bg-[#121418] text-[11px] leading-tight text-on-surface-variant dark:text-[#94A3B8] break-all select-all border border-transparent dark:border-[#2D333F]">{selected?.inspector.proof}</div></div>
              </div>
              <div className="pt-1 flex flex-col gap-2">
                <button onClick={() => showToast("Demo: connect a block explorer to view this hash.")} className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-primary-container text-on-primary hover:bg-primary font-mono text-[11px] font-semibold transition-all shadow-[0_4px_16px_rgba(181,18,27,0.25)] active:scale-[0.98]" type="button"><span>View On Explorer</span><span className="material-symbols-outlined text-[16px]">open_in_new</span></button>
                <button onClick={() => showToast("Demo: connect a receipt/PDF service for proof downloads.")} className="w-full flex items-center justify-center gap-2 py-2.5 px-4 rounded bg-surface-container dark:bg-[#1F232B] hover:bg-surface-container-high dark:hover:bg-[#262B35] font-mono text-[11px] transition-colors active:scale-[0.98] border border-transparent dark:border-[#2D333F]" type="button"><span className="material-symbols-outlined text-[16px]">print</span><span>Download PDF Proof</span></button>
              </div>
              <div className="flex items-center justify-center gap-2 pt-1 text-on-surface-variant dark:text-[#94A3B8] font-mono text-[10px]"><span className="material-symbols-outlined text-[14px] text-primary dark:text-[#ff5c47]">verified_user</span><span>Cryptographically sealed by Veltrix Node</span></div>
            </div>

            <div className="bg-surface-container-lowest dark:bg-[#181B20] rounded-xl p-4 shadow-sm border border-outline-variant/20 dark:border-[#2D333F] flex flex-col gap-3">
              <div className="flex items-center justify-between"><h5 className="font-display font-bold">Settlement Gateways</h5><span className="px-2 py-0.5 rounded bg-surface-container dark:bg-[#262B35] text-primary dark:text-[#ff5c47] font-mono text-[10px] font-semibold">Real-Time</span></div>
              <p className="text-sm text-on-surface-variant dark:text-[#94A3B8]">Instant off-ramp routes supported directly from sovereign wallet balance:</p>
              <div className="grid grid-cols-2 gap-2 pt-1 font-mono text-[10px]">
                <div className="p-2.5 rounded bg-surface-container dark:bg-[#121418] flex items-center gap-2 border border-transparent dark:border-[#2D333F]"><span className="material-symbols-outlined text-secondary text-[18px]">phone_android</span><div><div className="font-bold text-on-surface dark:text-[#F8FAFC]">MTN MoMo</div><div className="text-on-surface-variant dark:text-[#94A3B8]">Instant (demo)</div></div></div>
                <div className="p-2.5 rounded bg-surface-container dark:bg-[#121418] flex items-center gap-2 border border-transparent dark:border-[#2D333F]"><span className="material-symbols-outlined text-primary dark:text-[#ff5c47] text-[18px]">account_balance</span><div><div className="font-bold text-on-surface dark:text-[#F8FAFC]">SEPA Instant</div><div className="text-on-surface-variant dark:text-[#94A3B8]">&lt; 3 mins (demo)</div></div></div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className={cn("fixed bottom-6 right-6 z-50 transition-all duration-300 pointer-events-none flex items-center gap-2 px-4 py-2.5 rounded bg-on-background dark:bg-[#F8FAFC] text-inverse-on-surface dark:text-[#0D0F12] font-mono text-[11px] shadow-xl", toast ? "translate-y-0 opacity-100" : "translate-y-20 opacity-0")} aria-live="polite">
        <span className="material-symbols-outlined text-secondary-container text-[18px]">check_circle</span><span>{toast}</span>
      </div>

      <div className={cn("fixed inset-0 z-50 flex items-center justify-center bg-black/60 dark:bg-black/75 backdrop-blur-sm transition-all duration-300 px-4", modalOpen ? "opacity-100" : "opacity-0 pointer-events-none")} role="dialog" aria-modal="true" aria-label="New settlement" onClick={(e) => { if (e.target === e.currentTarget) { setModalOpen(false); setFormMsg(null); } }}>
        <div className={cn("w-full max-w-lg bg-surface-container-lowest dark:bg-[#181B20] rounded-xl shadow-2xl p-6 border border-outline-variant/30 dark:border-[#2D333F] transition-all duration-300", modalOpen ? "scale-100" : "scale-95")}>
          <div className="flex items-center justify-between pb-3 mb-4 border-b border-surface-container dark:border-[#2D333F]"><div className="flex items-center gap-2"><span className="material-symbols-outlined text-primary dark:text-[#ff5c47] text-[24px]">send_money</span><h3 className="font-display text-lg font-bold">New Settlement (Demo)</h3></div><button onClick={() => { setModalOpen(false); setFormMsg(null); }} className="w-8 h-8 rounded-full bg-surface-container dark:bg-[#1F232B] flex items-center justify-center text-on-surface-variant dark:text-[#94A3B8]" aria-label="Close"><span className="material-symbols-outlined text-[18px]">close</span></button></div>
          <form className="flex flex-col gap-4" onSubmit={submitSettlement}>
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[10px] uppercase font-semibold text-on-surface-variant dark:text-[#94A3B8]">Asset</span><select value={form.asset} onChange={(e) => setForm({ ...form, asset: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-surface-container dark:bg-[#121418] border border-transparent dark:border-[#2D333F] text-sm"><option>USDC</option><option>USDT</option><option>ETH</option><option>BTC</option><option>VTX</option><option>GHS MoMo</option></select></label>
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[10px] uppercase font-semibold text-on-surface-variant dark:text-[#94A3B8]">Recipient / Route</span><input value={form.recipient} onChange={(e) => setForm({ ...form, recipient: e.target.value })} className="w-full px-3 py-2.5 rounded-lg bg-surface-container dark:bg-[#121418] border border-transparent dark:border-[#2D333F] text-sm" placeholder="0x... or MoMo/SEPA route" /></label>
            <label className="flex flex-col gap-1.5"><span className="font-mono text-[10px] uppercase font-semibold text-on-surface-variant dark:text-[#94A3B8]">Amount</span><input value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} type="number" min="0" step="any" className="w-full px-3 py-2.5 rounded-lg bg-surface-container dark:bg-[#121418] border border-transparent dark:border-[#2D333F] text-sm font-bold" /></label>
            {formMsg && <p className={cn("text-sm", formMsg.type === "error" ? "text-red-500" : "text-primary dark:text-[#ff5c47]")}>{formMsg.text}</p>}
            <div className="flex items-center gap-3 pt-1"><button type="button" onClick={() => { setModalOpen(false); setFormMsg(null); }} className="flex-1 py-3 rounded-lg bg-surface-container dark:bg-[#1F232B] font-semibold border border-transparent dark:border-[#2D333F]">Cancel</button><button type="submit" className="action-btn-crimson flex-1 py-3 rounded-lg bg-primary-container text-on-primary font-bold hover:bg-primary transition-all shadow-md">Queue Settlement</button></div>
            <p className="text-[11px] text-on-surface-variant dark:text-[#94A3B8]">Demo only: validates input and simulates a request. No real blockchain or payment transfer occurs.</p>
          </form>
        </div>
      </div>
    </div>
  );
}
