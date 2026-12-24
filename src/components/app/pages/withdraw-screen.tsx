"use client";
import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, CheckCircle2, Lock, Phone, ShieldAlert, Wallet } from "lucide-react";
import { btnGhost, btnHighlight, Eyebrow, Field, FormMessage, HeroCard, inputClass, Panel, withIcon } from "@/components/app/ui";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatMoney } from "@/lib/wallet/format";
import type { WalletRequest } from "@/lib/wallet/types";
import { parseCedis } from "@/lib/wallet/validate";
import { STAGE_LABELS, STAGE_MIN_WITHDRAW, WITHDRAW_DEPOSIT_RATIO, type Stage } from "@/lib/wallet/stages";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

export function WithdrawScreen() {
  const { member, refresh } = useUser();
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState(NETWORKS[0]);
  const [phone, setPhone] = useState(member.phone);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<WalletRequest | null>(null);

  const stage = member.stage as Stage | null;
  const stageNum = stage ?? -1;

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pesewas = parseCedis(amount);
    if (!pesewas) {
      setError("Enter an amount in cedis, like 150 or 150.50.");
      return;
    }
    setPending(true);
    const result = await api.submitWithdrawal({ amount: pesewas, phone, network, pin });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(result.value);
    setAmount("");
    setPin("");
    await refresh();
  }

  if (done) {
    return (
      <>
        <HeroCard eyebrow="Withdraw workspace" title="Request received.">
          The amount is held while an administrator reviews it. If it is rejected, it returns to your wallet.
        </HeroCard>
        <Panel>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={24} aria-hidden="true" />
            <div>
              <p className="font-bold text-text">Withdrawal of {formatMoney(done.amount)} requested</p>
              <p className="mt-1 text-sm text-text-muted">
                Reference <span className="font-mono font-semibold text-text">{done.ref}</span>. Payout to {done.phone}. Status: pending.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/activity" className={btnHighlight}>
              View activity
            </Link>
            <button type="button" onClick={() => setDone(null)} className={btnGhost}>
              Make another request
            </button>
          </div>
        </Panel>
      </>
    );
  }

  // Stage gate: stages null, 0, 1 cannot withdraw
  if (stageNum < 2) {
    return (
      <>
        <HeroCard eyebrow="Withdraw workspace" title="Withdrawals are not available yet.">
          Your account needs a qualifying deposit verified by an administrator before you can request a withdrawal.
        </HeroCard>
        <Panel>
          <div className="flex items-start gap-3">
            <ShieldAlert className="mt-0.5 shrink-0 text-amber-500" size={24} aria-hidden="true" />
            <div>
              <p className="font-bold text-text">Deposit requirement</p>
              <p className="mt-2 text-sm text-text-muted">
                Make a deposit of at least GH₵ 10.00 and wait for it to be verified. Once your account is promoted
                by an administrator, you will be able to request withdrawals.
              </p>
              {stage !== null ? (
                <p className="mt-2 text-xs font-semibold text-text-muted">
                  Your account stage: {STAGE_LABELS[stage] ?? `Stage ${stage}`}
                </p>
              ) : null}
            </div>
          </div>
          <Link href="/user/deposit" className={cn(btnHighlight, "mt-5")}>
            Go to deposit
          </Link>
        </Panel>
      </>
    );
  }

  // Blocked gate (stages 2+, not stage 3 which shows after form)
  if (member.blocked && stage !== 3) {
    return (
      <>
        <HeroCard eyebrow="Withdraw workspace" title="Withdrawals are blocked.">
          Your account is currently blocked from making withdrawal requests.
        </HeroCard>
        <Panel>
          <div className="flex items-start gap-3">
            <AlertTriangle className="mt-0.5 shrink-0 text-red-500" size={24} aria-hidden="true" />
            <div>
              <p className="font-bold text-text">Account blocked</p>
              <p className="mt-2 text-sm text-text-muted">
                Make a deposit and contact support to have your account reviewed and unblocked.
              </p>
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/deposit" className={btnHighlight}>
              Go to deposit
            </Link>
            <Link href="/user/support" className={btnGhost}>
              Contact support
            </Link>
          </div>
        </Panel>
      </>
    );
  }

  const stageMin = stage !== null ? (STAGE_MIN_WITHDRAW[stage] ?? 0) : 0;

  return (
    <>
      <HeroCard eyebrow="Withdraw workspace" title="Request a withdrawal.">
        Ask to withdraw from your available balance. An administrator reviews every request.
      </HeroCard>

      <Panel>
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-border bg-background p-4">
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-text-muted">Available balance</p>
            <p className="mt-1 font-display text-2xl font-extrabold text-text">{formatMoney(member.balance)}</p>
          </div>
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-secondary">
            <Wallet size={20} aria-hidden="true" />
          </span>
        </div>
        {member.promoBalance > 0 ? (
          <p className="mt-2 rounded-xl border border-border bg-background px-4 py-2 text-xs text-text-muted">
            You also have <span className="font-semibold text-text">{formatMoney(member.promoBalance)}</span> promo
            credit. It is held separately and cannot be withdrawn.
          </p>
        ) : null}

        {/* Stage and deposit info */}
        <div className="mt-3 space-y-1 rounded-xl border border-border bg-background px-4 py-3 text-xs text-text-muted">
          {stage !== null ? (
            <p>Account stage: <span className="font-semibold text-text">{STAGE_LABELS[stage] ?? `Stage ${stage}`}</span></p>
          ) : null}
          <p>Total approved deposits: <span className="font-semibold text-text">{formatMoney(member.totalDeposited)}</span></p>
          {stageMin > 0 ? (
            <p>Minimum withdrawal at this stage: <span className="font-semibold text-text">{formatMoney(stageMin)}</span></p>
          ) : null}
          <p>Deposit requirement: <span className="font-semibold text-text">{(WITHDRAW_DEPOSIT_RATIO * 100).toFixed(0)}%</span> of the amount you withdraw must be covered by approved deposits</p>
        </div>

        {/* Stage 3 blocked warning */}
        {member.blocked && stage === 3 ? (
          <div className="mt-3 flex items-start gap-3 rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3">
            <AlertTriangle className="mt-0.5 shrink-0 text-amber-500" size={18} aria-hidden="true" />
            <div className="text-sm text-text-muted">
              <p className="font-semibold text-text">Stage 3 — account locked</p>
              <p className="mt-1">
                Your deposit ratio must be met first. If the ratio passes, your account still needs to be unblocked by an administrator.
                Contact support after making a qualifying deposit.
              </p>
            </div>
          </div>
        ) : null}

        <Eyebrow className="mt-6">New request</Eyebrow>
        <form onSubmit={onSubmit} noValidate className="mt-4 space-y-5">
          <Field label="Amount (GH₵)" htmlFor="amount" hint={member.balance === 0 ? "Your balance is GH₵ 0.00, so there is nothing to withdraw yet." : undefined}>
            <div className="flex gap-2">
              <input id="amount" inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="0.00" className={inputClass} />
              <button
                type="button"
                onClick={() => setAmount((member.balance / 100).toFixed(2))}
                disabled={member.balance === 0}
                className="shrink-0 rounded-xl border border-border px-4 text-sm font-bold text-secondary transition hover:border-primary/50 disabled:opacity-50"
              >
                Use all
              </button>
            </div>
          </Field>

          <Field label="Payout network" htmlFor="network">
            <select id="network" value={network} onChange={(e) => setNetwork(e.target.value)} className={inputClass}>
              {NETWORKS.map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </Field>

          <Field label="Payout phone number" icon={Phone} htmlFor="phone">
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(inputClass, withIcon)} />
          </Field>

          <Field label="4-digit secret code" icon={Lock} htmlFor="pin">
            <input
              id="pin"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              maxLength={4}
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="••••"
              className={cn(inputClass, withIcon, "tracking-[0.5em]")}
            />
          </Field>

          {error ? <FormMessage tone="error">{error}</FormMessage> : null}

          <button type="submit" disabled={pending} className={btnHighlight}>
            {pending ? "Submitting…" : "Request withdrawal"}
          </button>
        </form>
      </Panel>
    </>
  );
}
