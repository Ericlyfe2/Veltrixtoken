import { ArrowDownToLine, ArrowUpFromLine } from "lucide-react";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import type { WalletRequest } from "@/lib/wallet/types";
import { IconBadge, StatusBadge } from "./ui";

export function RequestRow({ request }: { request: WalletRequest }) {
  const deposit = request.type === "deposit";
  return (
    <li className="rounded-2xl border border-border bg-background p-4">
      <div className="flex items-start gap-3">
        <IconBadge icon={deposit ? ArrowDownToLine : ArrowUpFromLine} tone={deposit ? "green" : "primary"} />
        <div className="min-w-0 flex-1">
          <div className="flex items-start justify-between gap-3">
            <div>
              <p className="font-bold text-text">{deposit ? "Deposit" : "Withdrawal"}</p>
              <p className="mt-0.5 break-all font-mono text-xs text-text-muted">{request.ref}</p>
            </div>
            <StatusBadge status={request.status} />
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-2">
            <p className="font-display text-xl font-extrabold text-text">{formatMoney(request.amount)}</p>
            <p className="text-xs text-text-muted">{formatDateTime(request.createdAt)}</p>
          </div>
          {deposit && request.status === "pending" ? (
            <p className="mt-2 text-xs text-text-muted">
              Waiting for administrator verification. Expected: {formatMoney(request.amount)} to your withdrawable
              balance
              {request.promoCredit > 0
                ? ` and ${formatMoney(request.promoCredit)} promo credit (not withdrawable).`
                : "."}
            </p>
          ) : null}
          {deposit && request.status === "approved" ? (
            <p className="mt-2 text-xs font-semibold text-emerald-500">
              {formatMoney(request.amount)} added to your withdrawable balance
              {request.promoCredit > 0
                ? ` and ${formatMoney(request.promoCredit)} added to promo credit (not withdrawable).`
                : "."}
            </p>
          ) : null}
          {!deposit && request.status === "pending" ? <p className="mt-2 text-xs text-text-muted">Amount is held until the request is decided. Payout to {request.phone}.</p> : null}
          {!deposit && request.status === "rejected" ? <p className="mt-2 text-xs font-semibold text-text-muted">The held amount was returned to your wallet.</p> : null}
          {request.note ? <p className="mt-2 rounded-lg bg-surface-soft px-3 py-2 text-xs text-text-muted">Note from administrator: {request.note}</p> : null}
        </div>
      </div>
    </li>
  );
}
