"use client";
import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { adminApi } from "@/lib/admin/api";
import type { HealthCheck } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { Card, ErrorBox, Loading, PageHeader, Stat, button } from "../kit";

const ICON = {
  ok: { icon: CheckCircle2, className: "text-emerald-500" },
  warn: { icon: CircleAlert, className: "text-amber-500" },
  fail: { icon: XCircle, className: "text-red-500" },
};

export function HealthSection() {
  const [data, setData] = useState<{ environment: string; checks: HealthCheck[]; failedAdminLogins24h: number; checkedAt: string } | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setError(null);
    const result = await adminApi.health();
    if (result.ok) setData(result.value);
    else setError(result.error);
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  return (
    <div className="space-y-4">
      <PageHeader
        title="System health"
        description="Each check runs now. A missing setting is shown as a failure, never as a green light."
        actions={<button type="button" onClick={() => void load()} className={button}>Run checks again</button>}
      />

      {error ? <ErrorBox message={error} onRetry={() => void load()} /> : null}
      {!data ? (
        <Loading label="Checking the services…" />
      ) : (
        <>
          <div className="grid gap-3 sm:grid-cols-3">
            <Stat label="Environment" value={data.environment} />
            <Stat label="Failed admin sign-ins (24h)" value={String(data.failedAdminLogins24h)} tone={data.failedAdminLogins24h > 4 ? "warn" : undefined} />
            <Stat label="Checked" value={formatDateTime(data.checkedAt)} />
          </div>

          <Card title="Services">
            <ul className="divide-y divide-border/60">
              {data.checks.map((check) => {
                const style = ICON[check.status];
                return (
                  <li key={check.name} className="flex items-start gap-3 py-3">
                    <style.icon size={18} aria-hidden="true" className={`mt-0.5 shrink-0 ${style.className}`} />
                    <div>
                      <p className="text-sm font-semibold text-text">{check.name}</p>
                      <p className="text-xs text-text-muted">{check.detail}</p>
                    </div>
                  </li>
                );
              })}
            </ul>
          </Card>

          <Card title="Security rules in force">
            <ul className="list-disc space-y-1.5 pl-5 text-sm text-text-muted">
              <li>Every <code className="font-mono text-xs">/api/admin/*</code> route checks the signed-in account on the server and returns 404 to a member.</li>
              <li>Sign-in with five wrong passwords locks that phone number for 15 minutes.</li>
              <li>Passwords are checked and stored by Neon Auth. This app never sees them.</li>
              <li>Secret codes are hashed. No screen can show a member&apos;s code.</li>
              <li>Wallet changes run in a database transaction with a row lock and an idempotency key.</li>
              <li>The adjustment ledger refuses updates and deletes at the database level.</li>
              <li>No environment value or secret is shown on this page.</li>
            </ul>
          </Card>
        </>
      )}
    </div>
  );
}
