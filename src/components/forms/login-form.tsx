"use client";
import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, CheckCircle2, AlertCircle } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Card } from "@/components/ui/card";

const schema = z.object({
  phone: z.string().min(7, "Enter a valid phone number").regex(/^[0-9+\s()-]{7,20}$/, "Phone number contains invalid characters"),
  password: z.string().min(6, "Password must be at least 6 characters"),
});
type Form = z.infer<typeof schema>;

export function LoginForm() {
  const [show, setShow] = useState(false);
  const [status, setStatus] = useState<"idle"|"loading"|"success"|"error">("idle");
  const [msg, setMsg] = useState("");
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema) });

  async function onSubmit() {
    setStatus("loading"); setMsg("");
    await new Promise((r) => setTimeout(r, 700));
    setStatus("success");
    setMsg("Demo sign-in validated. Connect a real authentication backend to enable live account access.");
  }

  const field = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text placeholder:text-text-muted/70 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20";
  return (
    <PageShell>
      <section className="section-padding">
        <div className="container-shell grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="hidden lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Your secure workspace</p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight xl:text-5xl">Move with clarity.<span className="block text-primary">Stay in control.</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-text-muted">Review your wallet, submit requests, and follow every update from one refined Veltrixtoken experience.</p>
            <div className="mt-8 flex flex-wrap gap-4 text-sm text-text-muted">
              {["Protected access","Clear activity","Direct support"].map((t) => <span key={t} className="rounded-full border border-border bg-surface px-4 py-2">{t}</span>)}
            </div>
          </div>
          <Card className="mx-auto w-full max-w-xl p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Member sign in</p>
              <h2 className="mt-2 font-display text-3xl font-semibold">Welcome back</h2>
              <p className="mt-2 text-sm text-text-muted">Enter the details connected to your Veltrixtoken account.</p>
            </div>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div>
                <label htmlFor="phone" className="mb-2 block text-sm font-medium">Phone number</label>
                <input id="phone" autoComplete="tel" className={field} placeholder="0XX XXX XXXX" {...register("phone")} />
                {errors.phone && <p className="mt-2 text-xs text-primary">{errors.phone.message}</p>}
              </div>
              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>
                <div className="relative">
                  <input id="password" type={show?"text":"password"} autoComplete="current-password" className={`${field} pr-12`} placeholder="Enter your password" {...register("password")} />
                  <button type="button" onClick={() => setShow(s=>!s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text" aria-label={show?"Hide password":"Show password"}>{show?<EyeOff size={18}/>:<Eye size={18}/>}</button>
                </div>
                {errors.password && <p className="mt-2 text-xs text-primary">{errors.password.message}</p>}
              </div>
              <button type="submit" disabled={status==="loading"} className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white hover:bg-primary-deep disabled:opacity-60">
                {status==="loading"?<><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Signing in...</>:"Log Back In"}
              </button>
              <div aria-live="polite" className="min-h-6 text-sm">
                {status==="success" && <p className="flex items-start gap-2 text-green-600 dark:text-green-400"><CheckCircle2 size={16} className="mt-0.5 shrink-0"/>{msg}</p>}
                {status==="error" && <p className="flex items-center gap-2 text-primary"><AlertCircle size={16}/>{msg}</p>}
              </div>
            </form>
            <p className="mt-6 text-sm text-text-muted">New to Veltrixtoken? <Link href="/auth/register" className="font-semibold text-primary hover:underline">Create your account</Link></p>
            <p className="mt-4 text-xs text-text-muted">Protected member access � Veltrixtoken</p>
          </Card>
        </div>
      </section>
    </PageShell>
  );
}
