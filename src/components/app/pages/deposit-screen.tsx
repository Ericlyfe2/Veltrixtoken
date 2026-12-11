"use client";
import Link from "next/link";
import { useState } from "react";
import { ArrowDownToLine, CheckCircle2, FileText, Lock, Phone, ShieldCheck, UploadCloud, X } from "lucide-react";
import { btnGhost, btnHighlight, Eyebrow, Field, FormMessage, HeroCard, inputClass, Panel, withIcon } from "@/components/app/ui";
import { useUser } from "@/components/app/user-shell";
import { cn } from "@/lib/utils";
import { api } from "@/lib/api/client";
import { formatMoney } from "@/lib/wallet/format";
import { prepareScreenshot, type PreparedScreenshot } from "@/lib/wallet/image";
import { liveMultiplier, PROMOTION_NOTE } from "@/lib/wallet/promotion";
import type { WalletRequest } from "@/lib/wallet/types";

export function DepositScreen() {
  const { data, member, refresh } = useUser();
  const packages = data.packages.filter((p) => p.active).sort((a, b) => a.amount - b.amount);
  const instructions = data.settings.paymentInstructions;
  const methods = data.paymentMethods ?? [];
  // The rate that applies to a new deposit, straight from the saved settings.
  const rate = liveMultiplier(data.settings.depositMultiplier, data.settings.promotionEnabled);

  const [packageId, setPackageId] = useState("");
  const [token, setToken] = useState("");
  const [pin, setPin] = useState("");
  const [phone, setPhone] = useState(member.phone);
  const [shot, setShot] = useState<PreparedScreenshot | null>(null);
  const [shotName, setShotName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [done, setDone] = useState<WalletRequest | null>(null);
  // The chosen package, or the first one, so the breakdown always has a figure.
  const examplePackage = packages.find((p) => p.id === packageId) ?? packages[0];

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setError(null);
    try {
      if (shot) URL.revokeObjectURL(shot.previewUrl);
      setShot(await prepareScreenshot(file));
      setShotName(file.name);
    } catch (err) {
      setShot(null);
      setShotName("");
      setError(err instanceof Error ? err.message : "That picture could not be used.");
    }
  }

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (!shot) {
      setError("Attach a screenshot of your payment.");
      return;
    }
    setPending(true);
    const result = await api.submitDeposit({ packageId, tokenNumber: token, pin, phone, screenshot: shot.file });
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    setDone(result.value);
    setPackageId("");
    setToken("");
    setPin("");
    URL.revokeObjectURL(shot.previewUrl);
    setShot(null);
    setShotName("");
    await refresh();
  }

  if (done) {
    return (
      <>
        <HeroCard eyebrow="Deposit workspace" title="Request received.">
          An administrator will check your payment. Your wallet credit is added only after approval.
        </HeroCard>
        <Panel>
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 shrink-0 text-emerald-500" size={24} aria-hidden="true" />
            <div>
              <p className="font-bold text-text">Deposit of {formatMoney(done.amount)} submitted</p>
              <p className="mt-1 text-sm text-text-muted">
                Reference <span className="font-mono font-semibold text-text">{done.ref}</span>. Status: pending.
              </p>
              {done.bonus > 0 ? (
                <p className="mt-2 text-sm text-text-muted">
                  If it is approved your wallet gets {formatMoney(done.credit)}: {formatMoney(done.amount)} that you paid plus{" "}
                  {formatMoney(done.bonus)} promotional bonus.
                </p>
              ) : null}
            </div>
          </div>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <Link href="/user/activity" className={btnHighlight}>
              View activity
            </Link>
            <button type="button" onClick={() => setDone(null)} className={btnGhost}>
              Make another deposit
            </button>
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      <HeroCard eyebrow="Deposit workspace" title="Submit with confidence.">
        Choose a package, provide the token details and attach a clear screenshot for manual review.
      </HeroCard>

      <Panel>
        <Eyebrow>New request</Eyebrow>
        <h2 className="mt-3 flex items-center justify-between gap-3 font-display text-2xl font-extrabold text-text">
          Deposit details
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-primary/15 text-secondary">
            <ArrowDownToLine size={20} aria-hidden="true" />
          </span>
        </h2>
        <p className="mt-1 text-sm text-text-muted">All information is checked before your wallet is updated.</p>

        <div className="mt-5 rounded-2xl border border-border bg-background p-4 text-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-text-muted">How to pay</p>
          {instructions ? (
            <p className="mt-2 whitespace-pre-line leading-6 text-text">{instructions}</p>
          ) : null}
          {methods.length > 0 ? (
            <ul className="mt-3 space-y-2">
              {methods.map((m) => (
                <li key={m.id} className="rounded-xl border border-border px-3 py-2">
                  <p className="font-semibold text-text">
                    {m.name}
                    {m.network ? <span className="text-text-muted"> · {m.network}</span> : null}
                  </p>
                  {m.recipientName ? <p className="text-text-muted">{m.recipientName}</p> : null}
                  {m.recipientPhone ? <p className="font-mono text-text">{m.recipientPhone}</p> : null}
                  {m.accountRef ? <p className="text-xs text-text-muted">Payment reference: {m.accountRef}</p> : null}
                  {m.instructions ? <p className="mt-1 whitespace-pre-line text-xs text-text-muted">{m.instructions}</p> : null}
                  {m.warningMessage ? <p className="mt-2 rounded-lg bg-amber-500/10 px-2 py-1 text-xs font-semibold text-amber-600 dark:text-amber-400">{m.warningMessage}</p> : null}
                  {m.confirmationMessage ? <p className="mt-1 whitespace-pre-line text-xs text-text-muted">{m.confirmationMessage}</p> : null}
                  {m.supportContact ? <p className="mt-1 text-xs text-text-muted">Payment help: {m.supportContact}</p> : null}
                </li>
              ))}
            </ul>
          ) : null}
          {!instructions && methods.length === 0 ? (
            <p className="mt-2 leading-6 text-text-muted">Payment details have not been added yet. Ask support how to pay before you send any money.</p>
          ) : (
            <p className="mt-3 text-xs text-text-muted">Check the account details here before you send money. Only pay the amount shown for the package you pick.</p>
          )}
        </div>

        <form onSubmit={onSubmit} noValidate className="mt-6 space-y-5">
          <fieldset>
            <legend className="mb-3 text-sm font-semibold text-text">Select deposit package</legend>
            {packages.length === 0 ? (
              <p className="rounded-xl border border-border bg-background p-4 text-sm text-text-muted">No packages are available right now. Please check back soon.</p>
            ) : (
              <div className="space-y-3">
                {packages.map((p) => (
                  <label
                    key={p.id}
                    className={cn(
                      "block cursor-pointer rounded-2xl border border-border bg-background p-4 transition has-[:checked]:border-primary has-[:checked]:bg-primary/10 has-[:checked]:ring-2 has-[:checked]:ring-primary/30 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary",
                    )}
                  >
                    <input type="radio" name="package" value={p.id} checked={packageId === p.id} onChange={() => setPackageId(p.id)} className="sr-only" />
                    <span className="block text-[0.65rem] font-bold uppercase tracking-[0.2em] text-text-muted">You pay</span>
                    <span className="mt-1 block font-display text-2xl font-extrabold text-text">{formatMoney(p.amount)}</span>
                    <span className="mt-1 block text-sm font-semibold text-secondary">{formatMoney(p.amount * rate)} wallet credit</span>
                    {rate > 1 ? (
                      <span className="mt-1 block text-xs text-text-muted">
                        {formatMoney(p.amount)} deposit + {formatMoney(p.amount * (rate - 1))} promotional bonus
                      </span>
                    ) : null}
                  </label>
                ))}
              </div>
            )}
            <p className="mt-3 text-xs text-text-muted">Wallet credits are applied only after administrator verification.</p>
          </fieldset>

          {rate > 1 && examplePackage ? (
            <div className="rounded-2xl border border-primary/40 bg-primary/5 p-4">
              <p className="text-sm font-bold text-text">{rate}× deposit promotion</p>
              <dl className="mt-3 space-y-1.5 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-text-muted">Original deposit</dt>
                  <dd className="font-semibold text-text">{formatMoney(examplePackage.amount)}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3">
                  <dt className="text-text-muted">Promotional bonus</dt>
                  <dd className="font-semibold text-secondary">{formatMoney(examplePackage.amount * (rate - 1))}</dd>
                </div>
                <div className="flex items-baseline justify-between gap-3 border-t border-border pt-1.5">
                  <dt className="font-semibold text-text">Total wallet credit</dt>
                  <dd className="font-display text-lg font-extrabold text-text">{formatMoney(examplePackage.amount * rate)}</dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-text-muted">{PROMOTION_NOTE}</p>
            </div>
          ) : null}

          <Field label="Token number" icon={FileText} htmlFor="token" hint="The 12-character token or transaction number from your payment.">
            <input
              id="token"
              value={token}
              onChange={(e) => setToken(e.target.value.replace(/[^A-Za-z0-9]/g, "").slice(0, 12).toUpperCase())}
              autoComplete="off"
              autoCapitalize="characters"
              spellCheck={false}
              placeholder="Enter 12-character token number"
              className={cn(inputClass, withIcon, "font-mono tracking-wider")}
            />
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

          <Field label="Phone used for payment" icon={Phone} htmlFor="phone">
            <input id="phone" type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} className={cn(inputClass, withIcon)} />
          </Field>

          <div>
            <p className="mb-2 text-sm font-semibold text-text" id="evidence-label">
              Payment evidence
            </p>
            <label
              aria-labelledby="evidence-label"
              className="flex cursor-pointer flex-col items-center gap-2 rounded-2xl border border-dashed border-primary/50 bg-primary/5 px-4 py-8 text-center transition hover:bg-primary/10 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-primary"
            >
              <input type="file" accept="image/jpeg,image/png,image/webp" onChange={onFile} className="sr-only" />
              <UploadCloud className="text-secondary" size={26} aria-hidden="true" />
              <span className="font-bold text-text">{shot ? "Choose a different screenshot" : "Choose a payment screenshot"}</span>
              <span className="text-xs text-text-muted">JPG, PNG or WEBP · Maximum 5MB</span>
              <span className="text-xs font-semibold text-secondary">{shotName || "No file selected"}</span>
            </label>
            {shot ? (
              <div className="relative mt-3 overflow-hidden rounded-2xl border border-border bg-background p-2">
                {/* A blob URL preview: next/image cannot optimise it. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={shot.previewUrl} alt="Preview of your payment screenshot" className="mx-auto max-h-72 w-auto rounded-xl object-contain" />
                <button
                  type="button"
                  onClick={() => {
                    URL.revokeObjectURL(shot.previewUrl);
                    setShot(null);
                    setShotName("");
                  }}
                  aria-label="Remove screenshot"
                  className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-background/90 text-text shadow"
                >
                  <X size={16} aria-hidden="true" />
                </button>
              </div>
            ) : null}
          </div>

          {error ? <FormMessage tone="error">{error}</FormMessage> : null}

          <button type="submit" disabled={pending || packages.length === 0} className={btnHighlight}>
            <ShieldCheck size={20} aria-hidden="true" />
            {pending ? "Submitting…" : "Submit secure deposit"}
          </button>
        </form>
      </Panel>
    </>
  );
}
