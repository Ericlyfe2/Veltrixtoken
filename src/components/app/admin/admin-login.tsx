"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, useAnimationControls } from "framer-motion";
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Phone, ShieldCheck, Users, Wallet } from "lucide-react";
import { BrandLogo } from "@/components/app/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { adminLoginApi } from "@/lib/admin/api";
import { cn } from "@/lib/utils";
import { button, input } from "./kit";
import "./admin.css";

const POINTS = [
  { icon: Users, text: "Members, wallets, deposits and withdrawals in one place" },
  { icon: Wallet, text: "A wallet ledger that cannot be edited or deleted" },
  { icon: ShieldCheck, text: "Every action checked on the server and logged" },
];

const rise = { hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } };

/** Dedicated administrator sign-in. The password is checked by Neon Auth on the server. */
export function AdminLogin() {
  const router = useRouter();
  const shake = useAnimationControls();
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function fail(message: string) {
    setError(message);
    void shake.start({ x: [0, -12, 12, -8, 8, -3, 0], transition: { duration: 0.45 } });
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const digits = phone.replace(/\D/g, "");
    if (!digits) return fail("Enter the administrator phone number.");
    if (digits.length < 9 || digits.length > 15) return fail("That phone number does not look right.");
    if (!password) return fail("Enter the password.");
    setBusy(true);
    const result = await adminLoginApi.login(digits, password);
    if (!result.ok) {
      setBusy(false);
      return fail(result.error);
    }
    router.replace("/admin");
  }

  return (
    <MotionConfig reducedMotion="user">
      <div className="relative grid min-h-screen bg-background lg:grid-cols-[1.1fr_1fr]">
        <div aria-hidden="true" className="vt-aurora" />

        <div className="vt-hero relative z-10 hidden overflow-hidden p-12 text-white lg:flex lg:flex-col lg:justify-center">
          <div aria-hidden="true" className="pointer-events-none absolute -right-40 top-1/2 h-[36rem] w-[36rem] -translate-y-1/2">
            <span className="vt-orbit inset-0" />
            <span className="vt-orbit inset-20" style={{ animationDuration: "19s", animationDirection: "reverse" }} />
            <span className="vt-orbit inset-40" style={{ animationDuration: "12s" }} />
          </div>
          <motion.div className="relative max-w-md" initial="hidden" animate="show" variants={{ show: { transition: { staggerChildren: 0.12 } } }}>
            <motion.p variants={rise} className="text-xs font-bold uppercase tracking-[0.3em] text-white/70">Veltrixtoken</motion.p>
            <motion.h1 variants={rise} className="mt-4 font-display text-5xl font-extrabold leading-[1.1]">Super admin control centre</motion.h1>
            <ul className="mt-10 space-y-4">
              {POINTS.map((p) => (
                <motion.li key={p.text} variants={rise} className="flex items-center gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 text-sm backdrop-blur">
                  <p.icon size={20} aria-hidden="true" className="shrink-0" />
                  {p.text}
                </motion.li>
              ))}
            </ul>
          </motion.div>
        </div>

        <div className="relative z-10 flex flex-col">
          <div className="flex items-center justify-between px-5 py-4">
            <BrandLogo subtitle="Administration" />
            <ThemeToggle />
          </div>
          <div className="flex flex-1 items-center justify-center px-4 pb-12">
            <motion.div animate={shake} className="w-full max-w-sm">
              <motion.form
                noValidate
                onSubmit={submit}
                initial="hidden"
                animate="show"
                variants={{
                  hidden: { opacity: 0, y: 30, scale: 0.95 },
                  show: { opacity: 1, y: 0, scale: 1, transition: { type: "spring", stiffness: 220, damping: 22, staggerChildren: 0.07, delayChildren: 0.1 } },
                }}
                className="rounded-3xl border border-border bg-surface/90 p-6 shadow-[0_30px_70px_-30px_rgba(181,18,27,0.55)] backdrop-blur-xl sm:p-8"
              >
                <motion.div variants={rise} className="mb-6 flex flex-col items-center text-center">
                  <motion.span
                    aria-hidden="true"
                    animate={{ y: [0, -6, 0] }}
                    transition={{ duration: 3, repeat: Infinity, ease: "easeInOut" }}
                    className="grid h-16 w-16 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-accent text-white shadow-[0_14px_34px_-10px_var(--primary)]"
                  >
                    <ShieldCheck size={30} />
                  </motion.span>
                  <h2 className="mt-4 font-display text-2xl font-extrabold text-text">Administrator sign in</h2>
                  <p className="mt-1 text-sm text-text-muted">Phone number and password</p>
                </motion.div>

                <div className="space-y-4">
                  <motion.div variants={rise}>
                    <label htmlFor="admin-phone" className="mb-1.5 block text-xs font-semibold text-text">Phone number</label>
                    <div className="relative">
                      <Phone size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                      <input id="admin-phone" inputMode="tel" autoComplete="username" value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Enter phone number" className={cn(input, "py-3 pl-9")} />
                    </div>
                  </motion.div>

                  <motion.div variants={rise}>
                    <label htmlFor="admin-password" className="mb-1.5 block text-xs font-semibold text-text">Password</label>
                    <div className="relative">
                      <Lock size={16} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
                      <input id="admin-password" type={show ? "text" : "password"} autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className={cn(input, "py-3 pl-9 pr-11")} />
                      <button type="button" onClick={() => setShow((v) => !v)} aria-label={show ? "Hide password" : "Show password"} className="absolute right-1.5 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-lg text-text-muted hover:text-text">
                        {show ? <EyeOff size={16} aria-hidden="true" /> : <Eye size={16} aria-hidden="true" />}
                      </button>
                    </div>
                  </motion.div>

                  <AnimatePresence>
                    {error ? (
                      <motion.p
                        role="alert"
                        initial={{ opacity: 0, height: 0 }}
                        animate={{ opacity: 1, height: "auto" }}
                        exit={{ opacity: 0, height: 0 }}
                        className="overflow-hidden rounded-xl border border-red-500/30 bg-red-500/10 px-3 text-xs font-semibold text-red-600 dark:text-red-400"
                      >
                        <span className="block py-2">{error}</span>
                      </motion.p>
                    ) : null}
                  </AnimatePresence>

                  <motion.div variants={rise}>
                    <button type="submit" disabled={busy} className={cn(button, "w-full py-3 text-base")}>
                      {busy ? (
                        <>
                          <Loader2 size={17} aria-hidden="true" className="animate-spin" /> Checking…
                        </>
                      ) : (
                        <>
                          Sign in <ArrowRight size={17} aria-hidden="true" />
                        </>
                      )}
                    </button>
                  </motion.div>
                </div>

                <motion.p variants={rise} className="mt-5 text-center text-xs text-text-muted">
                  <Link href="/" className="underline hover:text-text">Back to the website</Link>
                </motion.p>
              </motion.form>
            </motion.div>
          </div>
        </div>
      </div>
    </MotionConfig>
  );
}
