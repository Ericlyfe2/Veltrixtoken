"use client";
import { useCallback, useEffect, useState } from "react";
import { adminApi } from "@/lib/admin/api";
import type { Settings } from "@/lib/wallet/types";
import { ArrowRight } from "lucide-react";
import type { Section } from "../admin-shell";
import { Card, Confirm, ErrorBox, Label, Loading, PageHeader, button, buttonQuiet, input, useToast } from "../kit";

/** General settings: payment text, withdrawal limits, support, maintenance. */
const SHORTCUTS = [
  { to: "content", label: "Site information" },
  { to: "payments", label: "Payment settings" },
  { to: "packages", label: "Deposit packages" },
  { to: "promotion", label: "Promotion" },
  { to: "notifications", label: "Notifications" },
  { to: "access", label: "Security" },
] as const;

export function SettingsSection({ onOpen }: { onOpen: (section: Section) => void }) {
  const toast = useToast();
  const [form, setForm] = useState<Settings | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch("/api/admin/overview");
    const body = await response.json().catch(() => null);
    if (body?.settings) setForm(body.settings as Settings);
    else setError("The settings could not load.");
  }, []);

  useEffect(() => {
    void Promise.resolve().then(load);
  }, [load]);

  async function save() {
    if (!form) return;
    setBusy(true);
    const result = await adminApi.saveSettings({
      paymentInstructions: form.paymentInstructions,
      whatsappNumber: form.whatsappNumber,
      supportEmail: form.supportEmail,
      withdrawMin: form.withdrawMin,
      withdrawMax: form.withdrawMax,
      maintenanceMode: form.maintenanceMode,
      maintenanceMessage: form.maintenanceMessage,
      announcement: form.announcement,
    });
    setBusy(false);
    setConfirm(false);
    if (!result.ok) return toast.push("error", result.error);
    setForm(result.value);
    toast.push("success", "Settings saved.");
  }

  if (error) return <ErrorBox message={error} onRetry={() => void load()} />;
  if (!form) return <Loading label="Loading settings…" />;

  return (
    <div className="space-y-4">
      <PageHeader title="General settings" description="Payment text, withdrawal limits, support contact and maintenance mode." />

      <div className="flex flex-wrap gap-2">
        {SHORTCUTS.map((s) => (
          <button key={s.to} type="button" onClick={() => onOpen(s.to)} className={buttonQuiet}>
            {s.label} <ArrowRight size={14} aria-hidden="true" />
          </button>
        ))}
      </div>

      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          setConfirm(true);
        }}
      >
        <Card title="Payment instructions" subtitle="Shown at the top of the Deposit page. Use the Payment settings page for the accounts themselves.">
          <textarea
            rows={4}
            value={form.paymentInstructions}
            onChange={(e) => setForm({ ...form, paymentInstructions: e.target.value })}
            maxLength={600}
            className={input}
            aria-label="Payment instructions"
          />
        </Card>

        <Card title="Withdrawal limits" subtitle="In cedis. The server refuses a request outside these values.">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="wmin">Smallest withdrawal (GH₵)</Label>
              <input
                id="wmin"
                inputMode="decimal"
                value={(form.withdrawMin / 100).toString()}
                onChange={(e) => setForm({ ...form, withdrawMin: Math.round(Number(e.target.value.replace(/[^\d.]/g, "")) * 100) || 0 })}
                className={input}
              />
            </div>
            <div>
              <Label htmlFor="wmax">Largest withdrawal (GH₵)</Label>
              <input
                id="wmax"
                inputMode="decimal"
                value={(form.withdrawMax / 100).toString()}
                onChange={(e) => setForm({ ...form, withdrawMax: Math.round(Number(e.target.value.replace(/[^\d.]/g, "")) * 100) || 0 })}
                className={input}
              />
            </div>
          </div>
        </Card>

        <Card title="Support contact">
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <Label htmlFor="whatsapp">WhatsApp number</Label>
              <input id="whatsapp" inputMode="tel" value={form.whatsappNumber} onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })} className={input} />
              <p className="mt-1 text-xs text-text-muted">With country code, like 233241234567. Empty hides the WhatsApp button.</p>
            </div>
            <div>
              <Label htmlFor="support-email">Support email for signed-in members</Label>
              <input id="support-email" type="email" value={form.supportEmail} onChange={(e) => setForm({ ...form, supportEmail: e.target.value })} className={input} />
              <p className="mt-1 text-xs text-text-muted">Shown on the member support screen. The public site email is set on the Content page.</p>
            </div>
          </div>
        </Card>

        <Card title="Notice and maintenance">
          <div className="space-y-3">
            <div>
              <Label htmlFor="announce">Announcement on member screens</Label>
              <input id="announce" value={form.announcement} onChange={(e) => setForm({ ...form, announcement: e.target.value })} maxLength={300} className={input} />
              <p className="mt-1 text-xs text-text-muted">Public visitor pages use the announcement on the Content page.</p>
            </div>
            <label className="flex items-center gap-2 text-sm font-semibold text-text">
              <input type="checkbox" checked={form.maintenanceMode} onChange={(e) => setForm({ ...form, maintenanceMode: e.target.checked })} className="h-5 w-5 accent-[var(--color-primary)]" />
              Maintenance mode: show a notice instead of the member workspaces
            </label>
            {form.maintenanceMode ? (
              <div>
                <Label htmlFor="maint-msg">Maintenance message</Label>
                <input id="maint-msg" value={form.maintenanceMessage} onChange={(e) => setForm({ ...form, maintenanceMessage: e.target.value })} maxLength={300} className={input} />
              </div>
            ) : null}
          </div>
        </Card>

        <button type="submit" disabled={busy} className={button}>
          Save settings
        </button>
      </form>

      <Confirm
        open={confirm}
        title="Save these settings?"
        body="The change is written to the database and the activity log right away."
        confirmLabel="Save settings"
        busy={busy}
        onCancel={() => setConfirm(false)}
        onConfirm={() => void save()}
      />
    </div>
  );
}
