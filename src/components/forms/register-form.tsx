"use client";
import { useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2, CheckCircle2 } from "lucide-react";
import { PageShell } from "@/components/layout/page-shell";
import { Card } from "@/components/ui/card";

const schema = z.object({
  username: z.string().min(3, "Username must be at least 3 characters").max(30),
  phone: z.string().min(7, "Enter a valid phone number").regex(/^[0-9+\s()-]{7,20}$/, "Phone number contains invalid characters"),
  referral: z.string().max(30).optional().or(z.literal("")),
  password: z.string().min(6, "Password must be at least 6 characters"),
  confirm: z.string().min(6, "Confirm your password"),
}).refine((d) => d.password === d.confirm, { path: ["confirm"], message: "Passwords do not match" });
type Form = z.infer<typeof schema>;

export function RegisterForm() {
  const sp = useSearchParams();
  const plan = sp.get("plan");
  const [showP, setShowP] = useState(false);
  const [showC, setShowC] = useState(false);
  const [status, setStatus] = useState<"idle"|"loading"|"success">("idle");
  const { register, handleSubmit, formState: { errors } } = useForm<Form>({ resolver: zodResolver(schema), defaultValues: { referral: "" } });
  async function onSubmit() { setStatus("loading"); await new Promise(r=>setTimeout(r,800)); setStatus("success"); }
  const field = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text placeholder:text-text-muted/70 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20";
  return (
    <PageShell>
      <section className="section-padding">
        <div className="container-shell grid gap-10 lg:grid-cols-2 lg:items-center">
          <div className="hidden lg:block">
            <p className="text-sm font-semibold uppercase tracking-[0.2em] text-primary">Create your workspace</p>
            <h1 className="mt-4 font-display text-4xl font-semibold tracking-tight xl:text-5xl">Join Veltrixtoken<span className="block text-primary">with confidence.</span></h1>
            <p className="mt-5 max-w-xl text-lg leading-8 text-text-muted">Set up your account and start managing wallet activity in a clean, secure, and modern workspace.</p>
            {plan && <p className="mt-6 inline-flex rounded-full border border-primary/20 bg-primary/5 px-4 py-2 text-sm text-primary">Selected plan: <span className="ml-1 font-semibold capitalize">{plan}</span></p>}
          </div>
          <Card className="mx-auto w-full max-w-xl p-6 sm:p-8">
            <div className="mb-6">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Create your workspace</p>
              <h2 className="mt-2 font-display text-3xl font-semibold">Join Veltrixtoken</h2>
              <p className="mt-2 text-sm text-text-muted">Your account details are validated before submission. Connect a backend to enable live registration.</p>
            </div>
            {status === "success" ? (
              <div className="rounded-2xl border border-green-200 bg-green-50 p-6 text-green-800 dark:border-green-900/40 dark:bg-green-950/30 dark:text-green-300" role="status">
                <div className="flex items-center gap-2 font-semibold"><CheckCircle2 size={18}/> Registration validated</div>
                <p className="mt-2 text-sm">Demo validation passed. Wire this form to your authentication API to create real accounts.</p>
                <Link href="/auth/login" className="mt-4 inline-flex font-semibold text-primary hover:underline">Continue to sign in</Link>
              </div>
            ) : (
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label htmlFor="username" className="mb-2 block text-sm font-medium">Username</label>
                  <input id="username" autoComplete="username" className={field} placeholder="Choose a username" {...register("username")} />
                  {errors.username && <p className="mt-2 text-xs text-primary">{errors.username.message}</p>}
                </div>
                <div>
                  <label htmlFor="phone" className="mb-2 block text-sm font-medium">Phone number</label>
                  <input id="phone" autoComplete="tel" className={field} placeholder="0XX XXX XXXX" {...register("phone")} />
                  {errors.phone && <p className="mt-2 text-xs text-primary">{errors.phone.message}</p>}
                </div>
              </div>
              <div>
                <label htmlFor="referral" className="mb-2 block text-sm font-medium">Referral code <span className="text-text-muted">(optional)</span></label>
                <input id="referral" className={field} placeholder="Enter referral code" {...register("referral")} />
              </div>
              <div>
                <label htmlFor="password" className="mb-2 block text-sm font-medium">Password</label>
                <div className="relative">
                  <input id="password" type={showP?"text":"password"} autoComplete="new-password" className={`${field} pr-12`} placeholder="Minimum 6 characters" {...register("password")} />
                  <button type="button" onClick={()=>setShowP(s=>!s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text" aria-label={showP?"Hide password":"Show password"}>{showP?<EyeOff size={18}/>:<Eye size={18}/>}</button>
                </div>
                {errors.password && <p className="mt-2 text-xs text-primary">{errors.password.message}</p>}
              </div>
              <div>
                <label htmlFor="confirm" className="mb-2 block text-sm font-medium">Confirm password</label>
                <div className="relative">
                  <input id="confirm" type={showC?"text":"password"} autoComplete="new-password" className={`${field} pr-12`} placeholder="Repeat password" {...register("confirm")} />
                  <button type="button" onClick={()=>setShowC(s=>!s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-text-muted hover:text-text" aria-label={showC?"Hide password":"Show password"}>{showC?<EyeOff size={18}/>:<Eye size={18}/>}</button>
                </div>
                {errors.confirm && <p className="mt-2 text-xs text-primary">{errors.confirm.message}</p>}
              </div>
              <button type="submit" disabled={status==="loading"} className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white hover:bg-primary-deep disabled:opacity-60">
                {status==="loading"?<><Loader2 className="mr-2 h-4 w-4 animate-spin"/>Creating account...</>:"Create Veltrixtoken account"}
              </button>
            </form>
            )}
            <p className="mt-6 text-sm text-text-muted">Already a member? <Link href="/auth/login" className="font-semibold text-primary hover:underline">Sign in here</Link></p>
            <p className="mt-4 text-xs text-text-muted">By continuing, you confirm that your details are accurate.</p>
          </Card>
        </div>
      </section>
    </PageShell>
  );
}
