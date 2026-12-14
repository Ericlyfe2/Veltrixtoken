"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Check, Copy, LifeBuoy, ShieldCheck, User, Wallet } from "lucide-react";
import { Eyebrow, HeroCard, IconBadge, Panel } from "@/components/app/ui";
import { RequestRow } from "@/components/app/request-row";
import { useUser } from "@/components/app/user-shell";
import { formatMoney } from "@/lib/wallet/format";

export function HomeScreen() {
  const { data, member } = useUser();
  const [copied, setCopied] = useState(false);
  const requests = data.requests;
  const pending = requests.filter((r) => r.status === "pending").length;

  async function copyId() {
    try {
      await navigator.clipboard.writeText(member.walletId);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard blocked: the ID is still visible to copy by hand */
    }
  }

  const actions = [
    { href: "/user/deposit", label: "Deposit", icon: ArrowDownToLine },
    { href: "/user/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
    { href: "/user/support", label: "Support", icon: LifeBuoy },
  ];

  return (
    <>
      <HeroCard eyebrow="Member overview" title={<span className="break-words">Good to see you, {member.username}.</span>}>
        Your balance, requests and latest account activity are organized below.
      </HeroCard>

      <div className="grid gap-4 sm:grid-cols-2">
        <Panel>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-text-muted">Available balance</p>
            <IconBadge icon={Wallet} />
          </div>
          <p className="mt-5 font-display text-3xl font-extrabold text-text">{formatMoney(member.balance)}</p>
          <p className="mt-1 text-xs text-text-muted">Current wallet balance</p>
          <p className="mt-3 rounded-lg bg-surface-soft px-3 py-2 text-xs text-text-muted">
            Promo credit: <span className="font-semibold text-text">{formatMoney(member.promoBalance)}</span> · tracked
            separately, not withdrawable.
          </p>
        </Panel>

        <Panel>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-text-muted">Wallet identity</p>
            <IconBadge icon={ShieldCheck} tone="neutral" />
          </div>
          <p className="mt-5 font-display text-2xl font-extrabold tracking-tight text-text">{member.walletId}</p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <p className="text-xs text-text-muted">Your unique Veltrixtoken wallet</p>
            <button type="button" onClick={copyId} className="inline-flex items-center gap-1.5 rounded-lg border border-border px-2.5 py-1.5 text-xs font-semibold text-text-muted transition hover:border-primary/40 hover:text-primary">
              {copied ? <Check size={14} aria-hidden="true" /> : <Copy size={14} aria-hidden="true" />}
              {copied ? "Copied" : "Copy"}
            </button>
          </div>
        </Panel>

        <Panel>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-text-muted">Recent activity</p>
            <IconBadge icon={ArrowLeftRight} tone="green" />
          </div>
          <p className="mt-5 font-display text-3xl font-extrabold text-text">{requests.length}</p>
          <p className="mt-1 text-xs text-text-muted">{pending ? `${pending} waiting for a decision` : "Total requests so far"}</p>
        </Panel>

        <Panel>
          <div className="flex items-start justify-between gap-3">
            <p className="text-sm font-semibold text-text-muted">Account</p>
            <IconBadge icon={User} tone="neutral" />
          </div>
          <p className="mt-5 font-display text-2xl font-extrabold text-text">Active account</p>
          <p className="mt-1 text-xs text-text-muted">{member.phone}</p>
        </Panel>
      </div>

      <Panel>
        <Eyebrow>Quick actions</Eyebrow>
        <h2 className="mt-3 font-display text-2xl font-extrabold text-text">What would you like to do?</h2>
        <p className="mt-1 text-sm text-text-muted">Choose an action to continue in your wallet.</p>
        <div className="mt-5 grid grid-cols-3 gap-3">
          {actions.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} className="flex flex-col items-center gap-2 rounded-2xl border border-border bg-background px-2 py-4 text-sm font-semibold text-text transition hover:border-primary/50 hover:bg-primary/10">
              <Icon size={22} className="text-secondary" aria-hidden="true" />
              {label}
            </Link>
          ))}
        </div>
      </Panel>

      <Panel>
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-xl font-extrabold text-text">Latest requests</h2>
          <Link href="/user/activity" className="text-sm font-bold text-secondary hover:underline">
            See all
          </Link>
        </div>
        {requests.length === 0 ? (
          <p className="mt-4 text-sm text-text-muted">No requests yet. Your deposits and withdrawals will appear here.</p>
        ) : (
          <ul className="mt-4 space-y-3">
            {requests.slice(0, 3).map((r) => (
              <RequestRow key={r.id} request={r} />
            ))}
          </ul>
        )}
      </Panel>
    </>
  );
}
