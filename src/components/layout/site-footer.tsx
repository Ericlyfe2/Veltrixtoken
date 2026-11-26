import Link from "next/link";
import { siteConfig } from "@/lib/site";

export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-surface-muted">
      <div className="container-shell grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div className="lg:col-span-1">
          <div className="flex items-center gap-3">
            <div className="grid h-10 w-10 place-items-center rounded-xl bg-gradient-to-br from-primary to-primary-deep text-white">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M12 2l7.5 4.33v11.34L12 22l-7.5-4.33V6.33L12 2Z" stroke="currentColor" strokeWidth="1.8"/><path d="M12 6v12M7.2 8.8 12 11.6l4.8-2.8" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round"/></svg>
            </div>
            <div className="font-display text-lg font-semibold">Veltrixtoken</div>
          </div>
          <p className="mt-4 max-w-sm text-sm leading-6 text-text-muted">A premium digital wallet workspace designed for clarity, secure access, and confident everyday activity.</p>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Product</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li><Link href="/wallet" className="hover:text-primary">Wallet dashboard</Link></li>
            <li><Link href="/transactions" className="hover:text-primary">Transactions</Link></li>
            <li><Link href="/about" className="hover:text-primary">About</Link></li>
            <li><Link href="/services" className="hover:text-primary">Services</Link></li>
            <li><Link href="/pricing" className="hover:text-primary">Pricing</Link></li>
            <li><Link href="/faq" className="hover:text-primary">FAQ</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Account</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li><Link href="/auth/login" className="hover:text-primary">Sign in</Link></li>
            <li><Link href="/auth/register" className="hover:text-primary">Create account</Link></li>
            <li><Link href="/contact" className="hover:text-primary">Contact support</Link></li>
          </ul>
        </div>
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-[0.16em] text-text">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-text-muted">
            <li>{siteConfig.email}</li>
            <li>Mon�Fri, 9:00�18:00 UTC</li>
            <li>Secure member support</li>
          </ul>
        </div>
      </div>
      <div className="border-t border-border">
        <div className="container-shell flex flex-col gap-2 py-5 text-sm text-text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>� {new Date().getFullYear()} Veltrixtoken. All rights reserved.</p>
          <p>Built as an original product experience inspired by modern wallet interfaces.</p>
        </div>
      </div>
    </footer>
  );
}
