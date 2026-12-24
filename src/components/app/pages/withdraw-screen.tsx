"use client";
import Link from "next/link";
import { useState } from "react";
import { CheckCircle2, Lock, Phone, Wallet, X } from "lucide-react";
import { btnGhost, btnHighlight, Eyebrow, Field, FormMessage, HeroCard, inputClass, Panel, withIcon } from "@/components/app/ui";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatMoney } from "@/lib/wallet/format";
import type { WalletRequest } from "@/lib/wallet/types";
import { parseCedis } from "@/lib/wallet/validate";

const NETWORKS = ["MTN Mobile Money", "Telecel Cash", "AirtelTigo Money"];

const DEPOSIT_REQUIRED = 60_000; // GH₵ 600 in pesewas

export function WithdrawScreen() {
  const { member, refresh } = useUser();
  const [amount, setAmount] = useState("");
  const [network, setNetwork] = useState(NETWORKS[0]);
  const [phone, setPhone] = useState(member.phone);
  const [pin, setPin] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<WalletRequest | null>(null);
  const [showVerify, setShowVerify] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const pesewas = parseCedis(amount);
    if (!pesewas) {
      setError("Enter an amount in cedis, like 150 or 150.50.");
      return;
    }

    // Show deposit verification popup instead of submitting
    setShowVerify(true);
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

          <button type="submit" disabled={pending} className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 px-5 py-3.5 text-base font-bold text-white shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-60">
            {pending ? "Submitting…" : "Request withdrawal"}
          </button>
        </form>
      </Panel>

      {/* Deposit verification popup */}
      {showVerify ? (
        <div className="fixed inset-0 z-50 flex items-end justify-center p-4 sm:items-center" onClick={() => setShowVerify(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <div className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowVerify(false)}
              className="absolute right-4 top-4 grid h-8 w-8 place-items-center rounded-full bg-gray-100 text-gray-500 transition hover:bg-gray-200"
              aria-label="Close"
            >
              <X size={18} />
            </button>

            {/* Wallet icon with MTN badge */}
            <div className="flex justify-center">
              <div className="relative">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-100 to-amber-200">
                  <Wallet size={32} className="text-amber-700" />
                </div>
                <div className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-blue-500 ring-2 ring-white">
                  <span className="text-[0.5rem] font-extrabold text-white">MTN</span>
                </div>
                <div className="absolute -bottom-1 -left-1 flex h-6 w-6 items-center justify-center rounded-full bg-green-500 ring-2 ring-white">
                  <svg viewBox="0 0 12 12" fill="none" className="h-3 w-3 text-white"><path d="M6 2v8M2 6h8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" /></svg>
                </div>
              </div>
            </div>

            <p className="mt-5 text-center text-base leading-relaxed text-gray-800">
              To access your withdrawal complete a deposit of{" "}
              <span className="font-bold text-blue-600">GHS {(DEPOSIT_REQUIRED / 100).toLocaleString()}</span>{" "}
              to finish your token verification process.
            </p>

            <p className="mt-3 text-center text-sm leading-relaxed text-gray-500">
              Once your deposit has been successfully confirmed, you will be able to withdraw your funds directly from your token account.
            </p>

            <Link
              href="/user/deposit"
              className="mt-5 flex w-full items-center justify-center rounded-xl bg-blue-600 px-5 py-3.5 text-base font-bold text-white shadow-lg transition hover:bg-blue-700"
            >
              Continue to Verification
            </Link>
          </div>
        </div>
      ) : null}
    </>
  );
}
