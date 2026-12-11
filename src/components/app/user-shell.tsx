"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { ArrowDownToLine, ArrowLeftRight, ArrowUpFromLine, Bell, Home, LogOut, MessageCircle } from "lucide-react";
import { BrandLogo, LogoMark } from "@/components/app/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { authClient } from "@/lib/auth/client";
import { api } from "@/lib/api/client";
import { cn } from "@/lib/utils";
import { formatDateTime, formatMoney } from "@/lib/wallet/format";
import type { AppData, Member, WalletRequest } from "@/lib/wallet/types";

interface UserContextValue {
  data: AppData;
  member: Member;
  /** Reloads the member data from the server. */
  refresh: () => Promise<void>;
}
const UserContext = createContext<UserContextValue | null>(null);

/** The signed-in member and their data. Only usable inside the member screens. */
export function useUser(): UserContextValue {
  const ctx = useContext(UserContext);
  if (!ctx) throw new Error("useUser must be used inside UserShell");
  return ctx;
}

const tabs = [
  { href: "/user/home", label: "Home", icon: Home },
  { href: "/user/deposit", label: "Deposit", icon: ArrowDownToLine },
  { href: "/user/withdraw", label: "Withdraw", icon: ArrowUpFromLine },
  { href: "/user/activity", label: "Activity", icon: ArrowLeftRight },
  { href: "/user/support", label: "Support", icon: MessageCircle },
];

export function UserShell({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [data, setData] = useState<AppData | null>(null);
  const [state, setState] = useState<"loading" | "ready" | "signedout">("loading");

  const load = useCallback(async () => {
    const result = await api.me();
    if (result.ok) {
      setData(result.value);
      setState("ready");
      return;
    }
    if (result.status === 401 || result.status === 409) {
      setState("signedout");
      return;
    }
    setState("signedout");
  }, []);

  useEffect(() => {
    let alive = true;
    api.me().then((result) => {
      if (!alive) return;
      if (result.ok) {
        setData(result.value);
        setState("ready");
      } else {
        setState("signedout");
      }
    });
    return () => {
      alive = false;
    };
  }, [pathname]);

  useEffect(() => {
    if (state === "signedout") router.replace("/auth/login");
  }, [state, router]);

  if (state !== "ready" || !data) {
    return (
      <div className="grid min-h-screen place-items-center bg-background" role="status" aria-live="polite">
        <div className="flex flex-col items-center gap-4 text-sm text-text-muted">
          <LogoMark size={56} className="animate-pulse" />
          {state === "signedout" ? "Taking you to sign in…" : "Loading your wallet…"}
        </div>
      </div>
    );
  }

  const { member } = data;
  const whatsapp = data.settings.whatsappNumber;

  async function signOutNow() {
    try {
      await authClient.signOut();
    } catch {
      /* the local redirect below still clears the screen */
    }
    router.replace("/");
  }

  return (
    <UserContext.Provider value={{ data, member, refresh: load }}>
      <div className="relative min-h-screen bg-background">
        <div aria-hidden="true" className="pointer-events-none absolute left-1/2 top-0 h-80 w-80 -translate-x-1/2 rounded-full bg-primary/15 blur-[100px]" />
        <header className="sticky top-0 z-30 border-b border-border/60 bg-background/85 backdrop-blur-xl">
          <div className="mx-auto flex h-[4.25rem] w-full max-w-2xl items-center justify-between gap-3 px-4">
            <BrandLogo href="/user/home" />
            <div className="flex items-center gap-2">
              <ThemeToggle />
              <NotificationBell data={data} member={member} refresh={load} />
              <button
                type="button"
                aria-label="Sign out"
                onClick={signOutNow}
                className="grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-muted transition hover:border-primary/40 hover:text-primary"
              >
                <LogOut size={18} aria-hidden="true" />
              </button>
            </div>
          </div>
        </header>

        {data.settings.announcement ? (
          <div className="relative mx-auto w-full max-w-2xl px-4 pt-4">
            <p role="status" className="rounded-2xl border border-primary/30 bg-primary/10 px-4 py-3 text-sm font-medium text-text">
              {data.settings.announcement}
            </p>
          </div>
        ) : null}

        <main className="relative mx-auto w-full max-w-2xl space-y-4 px-4 pb-36 pt-5">{children}</main>

        {whatsapp ? (
          <a
            href={`https://wa.me/${whatsapp}`}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Chat with support on WhatsApp"
            className="fixed bottom-28 right-4 z-40 grid h-14 w-14 place-items-center rounded-full bg-[#25D366] text-white shadow-[0_10px_28px_rgba(37,211,102,0.45)] transition hover:scale-105 sm:right-[max(1rem,calc(50%-19rem))]"
          >
            <MessageCircle size={26} aria-hidden="true" />
          </a>
        ) : null}

        <nav aria-label="Member menu" className="fixed inset-x-0 bottom-3 z-30 px-3">
          <ul className="mx-auto flex w-full max-w-2xl items-center justify-between gap-1 rounded-3xl border border-border bg-surface/95 p-2 shadow-[0_18px_50px_rgba(0,0,0,0.35)] backdrop-blur-xl">
            {tabs.map(({ href, label, icon: Icon }) => {
              const active = pathname === href;
              return (
                <li key={href} className="flex-1">
                  <Link
                    href={href}
                    aria-current={active ? "page" : undefined}
                    className={cn(
                      "flex flex-col items-center gap-1 rounded-2xl px-1 py-2.5 text-[0.68rem] font-semibold transition",
                      active ? "bg-primary/25 text-text" : "text-text-muted hover:text-text",
                    )}
                  >
                    <Icon size={20} aria-hidden="true" className={active ? "text-secondary" : undefined} />
                    {label}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>
      </div>
    </UserContext.Provider>
  );
}

function NotificationBell({ data, member, refresh }: { data: AppData; member: Member; refresh: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [newIds, setNewIds] = useState<string[]>([]);
  const box = useRef<HTMLDivElement>(null);

  const updates: WalletRequest[] = data.requests
    .filter((r) => r.decidedAt)
    .sort((a, b) => (b.decidedAt ?? "").localeCompare(a.decidedAt ?? ""))
    .slice(0, 6);
  const unread = updates.filter((r) => !member.notifReadAt || (r.decidedAt ?? "") > member.notifReadAt);

  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (box.current && !box.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  function toggle() {
    if (!open) {
      setNewIds(unread.map((r) => r.id));
      if (unread.length) {
        void api.markNotificationsRead().then((result) => {
          if (result.ok) void refresh();
        });
      }
    }
    setOpen(!open);
  }

  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={toggle}
        aria-label={unread.length ? `Notifications, ${unread.length} new` : "Notifications"}
        aria-expanded={open}
        className="relative grid h-11 w-11 place-items-center rounded-xl border border-border bg-surface text-text-muted transition hover:border-primary/40 hover:text-primary"
      >
        <Bell size={18} aria-hidden="true" />
        {unread.length ? <span className="absolute right-2.5 top-2.5 h-2.5 w-2.5 rounded-full bg-secondary ring-2 ring-surface" /> : null}
      </button>
      {open ? (
        <div role="region" aria-label="Recent updates" className="absolute right-0 top-14 z-50 w-72 rounded-2xl border border-border bg-surface p-3 shadow-2xl">
          <p className="px-2 pb-2 text-xs font-bold uppercase tracking-widest text-text-muted">Recent updates</p>
          {updates.length === 0 ? (
            <p className="px-2 py-4 text-sm text-text-muted">Nothing yet. You will see approvals and rejections here.</p>
          ) : (
            <ul className="space-y-1">
              {updates.map((r) => (
                <li key={r.id} className="rounded-xl px-2 py-2 text-sm">
                  <p className="font-semibold text-text">
                    {r.type === "deposit" ? "Deposit" : "Withdrawal"} {r.status === "approved" ? "approved" : "rejected"}
                    {newIds.includes(r.id) ? <span className="ml-2 rounded-full bg-primary/20 px-2 py-0.5 text-[0.65rem] font-bold text-secondary">New</span> : null}
                  </p>
                  <p className="text-xs text-text-muted">
                    {formatMoney(r.amount)} · {r.ref}
                  </p>
                  <p className="text-xs text-text-muted">{r.decidedAt ? formatDateTime(r.decidedAt) : ""}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </div>
  );
}
