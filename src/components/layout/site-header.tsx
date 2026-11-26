"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu, X, Moon, Sun } from "lucide-react";
import { siteConfig } from "@/lib/site";
import { useTheme } from "./theme-provider";
import { cn } from "@/lib/utils";

export function SiteHeader() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const { theme, toggle, mounted } = useTheme();
  return (
    <header className="sticky top-0 z-50 border-b border-border/70 bg-background/85 backdrop-blur-xl">
      <div className="container-shell flex h-20 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3" aria-label="Veltrixtoken home">
          <div className="grid h-11 w-11 place-items-center rounded-2xl bg-gradient-to-br from-primary to-primary-deep text-white shadow-[0_10px_24px_rgba(181,18,27,0.3)]">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l7.5 4.33v11.34L12 22l-7.5-4.33V6.33L12 2Z" stroke="currentColor" strokeWidth="1.8"/><path d="M12 6v12M7.2 8.8 12 11.6l4.8-2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
          </div>
          <div>
            <div className="font-display text-lg font-semibold tracking-tight text-text">Veltrixtoken</div>
            <div className="text-xs text-text-muted">Digital wallet workspace</div>
          </div>
        </Link>
        <nav className="hidden items-center gap-1 lg:flex" aria-label="Primary">
          {siteConfig.nav.map((item) => {
            const active = pathname === item.href;
            return <Link key={item.href} href={item.href} className={cn("rounded-full px-4 py-2 text-sm font-medium transition", active ? "bg-primary/10 text-primary" : "text-text-muted hover:text-text hover:bg-surface-soft")}>{item.label}</Link>;
          })}
        </nav>
        <div className="hidden items-center gap-3 lg:flex">
          <button onClick={toggle} aria-label="Toggle theme" className="grid h-11 w-11 place-items-center rounded-full border border-border bg-surface text-text-muted hover:text-primary hover:border-primary/30 transition">
            {mounted && theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <Link href="/auth/login" className="rounded-full px-4 py-2 text-sm font-medium text-text-muted hover:text-primary">Sign in</Link>
          <Link href="/auth/register" className="rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-deep transition shadow-[0_10px_24px_rgba(181,18,27,0.25)]">Get started</Link>
        </div>
        <div className="flex items-center gap-2 lg:hidden">
          <button onClick={toggle} aria-label="Toggle theme" className="grid h-10 w-10 place-items-center rounded-full border border-border bg-surface text-text-muted">{mounted && theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}</button>
          <button onClick={() => setOpen((v) => !v)} aria-label="Toggle menu" aria-expanded={open} className="grid h-10 w-10 place-items-center rounded-full border border-border bg-surface text-text">{open ? <X size={20} /> : <Menu size={20} />}</button>
        </div>
      </div>
      {open && (
        <div className="border-t border-border bg-background lg:hidden">
          <nav className="container-shell flex flex-col py-4" aria-label="Mobile">
            {siteConfig.nav.map((item) => {
              const active = pathname === item.href;
              return <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={cn("rounded-xl px-4 py-3 text-sm font-medium", active ? "bg-primary/10 text-primary" : "text-text-muted hover:bg-surface-soft hover:text-text")}>{item.label}</Link>;
            })}
            <div className="mt-3 grid grid-cols-2 gap-3 px-1">
              <Link href="/auth/login" onClick={() => setOpen(false)} className="rounded-full border border-border px-4 py-3 text-center text-sm font-semibold text-text">Sign in</Link>
              <Link href="/auth/register" onClick={() => setOpen(false)} className="rounded-full bg-primary px-4 py-3 text-center text-sm font-semibold text-white">Get started</Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
