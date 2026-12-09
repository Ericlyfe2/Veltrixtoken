"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Phone, ShieldCheck, Sparkles, User } from "lucide-react";
import { BrandLogo } from "@/components/app/brand";
import { btnHighlight, btnPrimary, Eyebrow, Field, FormMessage, inputClass, withIcon } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { currentMember, registerMember, signIn, useDb } from "@/lib/wallet/store";
import { cn } from "@/lib/utils";

type Mode = "signin" | "register";

/** Password input with a show/hide eye button on the right. */
function PasswordInput({ id, name, placeholder, autoComplete }: { id: string; name: string; placeholder: string; autoComplete: string }) {
  const [visible, setVisible] = useState(false);
  return (
    <>
      <input id={id} name={name} type={visible ? "text" : "password"} autoComplete={autoComplete} required placeholder={placeholder} className={cn(inputClass, withIcon, "pr-12")} />
      <button
        type="button"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? "Hide password" : "Show password"}
        aria-pressed={visible}
        className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted transition hover:text-text"
      >
        {visible ? <EyeOff size={18} aria-hidden="true" /> : <Eye size={18} aria-hidden="true" />}
      </button>
    </>
  );
}

export function AuthPortal({ mode }: { mode: Mode }) {
  const router = useRouter();
  const db = useDb();
  const signedIn = currentMember(db) !== null;
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const register = mode === "register";

  useEffect(() => {
    if (signedIn) router.replace("/user/home");
  }, [signedIn, router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "");
    setError(null);
    if (register && get("password") !== get("confirm")) {
      setError("The two passwords do not match.");
      return;
    }
    setPending(true);
    const result = register
      ? await registerMember({ username: get("username"), phone: get("phone"), password: get("password"), pin: get("pin") })
      : await signIn(get("phone"), get("password"));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.replace("/user/home");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div aria-hidden="true" className="bg-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(to_bottom,black,transparent_70%)]" />
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/25 blur-[110px]" />

      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-6">
        <div className="mb-3 flex justify-end">
          <ThemeToggle />
        </div>

        <div className="rounded-[2rem] border border-border bg-surface/95 p-6 shadow-[0_30px_80px_rgba(0,0,0,0.4)] backdrop-blur sm:p-8">
          <BrandLogo subtitle="Digital wallet experience" />

          <Eyebrow className="mt-8">{register ? "Create your workspace" : "Member sign in"}</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-extrabold tracking-tight text-text">{register ? "Join Veltrixtoken" : "Welcome back"}</h1>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            {register
              ? "Your wallet and its unique wallet ID are created automatically after successful registration."
              : "Enter the details connected to your Veltrixtoken account."}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
            {register ? (
              <Field label="Username" icon={User} htmlFor="username">
                <input id="username" name="username" type="text" autoComplete="username" required placeholder="Choose a username" className={cn(inputClass, withIcon)} />
              </Field>
            ) : null}

            <Field label="Phone number" icon={Phone} htmlFor="phone">
              <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="0XX XXX XXXX" className={cn(inputClass, withIcon)} />
            </Field>

            <Field label="Password" icon={Lock} htmlFor="password">
              <PasswordInput id="password" name="password" autoComplete={register ? "new-password" : "current-password"} placeholder={register ? "Minimum 8 characters" : "Enter your password"} />
            </Field>

            {register ? (
              <>
                <Field label="Confirm password" icon={ShieldCheck} htmlFor="confirm">
                  <PasswordInput id="confirm" name="confirm" autoComplete="new-password" placeholder="Repeat password" />
                </Field>
                <Field label="4-digit secret code" icon={KeyRound} htmlFor="pin" hint="You will enter this code to confirm deposits and withdrawals. Do not share it.">
                  <input
                    id="pin"
                    name="pin"
                    type="password"
                    inputMode="numeric"
                    autoComplete="off"
                    maxLength={4}
                    required
                    placeholder="••••"
                    onInput={(e) => {
                      e.currentTarget.value = e.currentTarget.value.replace(/\D/g, "");
                    }}
                    className={cn(inputClass, withIcon, "tracking-[0.5em]")}
                  />
                </Field>
              </>
            ) : null}

            {error ? <FormMessage tone="error">{error}</FormMessage> : null}

            {register ? (
              <button type="submit" disabled={pending} className={btnHighlight}>
                <Sparkles size={18} aria-hidden="true" />
                {pending ? "Please wait…" : "Create Veltrixtoken account"}
              </button>
            ) : (
              <button type="submit" disabled={pending} className={btnPrimary}>
                <ArrowRight size={18} aria-hidden="true" />
                {pending ? "Please wait…" : "Log Back In"}
              </button>
            )}
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            {register ? "Already a member? " : "New to Veltrixtoken? "}
            <Link href={register ? "/auth/login" : "/auth/register"} className="font-bold text-secondary hover:underline">
              {register ? "Sign in" : "Create your account"}
            </Link>
          </p>
          <p className="mt-4 text-center text-xs text-text-muted">Demo build · your account is saved in this browser only</p>
        </div>
      </div>
    </div>
  );
}
