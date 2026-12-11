import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { UserShell } from "@/components/app/user-shell";
import { BrandLogo } from "@/components/app/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { readSettings } from "@/lib/server/data";

export const metadata: Metadata = {
  // Member screens depend on a signed-in browser session and should not appear in search results.
  robots: { index: false, follow: false },
};

export default async function UserLayout({ children }: { children: React.ReactNode }) {
  // Maintenance mode must be read per request, not once at build time.
  await connection();
  let maintenance = { mode: false, message: "" };
  try {
    const settings = await readSettings();
    maintenance = { mode: settings.maintenanceMode, message: settings.maintenanceMessage };
  } catch {
    // If the settings cannot be read, let the member screens show their own error.
  }

  if (maintenance.mode) {
    return (
      <div className="flex min-h-screen flex-col bg-background">
        <header className="border-b border-border/60 bg-background/85">
          <div className="mx-auto flex h-[4.25rem] w-full max-w-2xl items-center justify-between gap-3 px-4">
            <BrandLogo />
            <ThemeToggle />
          </div>
        </header>
        <main className="grid flex-1 place-items-center px-4 py-16">
          <div className="w-full max-w-lg rounded-3xl border border-border bg-surface p-8 text-center shadow-xl">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-secondary">Maintenance</p>
            <h1 className="mt-3 font-display text-3xl font-extrabold text-text">Wallet screens are paused</h1>
            <p className="mt-3 text-sm leading-6 text-text-muted">
              {maintenance.message || "We are making a change and will be back shortly. Your balance and history are safe."}
            </p>
            <Link
              href="/"
              className="mt-6 inline-flex items-center justify-center rounded-xl bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-primary-deep"
            >
              Back to the home page
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return <UserShell>{children}</UserShell>;
}
