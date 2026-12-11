"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowRight, Eye, EyeOff, KeyRound, Lock, Mail, Phone, ShieldCheck, Sparkles, User } from "lucide-react";
import { isAuthError } from "@neon/auth/next";
import { BrandLogo } from "@/components/app/brand";
import { btnHighlight, btnPrimary, Eyebrow, Field, FormMessage, inputClass, withIcon } from "@/components/app/ui";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { adminLoginApi } from "@/lib/admin/api";
import { api } from "@/lib/api/client";
import { authClient } from "@/lib/auth/client";
import { cn } from "@/lib/utils";
import { normalizePhone, validatePassword, validatePin, validateUsername } from "@/lib/wallet/validate";

type Mode = "signin" | "register";

/** Administrators land on the console, everyone else on their wallet. */
const homeFor = (role: string) => (role === "admin" ? "/admin" : "/user/home");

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

function authMessage(error: unknown): string {
  if (isAuthError(error)) {
    if (error.code === "invalid_credentials") return "Wrong email or password.";
    if (error.code === "user_already_exists") return "An account with this email already exists. Sign in instead.";
  }
  if (error instanceof Error && error.message) return error.message;
  return "That did not work. Try again.";
}

export function AuthPortal({ mode }: { mode: Mode }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [checking, setChecking] = useState(true);
  const register = mode === "register";

  // A session that is already signed in goes straight to its own home page.
  useEffect(() => {
    let alive = true;
    void api.me().then((result) => {
      if (!alive) return;
      if (result.ok) router.replace(homeFor(result.value.member.role));
      else setChecking(false);
    });
    return () => {
      alive = false;
    };
  }, [router]);

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    const get = (name: string) => String(form.get(name) ?? "").trim();
    setError(null);

    const email = get("email").toLowerCase();
    const password = String(form.get("password") ?? "");
    // Without an "@", a sign-in is an administrator using their username.
    const adminName = !register && email && !email.includes("@") ? email : null;
    if (!adminName && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
      setError("Enter a valid email address, like you@example.com.");
      return;
    }
    if (adminName && !password) return setError("Enter your password.");

    if (register) {
      const usernameError = validateUsername(get("username"));
      if (usernameError) return setError(usernameError);
      if (!normalizePhone(get("phone"))) return setError("Enter a valid 10-digit phone number, like 0241234567.");
      const passwordError = validatePassword(password);
      if (passwordError) return setError(passwordError);
      if (password !== String(form.get("confirm") ?? "")) return setError("The two passwords do not match.");
      const pinError = validatePin(get("pin"));
      if (pinError) return setError(pinError);
    }

    setPending(true);
    try {
      let destination = "/user/home";
      if (adminName) {
        // The server checks the password and the admin role, and limits wrong tries.
        const result = await adminLoginApi.login(adminName, password);
        if (!result.ok) {
          setError(result.error);
          return;
        }
        destination = "/admin";
      } else if (register) {
        await authClient.signUp.email({ email, password, name: get("username") });
        const profile = await api.createProfile({ username: get("username"), phone: get("phone"), pin: get("pin") });
        if (!profile.ok) {
          await authClient.signOut().catch(() => undefined);
          setError(profile.error);
          return;
        }
      } else {
        await authClient.signIn.email({ email, password });
        const me = await api.me();
        if (!me.ok) {
          setError(me.status === 409 ? "This account has no wallet. Contact support." : me.error);
          return;
        }
        destination = homeFor(me.value.member.role);
      }
      router.replace(destination);
    } catch (err) {
      setError(authMessage(err));
    } finally {
      setPending(false);
    }
  }

  if (checking) {
    return (
      <div className="grid min-h-screen place-items-center bg-background text-sm text-text-muted" role="status">
        Loading…
      </div>
    );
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
              : "Sign in with your email address and password. Administrators can use their username."}
          </p>

          <form onSubmit={onSubmit} noValidate className="mt-7 space-y-5">
            {register ? (
              <Field label="Username" icon={User} htmlFor="username">
                <input id="username" name="username" type="text" autoComplete="username" required placeholder="Choose a username" className={cn(inputClass, withIcon)} />
              </Field>
            ) : null}

            <Field label={register ? "Email address" : "Email or admin username"} icon={Mail} htmlFor="email">
              <input id="email" name="email" type={register ? "email" : "text"} inputMode="email" autoCapitalize="none" spellCheck={false} autoComplete={register ? "email" : "username"} required placeholder="you@example.com" className={cn(inputClass, withIcon)} />
            </Field>

            {register ? (
              <Field label="Phone number" icon={Phone} htmlFor="phone" hint="Used for payouts. You can pay from a different number.">
                <input id="phone" name="phone" type="tel" inputMode="tel" autoComplete="tel" required placeholder="0XX XXX XXXX" className={cn(inputClass, withIcon)} />
              </Field>
            ) : null}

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
        </div>
      </div>
    </div>
  );
}
