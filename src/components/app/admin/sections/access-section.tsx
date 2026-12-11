"use client";
import { useCallback, useEffect, useState } from "react";
import { KeyRound, ShieldAlert, ShieldCheck } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { SecurityOverview } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { Badge, Card, Empty, ErrorBox, Item, Loading, PageHeader, Stagger, Stat, button } from "../kit";

const ATTEMPTS: Record<string, string> = {
  "admin-login-fail": "Wrong administrator sign-ins",
  "admin-password-fail": "Failed password changes",
  pin: "Wrong member secret codes",
  deposit: "Deposits counted by the hourly limit",
};

const RULES = [
  "Every /api/admin route checks the signed-in account on the server. A member gets 404.",
  "Five wrong passwords lock that phone number for 15 minutes.",
  "A write sent from another website is refused.",
  "The setup password must be replaced before anything else can be used.",
  "Passwords are checked and stored by Neon Auth. Secret codes are hashed.",
  "The wallet ledger and this activity log refuse edits and deletes in the database.",
];

export function AccessSection({ onChangePassword }: { onChangePassword: () => void }) {
  const [data, setData] = useState<SecurityOverview | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.security();
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  const failed = data?.attempts.find((a) => a.kind === "admin-login-fail")?.count ?? 0;

  return (
    <div className="space-y-4">
      <PageHeader
        title="Security and access"
        description="Who can open this console, and what has been refused."
        actions={
          <button type="button" onClick={onChangePassword} className={button}>
            <KeyRound size={14} aria-hidden="true" /> Change password
          </button>
        }
      />
      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!data ? (
        <Loading label="Loading security details…" />
      ) : (
        <>
          <Stagger className="grid grid-cols-2 gap-3">
            <Item><Stat icon={ShieldCheck} label="Administrators" value={String(data.admins.length)} /></Item>
            <Item><Stat icon={ShieldAlert} label="Wrong sign-ins (24h)" value={String(failed)} tone={failed ? "warn" : "good"} /></Item>
          </Stagger>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card title="Administrator accounts" subtitle="Added only by the bootstrap script on the server.">
              <ul className="divide-y divide-border/60">
                {data.admins.map((a) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                    <div>
                      <p className="text-sm font-semibold text-text">{a.username} {a.you ? <Badge tone="info">you</Badge> : null}</p>
                      <p className="text-xs text-text-muted">{a.phone} · {a.lastLoginAt ? `last sign-in ${formatDateTime(a.lastLoginAt)}` : "never signed in here"}</p>
                    </div>
                    {a.mustChangePassword ? <Badge tone="warn">setup password</Badge> : <Badge tone="good">password set</Badge>}
                  </li>
                ))}
              </ul>
            </Card>

            <Card title="Limits triggered in the last 24 hours">
              {data.attempts.length === 0 ? (
                <Empty>Nothing has been counted.</Empty>
              ) : (
                <ul className="divide-y divide-border/60">
                  {data.attempts.map((a) => (
                    <li key={a.kind} className="flex items-center justify-between gap-2 py-2.5 text-sm">
                      <span className="text-text">{ATTEMPTS[a.kind] ?? a.kind}<span className="block text-xs text-text-muted">latest {formatDateTime(a.latest)}</span></span>
                      <strong className="tabular-nums text-text">{a.count}</strong>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Recent administrator sign-ins">
              {data.events.length === 0 ? (
                <Empty>No sign-in recorded yet.</Empty>
              ) : (
                <ul className="max-h-80 divide-y divide-border/60 overflow-y-auto">
                  {data.events.map((e) => (
                    <li key={e.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                      <span className="capitalize text-text">{e.action.replace("admin_", "").replace(/_/g, " ")}<span className="block text-xs normal-case text-text-muted">{e.actorName ?? "Unknown"}</span></span>
                      <span className="text-right text-xs text-text-muted">{formatDateTime(e.createdAt)}</span>
                    </li>
                  ))}
                </ul>
              )}
            </Card>

            <Card title="Rules in force">
              <ul className="space-y-2.5">
                {RULES.map((rule) => (
                  <li key={rule} className="flex gap-2 text-sm text-text-muted">
                    <ShieldCheck size={16} aria-hidden="true" className="mt-0.5 shrink-0 text-emerald-500" />
                    {rule}
                  </li>
                ))}
              </ul>
            </Card>
          </div>
        </>
      )}
    </div>
  );
}
