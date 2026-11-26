"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { contactSchema, type ContactInput } from "@/lib/validation";
import { Loader2, CheckCircle2, AlertCircle } from "lucide-react";

export function ContactForm({ defaultSubject = "" }: { defaultSubject?: string }) {
  const [status, setStatus] = useState<"idle"|"loading"|"success"|"error">("idle");
  const [serverMsg, setServerMsg] = useState("");
  const { register, handleSubmit, reset, formState: { errors } } = useForm<ContactInput>({
    resolver: zodResolver(contactSchema),
    defaultValues: { name: "", email: "", subject: defaultSubject, message: "" },
  });

  async function onSubmit(data: ContactInput) {
    setStatus("loading"); setServerMsg("");
    try {
      const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json();
      if (!res.ok || !json.ok) throw new Error(json.error || "Something went wrong");
      setStatus("success"); setServerMsg(json.message || "Message sent."); reset({ name: "", email: "", subject: "", message: "" });
    } catch (e: unknown) {
      setStatus("error"); setServerMsg(e instanceof Error ? e.message : "Unable to send message.");
    }
  }

  const field = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm text-text placeholder:text-text-muted/70 focus:border-primary/40 focus:outline-none focus:ring-2 focus:ring-primary/20";
  const label = "mb-2 block text-sm font-medium text-text";
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-5" noValidate>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <label htmlFor="name" className={label}>Full name</label>
          <input id="name" autoComplete="name" className={field} placeholder="Your name" {...register("name")} aria-invalid={!!errors.name} />
          {errors.name && <p className="mt-2 text-xs text-primary">{errors.name.message}</p>}
        </div>
        <div>
          <label htmlFor="email" className={label}>Email address</label>
          <input id="email" type="email" autoComplete="email" className={field} placeholder="you@example.com" {...register("email")} aria-invalid={!!errors.email} />
          {errors.email && <p className="mt-2 text-xs text-primary">{errors.email.message}</p>}
        </div>
      </div>
      <div>
        <label htmlFor="subject" className={label}>Subject</label>
        <input id="subject" className={field} placeholder="How can we help?" {...register("subject")} aria-invalid={!!errors.subject} />
        {errors.subject && <p className="mt-2 text-xs text-primary">{errors.subject.message}</p>}
      </div>
      <div>
        <label htmlFor="message" className={label}>Message</label>
        <textarea id="message" rows={6} className={field} placeholder="Tell us more about your request..." {...register("message")} aria-invalid={!!errors.message} />
        {errors.message && <p className="mt-2 text-xs text-primary">{errors.message.message}</p>}
      </div>
      <button type="submit" disabled={status==="loading"} className="inline-flex w-full items-center justify-center rounded-full bg-primary px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-primary-deep disabled:opacity-60 sm:w-auto">
        {status==="loading" ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" /> Sending...</> : "Send message"}
      </button>
      <div aria-live="polite" className="min-h-6 text-sm">
        {status==="success" && <p className="flex items-center gap-2 text-green-600 dark:text-green-400"><CheckCircle2 size={16} />{serverMsg}</p>}
        {status==="error" && <p className="flex items-center gap-2 text-primary"><AlertCircle size={16} />{serverMsg}</p>}
      </div>
    </form>
  );
}
