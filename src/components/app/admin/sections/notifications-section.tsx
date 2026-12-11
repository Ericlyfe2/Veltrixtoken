"use client";
import { useCallback, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BadgeDollarSign, Bell, CheckCheck, HandCoins, LifeBuoy, UserPlus, Wallet } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { AdminNotification } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { cn } from "@/lib/utils";
import { Empty, ErrorBox, Item, Loading, PageHeader, Segmented, Stagger, buttonQuiet, useToast } from "../kit";

const ICONS: Record<string, typeof Bell> = {
  new_member: UserPlus,
  new_deposit: BadgeDollarSign,
  new_withdrawal: HandCoins,
  new_ticket: LifeBuoy,
  wallet_adjustment: Wallet,
};

export function NotificationsSection({ onOpen, onChanged }: { onOpen: (n: AdminNotification) => void; onChanged: () => Promise<void> }) {
  const toast = useToast();
  const [rows, setRows] = useState<AdminNotification[] | null>(null);
  const [unread, setUnread] = useState(0);
  const [view, setView] = useState<"all" | "unread">("all");
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.notifications();
    if (result.ok) {
      setRows(result.value.rows);
      setUnread(result.value.unread);
    } else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function mark(id?: string) {
    const result = await adminApi.markRead(id);
    if (!result.ok) return toast.push("error", result.error);
    await Promise.all([load(), onChanged()]);
  }

  const shown = rows?.filter((n) => view === "all" || !n.readAt) ?? [];

  return (
    <div className="space-y-4">
      <PageHeader
        title="Notifications"
        description={`${unread} unread. The newest 60 are listed.`}
        actions={
          <button type="button" disabled={unread === 0} onClick={() => void mark()} className={buttonQuiet}>
            <CheckCheck size={14} aria-hidden="true" /> Mark all read
          </button>
        }
      />
      <Segmented label="Show" options={[{ value: "all", label: "All" }, { value: "unread", label: "Unread" }]} value={view} onChange={setView} />
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!rows ? (
        <Loading label="Loading notifications…" />
      ) : shown.length === 0 ? (
        <Empty>{view === "unread" ? "You are all caught up." : "No notifications yet."}</Empty>
      ) : (
        <Stagger key={view} className="space-y-2">
          {shown.map((n) => {
            const Icon = ICONS[n.kind] ?? Bell;
            return (
              <Item key={n.id}>
                <motion.div whileHover={{ x: 4 }} className={cn("vt-card flex items-start gap-3 rounded-2xl border border-border bg-surface p-3.5", !n.readAt && "border-primary/40")}>
                  <span aria-hidden="true" className={cn("grid h-10 w-10 shrink-0 place-items-center rounded-xl", n.readAt ? "bg-surface-soft text-text-muted" : "bg-primary text-white")}>
                    <Icon size={17} />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-bold text-text">{n.title}</p>
                    <p className="break-words text-xs text-text-muted">{n.body}</p>
                    <p className="mt-1 text-[0.65rem] text-text-muted">{formatDateTime(n.createdAt)}</p>
                    {!n.readAt ? (
                      <button type="button" onClick={() => void mark(n.id)} className="mt-1 text-xs font-semibold text-text-muted underline hover:text-text">
                        Mark as read
                      </button>
                    ) : null}
                  </div>
                  <button type="button" onClick={() => onOpen(n)} aria-label={`Open: ${n.title}`} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border text-primary">
                    <ArrowRight size={15} aria-hidden="true" />
                  </button>
                </motion.div>
              </Item>
            );
          })}
        </Stagger>
      )}
    </div>
  );
}
