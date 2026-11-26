import type { Metadata } from "next";
import Link from "next/link";
import { WifiOff } from "lucide-react";

export const metadata: Metadata = { title: "Offline", description: "You are offline. Veltrixtoken will reconnect when your network is available." };

export default function OfflinePage() {
  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-6 py-16">
      <div className="max-w-md text-center">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-2xl bg-primary/10 text-primary"><WifiOff size={30} /></div>
        <h1 className="mt-6 font-display text-3xl font-semibold text-text">You&apos;re offline</h1>
        <p className="mt-3 text-sm leading-6 text-text-muted">Veltrixtoken can&apos;t reach the network right now. Check your connection and try again. Cached pages may still be available.</p>
        <Link href="/" className="mt-8 inline-flex rounded-full bg-primary px-6 py-3 text-sm font-semibold text-white hover:bg-primary-deep">Go to homepage</Link>
      </div>
    </main>
  );
}
