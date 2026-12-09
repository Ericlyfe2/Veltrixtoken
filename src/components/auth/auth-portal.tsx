"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { KeyRound, Lock, Mail, Phone } from "lucide-react";
import { BrandLogo } from "@/components/app/brand";
import { btnHighlight, Eyebrow, Field, FormMessage, inputClass, withIcon } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { currentMember, registerMember, signIn, useDb } from "@/lib/wallet/store";
import { cn } from "@/lib/utils";

type Mode = "signin" | "register";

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
    setPending(true);
    const result = register
      ? await registerMember({ email: get("email"), phone: get("phone"), password: get("password"), pin: get("pin") })
      : await signIn(get("identifier"), get("password"));
    setPending(false);
    if (!result.ok) {
      setError(result.error);
      return;
    }
    router.replace("/user/home");
  }

  return (
    <div className="relative min-h-screen overflow-hidden bg-background">
      <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/20 blur-[110px]" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-md flex-col px-4 py-6">
        <div className="flex items-center justify-between">
          <BrandLogo subtitle="Digital wallet experience" />
          <ThemeToggle />
        </div>

        <div className="my-auto py-10">
          <Eyebrow>{register ? "Create account" : "Member sign in"}</Eyebrow>
          <h1 className="mt-4 font-display text-4xl font-extrabold leading-tight tracking-tight text-text">
            {register ? (
              <>
                Open your <span className="text-secondary">wallet.</span>
              </>
            ) : (
              <>
                Welcome <span className="text-secondary">back.</span>
              </>
            )}
          </h1>
          <p className="mt-3 text-sm leading-6 text-text-muted">
            {register
              ? "Create your account and choose a 4-digit secret code. You will use the code to confirm deposits and withdrawals."
              : "Sign in with your email or phone number to see your balance and requests."}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-8 space-y-5 rounded-3xl border border-border bg-surface p-5 sm:p-6">
            {register ? (
              <>
                <Field label="Email" icon={Mail} htmlFor="email">
                  <input id="email" name="email" type="email" autoComplete="email" required placeholder="you@example.com" className={cn(inputClass, withIcon)} />
                </Field>
                <Field label="Phone number" icon={Phone} htmlFor="phone" hint="The number you will pay with, like 0241234567.">
                  <input id="phone" name="phone" type="tel" autoComplete="tel" inputMode="tel" required placeholder="0241234567" className={cn(inputClass, withIcon)} />
                </Field>
              </>
            ) : (
              <Field label="Email or phone number" icon={Mail} htmlFor="identifier">
                <input id="identifier" name="identifier" type="text" autoComplete="username" required placeholder="you@example.com or 0241234567" className={cn(inputClass, withIcon)} />
              </Field>
            )}

            <Field label="Password" icon={Lock} htmlFor="password" hint={register ? "At least 8 characters." : undefined}>
              <input id="password" name="password" type="password" autoComplete={register ? "new-password" : "current-password"} required minLength={register ? 8 : undefined} placeholder="••••••••" className={cn(inputClass, withIcon)} />
            </Field>

            {register ? (
              <Field label="4-digit secret code" icon={KeyRound} htmlFor="pin" hint="Numbers only. Do not share it with anyone.">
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
            ) : null}

            {error ? <FormMessage tone="error">{error}</FormMessage> : null}

            <button type="submit" disabled={pending} className={btnHighlight}>
              {pending ? "Please wait…" : register ? "Create my account" : "Sign in"}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-text-muted">
            {register ? "Already a member? " : "New here? "}
            <Link href={register ? "/auth/login" : "/auth/register"} className="font-bold text-secondary hover:underline">
              {register ? "Sign in" : "Create an account"}
            </Link>
          </p>
          <p className="mt-4 text-center text-xs leading-5 text-text-muted">Demo build: your account is saved in this browser only.</p>
        </div>
      </div>
    </div>
  );
}
