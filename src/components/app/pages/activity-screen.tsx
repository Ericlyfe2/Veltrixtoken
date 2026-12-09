"use client";
import { useState } from "react";
import { HeroCard, Panel } from "@/components/app/ui";
import { RequestRow } from "@/components/app/request-row";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { memberRequests } from "@/lib/wallet/store";

type TypeFilter = "all" | "deposit" | "withdrawal";
type StatusFilter = "all" | "pending" | "approved" | "rejected";

const types: { value: TypeFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "deposit", label: "Deposits" },
  { value: "withdrawal", label: "Withdrawals" },
];
const statuses: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "Any status" },
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
];

function Chips<T extends string>({ label, options, value, onChange }: { label: string; options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex flex-wrap gap-2">
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={cn(
            "rounded-full border px-4 py-2 text-sm font-semibold transition",
            value === o.value ? "border-primary bg-primary/20 text-text" : "border-border bg-background text-text-muted hover:text-text",
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function ActivityScreen() {
  const { db, member } = useUser();
  const [type, setType] = useState<TypeFilter>("all");
  const [status, setStatus] = useState<StatusFilter>("all");
  const all = memberRequests(db, member.id);
  const shown = all.filter((r) => (type === "all" || r.type === type) && (status === "all" || r.status === status));

  return (
    <>
      <HeroCard eyebrow="Activity" title="Every request, in one list.">
        Deposits and withdrawals with their status, date and reference.
      </HeroCard>
      <Panel className="space-y-4">
        <Chips label="Filter by type" options={types} value={type} onChange={setType} />
        <Chips label="Filter by status" options={statuses} value={status} onChange={setStatus} />
      </Panel>
      <Panel>
        <p aria-live="polite" className="mb-4 text-sm text-text-muted">
          {shown.length} {shown.length === 1 ? "request" : "requests"}
        </p>
        {shown.length === 0 ? (
          <p className="text-sm text-text-muted">{all.length === 0 ? "You have no requests yet. Make a deposit to get started." : "Nothing matches these filters."}</p>
        ) : (
          <ul className="space-y-3">
            {shown.map((r) => (
              <RequestRow key={r.id} request={r} />
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
