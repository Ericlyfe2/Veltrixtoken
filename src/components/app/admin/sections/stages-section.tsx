"use client";
import { useCallback, useEffect, useState } from "react";
import { ArrowRight, Download, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { adminApi } from "@/lib/admin/api";
import { Card, ErrorBox, Loading, PageHeader, button, buttonQuiet } from "../kit";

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
  null: 'Default for every new signup. Any withdrawal attempt shows the "Deposit requirement" popup (needs GHS 1,000 deposited). Auto-promotes to Stage 0 the moment a single approved deposit hits GHS 1,000.',
  "0": 'Automatic — reached via a qualifying approved deposit while Neutral. Still gated behind the "Deposit requirement" popup (GHS 1,000). Min withdrawal GHS 550.',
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

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {stages.map((s) => {
          const key = String(s.stage);
          const pct = base ? ((s.count / base) * 100).toFixed(0) : "0";
          return (
            <Card key={key} className={cn("relative overflow-hidden border", BORDER_COLORS[key])}>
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
          );
        })}
      </div>

      {/* Flow bar */}
      <Card className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-1.5">
          {stages.map((s, i) => {
            const key = String(s.stage);
            const widthPct = base ? Math.max(2, (s.count / base) * 100) : 2;
            return (
              <div key={key} className="flex items-center gap-1.5">
                {i > 0 ? <span className="text-text-muted" /> : null}
                <div className={cn("h-2 rounded-full", STAGE_COLORS[key])} style={{ width: `${widthPct * 3}px`, minWidth: "8px" }} title={`${STAGE_HEADERS[key]}: ${s.count}`} />
              </div>
            );
          })}
          <div className="ml-2 flex items-center gap-1.5">
            {stages.map((s, i) => {
              const key = String(s.stage);
              return (
                <div key={key} className="flex items-center gap-1">
                  <span className={cn("inline-block h-2 w-2 rounded-full", STAGE_COLORS[key])} />
                </div>
              );
            })}
          </div>
        </div>
        <p className="text-xs font-semibold text-text-muted">{flow}</p>
      </Card>
    </>
  );
}
