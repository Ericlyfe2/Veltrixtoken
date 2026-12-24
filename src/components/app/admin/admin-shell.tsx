"use client";
import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, MotionConfig, motion } from "framer-motion";
import {
  Activity,
  ArrowLeftRight,
  BadgeDollarSign,
  BarChart3,
  Bell,
  BellRing,
  ChevronDown,
  CreditCard,
  Globe,
  HandCoins,
  HeartPulse,
  Layers,
  LayoutDashboard,
  LifeBuoy,
  LogOut,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  ScrollText,
  Search,
  Settings,
  ShieldCheck,
  Users,
  Wallet,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/app/brand";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { adminApi, adminLoginApi } from "@/lib/admin/api";
import type { AdminNotification } from "@/lib/admin/types";
import { formatDateTime } from "@/lib/wallet/format";
import { Loading, Modal, ToastProvider, button, buttonQuiet, input, useToast } from "./kit";
import { OverviewSection } from "./sections/overview-section";
import { MembersSection } from "./sections/members-section";
import { WalletSection } from "./sections/wallet-section";
import { RequestsSection } from "./sections/requests-section";
import { CommerceSection } from "./sections/commerce-section";
import { TransactionsSection } from "./sections/transactions-section";
import { ReportsSection } from "./sections/reports-section";
import { SupportSection } from "./sections/support-section";
import { ContentSection } from "./sections/content-section";
import { NotificationsSection } from "./sections/notifications-section";
import { AuditSection } from "./sections/audit-section";
import { AccessSection } from "./sections/access-section";
import { HealthSection } from "./sections/health-section";
import { SettingsSection } from "./sections/settings-section";
import { StagesSection } from "./sections/stages-section";
import "./admin.css";

const NAV = [
  { value: "overview", label: "Overview", icon: LayoutDashboard, group: "Operations" },
  { value: "members", label: "Users", icon: Users, group: "Operations" },
  { value: "stages", label: "Player stages", icon: Activity, group: "Operations" },
  { value: "wallet", label: "Wallet management", icon: Wallet, group: "Operations" },
  { value: "transactions", label: "Transactions", icon: ArrowLeftRight, group: "Operations" },
  { value: "deposits", label: "Deposits", icon: BadgeDollarSign, group: "Money" },
  { value: "withdrawals", label: "Withdrawals", icon: HandCoins, group: "Money" },
  { value: "packages", label: "Deposit packages", icon: Layers, group: "Money" },
  { value: "payments", label: "Payment settings", icon: CreditCard, group: "Money" },
  { value: "support", label: "Support tickets", icon: LifeBuoy, group: "Service" },
  { value: "content", label: "Website content", icon: Globe, group: "Service" },
  { value: "notifications", label: "Notifications", icon: BellRing, group: "Service" },
  { value: "reports", label: "Reports", icon: BarChart3, group: "Control" },
  { value: "audit", label: "Activity log", icon: ScrollText, group: "Control" },
  { value: "access", label: "Security and access", icon: ShieldCheck, group: "Control" },
  { value: "health", label: "System health", icon: HeartPulse, group: "Control" },
  { value: "settings", label: "General settings", icon: Settings, group: "Control" },
] as const;

export type Section = (typeof NAV)[number]["value"];

const GROUPS = [...new Set(NAV.map((n) => n.group))];
const isSection = (value: string | null): value is Section => NAV.some((n) => n.value === value);

/** The four places an administrator goes most, within thumb reach on a phone. */
const TABS: { value: Section; label: string; icon: typeof Users }[] = [
  { value: "overview", label: "Home", icon: LayoutDashboard },
  { value: "members", label: "Members", icon: Users },
  { value: "deposits", label: "Deposits", icon: BadgeDollarSign },
  { value: "withdrawals", label: "Withdraw", icon: HandCoins },
];

export function AdminShell() {
  return (
    <MotionConfig reducedMotion="user">
      <ToastProvider>
        <AdminShellInner />
      </ToastProvider>
    </MotionConfig>
  );
}

type Me = { id: string; username: string; phone: string; mustChangePassword: boolean };

function AdminShellInner() {
  const router = useRouter();
  const toast = useToast();
  const [state, setState] = useState<"loading" | "ready" | "signedout" | "error">("loading");
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<Me | null>(null);
  const [section, setSection] = useState<Section>("overview");
  const [target, setTarget] = useState<string | null>(null);
  const [navOpen, setNavOpen] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [panel, setPanel] = useState<"bell" | "menu" | "search" | null>(null);
  const [notifications, setNotifications] = useState<AdminNotification[]>([]);
  const [unread, setUnread] = useState(0);
  const [search, setSearch] = useState("");
  const [memberQuery, setMemberQuery] = useState("");
  const [passwordOpen, setPasswordOpen] = useState(false);

  const openSection = useCallback((value: Section, id?: string) => {
    setSection(value);
    setTarget(id ?? null);
    setNavOpen(false);
    setPanel(null);
    const url = new URL(window.location.href);
    url.searchParams.set("section", value);
    if (id) url.searchParams.set("member", id);
    else url.searchParams.delete("member");
    if (url.href !== window.location.href) window.history.pushState(null, "", url.toString());
    window.scrollTo({ top: 0 });
  }, []);

  // The address bar decides the section on first load and when Back is pressed.
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      const wanted = params.get("section");
      setSection(isSection(wanted) ? wanted : "overview");
      setTarget(params.get("member"));
    };
    void Promise.resolve().then(() => {
      read();
      setCollapsed(localStorage.getItem("vt-admin-collapsed") === "1");
    });
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);

  const loadSession = useCallback(async () => {
    const result = await adminLoginApi.session();
    if (result.ok) {
      setMe(result.value);
      setState("ready");
      return;
    }
    if ([401, 404, 409].includes(result.status ?? 0)) {
      setState("signedout");
      router.replace("/admin/login");
      return;
    }
    setError(result.error);
    setState("error");
  }, [router]);

  useEffect(() => {
    void Promise.resolve().then(loadSession);
  }, [loadSession]);

  // Any admin request that finds the session gone sends us back to sign in.
  useEffect(() => {
    const expired = () => router.replace("/admin/login");
    window.addEventListener("vt-admin-expired", expired);
    return () => window.removeEventListener("vt-admin-expired", expired);
  }, [router]);

  const loadNotifications = useCallback(async () => {
    const result = await adminApi.notifications();
    if (result.ok) {
      setNotifications(result.value.rows);
      setUnread(result.value.unread);
    }
  }, []);

  const usable = state === "ready" && me !== null && !me.mustChangePassword;

  useEffect(() => {
    if (!usable) return;
    void Promise.resolve().then(loadNotifications);
    const timer = setInterval(() => void loadNotifications(), 60_000);
    return () => clearInterval(timer);
  }, [usable, loadNotifications]);

  useEffect(() => {
    if (!panel && !navOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setPanel(null);
      setNavOpen(false);
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [panel, navOpen]);

  async function signOut() {
    const result = await adminLoginApi.logout();
    if (!result.ok && result.status !== 401) {
      toast.push("error", result.error);
      return;
    }
    router.replace("/admin/login");
  }

  function openNotification(n: AdminNotification) {
    if (!n.readAt) void adminApi.markRead(n.id).then(loadNotifications);
    const link = new URL(n.link || "/admin", window.location.origin);
    const wanted = link.searchParams.get("section");
    if (isSection(wanted)) openSection(wanted, link.searchParams.get("member") ?? undefined);
    setPanel(null);
  }

  function submitSearch(e: React.FormEvent) {
    e.preventDefault();
    const next = search.trim();
    if (!next) return;
    setMemberQuery(next);
    setSearch("");
    openSection("members");
  }

  function toggleCollapsed() {
    setCollapsed((v) => {
      localStorage.setItem("vt-admin-collapsed", v ? "0" : "1");
      return !v;
    });
  }

  if (state === "loading" || state === "signedout") {
    return (
      <div className="grid min-h-screen place-items-center bg-background">
        <div role="status" className="flex flex-col items-center gap-4">
          <motion.span
            aria-hidden="true"
            className="grid h-16 w-16 place-items-center rounded-2xl bg-primary text-white shadow-[0_0_50px_var(--primary)]"
            animate={{ scale: [1, 1.12, 1], rotate: [0, 8, -8, 0] }}
            transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
          >
            <ShieldCheck size={30} />
          </motion.span>
          <p className="text-sm text-text-muted">Opening the admin console…</p>
        </div>
      </div>
    );
  }

  if (state === "error" || !me) {
    return (
      <div className="grid min-h-screen place-items-center bg-background px-6 text-center">
        <div>
          <p className="font-display text-2xl font-extrabold text-text">The admin console could not load.</p>
          <p className="mt-2 text-sm text-text-muted">{error}</p>
          <button type="button" onClick={() => void loadSession()} className={cn(button, "mt-4")}>
            Try again
          </button>
        </div>
      </div>
    );
  }

  const title = NAV.find((n) => n.value === section)?.label ?? "Overview";

  const sidebar = (compact: boolean, id: string) => (
    <>
      <div className={cn("flex h-16 shrink-0 items-center border-b border-border", compact ? "justify-center px-2" : "justify-between px-4")}>
        {compact ? (
          <span aria-label="Veltrixtoken admin" className="grid h-10 w-10 place-items-center rounded-xl bg-primary font-display text-lg font-extrabold text-white">V</span>
        ) : (
          <BrandLogo subtitle="Super admin" />
        )}
        {id === "drawer" ? (
          <button type="button" onClick={() => setNavOpen(false)} className="grid h-10 w-10 place-items-center rounded-lg border border-border text-text-muted" aria-label="Close navigation">
            <X size={16} aria-hidden="true" />
          </button>
        ) : null}
      </div>
      <nav aria-label="Admin sections" className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
        {GROUPS.map((group) => (
          <div key={group} className="mb-4">
            {compact ? (
              <span aria-hidden="true" className="mx-auto mb-2 block h-px w-6 bg-border" />
            ) : (
              <p className="px-2 pb-1 text-[0.62rem] font-bold uppercase tracking-[0.18em] text-text-muted">{group}</p>
            )}
            <ul className="space-y-0.5">
              {NAV.filter((n) => n.group === group).map((item) => {
                const active = section === item.value;
                return (
                  <li key={item.value}>
                    <button
                      type="button"
                      onClick={() => openSection(item.value)}
                      aria-current={active ? "page" : undefined}
                      aria-label={compact ? item.label : undefined}
                      title={compact ? item.label : undefined}
                      className={cn(
                        "group relative flex w-full items-center gap-2.5 rounded-xl px-2.5 py-2 text-sm font-semibold transition-colors",
                        compact && "justify-center py-2.5",
                        active ? "text-white" : "text-text-muted hover:bg-surface-soft hover:text-text",
                      )}
                    >
                      {active ? (
                        <motion.span
                          layoutId={`nav-${id}`}
                          className="absolute inset-0 rounded-xl bg-gradient-to-r from-primary to-primary-accent shadow-[0_8px_20px_-8px_var(--primary)]"
                          transition={{ type: "spring", stiffness: 420, damping: 34 }}
                        />
                      ) : null}
                      <item.icon size={17} aria-hidden="true" className="relative shrink-0 transition-transform duration-200 group-hover:scale-125" />
                      {compact ? null : <span className="relative truncate">{item.label}</span>}
                      {item.value === "notifications" && unread > 0 ? (
                        <span className={cn("relative rounded-full px-1.5 text-[0.62rem] font-bold", active ? "bg-white text-primary" : "bg-primary text-white", compact ? "absolute right-1 top-0.5" : "ml-auto")}>
                          {unread > 99 ? "99+" : unread}
                        </span>
                      ) : null}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border p-3">
        {compact ? null : (
          <Link href="/" className="text-xs text-text-muted hover:text-text">
            Back to the website
          </Link>
        )}
        {id === "side" ? (
          <button type="button" onClick={toggleCollapsed} aria-label={compact ? "Expand sidebar" : "Collapse sidebar"} className={cn("grid h-9 w-9 place-items-center rounded-lg border border-border text-text-muted hover:text-text", compact && "mx-auto")}>
            {compact ? <PanelLeftOpen size={16} aria-hidden="true" /> : <PanelLeftClose size={16} aria-hidden="true" />}
          </button>
        ) : null}
      </div>
    </>
  );

  const searchForm = (extra: string, id: string) => (
    <form className={cn("relative", extra)} onSubmit={submitSearch} role="search">
      <Search size={15} aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-text-muted" />
      <input id={id} value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members…" aria-label="Search members" className={cn(input, "py-2 pl-9")} />
    </form>
  );

  return (
    <div className="relative min-h-screen bg-background">
      <div aria-hidden="true" className="vt-aurora" />
      <a href="#admin-main" className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-[80] focus:rounded-lg focus:bg-primary focus:px-3 focus:py-2 focus:text-sm focus:font-bold focus:text-white">
        Skip to content
      </a>

      <aside className={cn("fixed inset-y-0 left-0 z-40 hidden flex-col border-r border-border bg-surface/85 backdrop-blur-xl transition-[width] duration-300 lg:flex", collapsed ? "w-[4.75rem]" : "w-64")}>
        {sidebar(collapsed, "side")}
      </aside>

      <AnimatePresence>
        {navOpen ? (
          <>
            <motion.button
              key="shade"
              type="button"
              tabIndex={-1}
              aria-label="Close navigation"
              onClick={() => setNavOpen(false)}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
            />
            <motion.aside
              key="drawer"
              initial={{ x: "-105%" }}
              animate={{ x: 0 }}
              exit={{ x: "-105%" }}
              transition={{ type: "spring", stiffness: 360, damping: 36 }}
              className="fixed inset-y-0 left-0 z-50 flex w-[min(18rem,85vw)] flex-col rounded-r-3xl border-r border-border bg-surface shadow-2xl lg:hidden"
            >
              {sidebar(false, "drawer")}
            </motion.aside>
          </>
        ) : null}
      </AnimatePresence>

      <div className={cn("relative z-10 transition-[padding] duration-300", collapsed ? "lg:pl-[4.75rem]" : "lg:pl-64")}>
        <header className="sticky top-0 z-30 border-b border-border/70 bg-background/80 backdrop-blur-xl">
          <div className="flex h-16 items-center gap-2 px-3 sm:px-5">
            <button type="button" onClick={() => setNavOpen(true)} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-surface text-text-muted lg:hidden" aria-label="Open navigation">
              <Menu size={18} aria-hidden="true" />
            </button>
            <p className="min-w-0 truncate text-sm font-bold text-text">{title}</p>

            {searchForm("ml-auto hidden w-64 md:block", "search-top")}

            <div className="ml-auto flex shrink-0 items-center gap-1.5 md:ml-2">
              <button
                type="button"
                onClick={() => setPanel(panel === "search" ? null : "search")}
                aria-label="Search"
                aria-expanded={panel === "search"}
                className="grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-text-muted md:hidden"
              >
                <Search size={17} aria-hidden="true" />
              </button>
              <ThemeToggle className="h-10 w-10" />
              <div className="sm:relative">
                <button
                  type="button"
                  onClick={() => {
                    setPanel(panel === "bell" ? null : "bell");
                    if (usable) void loadNotifications();
                  }}
                  aria-label={`Notifications${unread ? `, ${unread} unread` : ""}`}
                  aria-expanded={panel === "bell"}
                  className="relative grid h-10 w-10 place-items-center rounded-xl border border-border bg-surface text-text-muted hover:text-text"
                >
                  <Bell size={17} aria-hidden="true" className={unread ? "vt-ring" : undefined} />
                  {unread > 0 ? (
                    <span className="vt-ping absolute -right-1 -top-1 isolate grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 text-[0.6rem] font-bold text-white">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  ) : null}
                </button>
                <Dropdown open={panel === "bell"} className="inset-x-3 sm:inset-x-auto sm:right-0 sm:w-80">
                  <div className="flex items-center justify-between border-b border-border px-3 py-2">
                    <p className="text-xs font-bold text-text">Notifications</p>
                    <button
                      type="button"
                      className="text-xs font-semibold text-primary"
                      onClick={async () => {
                        const r = await adminApi.markRead();
                        if (r.ok) await loadNotifications();
                        else toast.push("error", r.error);
                      }}
                    >
                      Mark all read
                    </button>
                  </div>
                  <ul className="max-h-[55vh] overflow-y-auto">
                    {notifications.length === 0 ? <li className="px-3 py-6 text-center text-xs text-text-muted">Nothing yet.</li> : null}
                    {notifications.slice(0, 8).map((n) => (
                      <li key={n.id} className={cn("border-b border-border/60", !n.readAt && "bg-primary/10")}>
                        <button type="button" className="w-full px-3 py-2.5 text-left transition hover:bg-surface-soft" onClick={() => openNotification(n)}>
                          <p className="text-xs font-bold text-text">{n.title}</p>
                          <p className="text-xs text-text-muted">{n.body}</p>
                          <p className="mt-0.5 text-[0.65rem] text-text-muted">{formatDateTime(n.createdAt)}</p>
                        </button>
                      </li>
                    ))}
                  </ul>
                  <button type="button" onClick={() => openSection("notifications")} className="w-full px-3 py-2.5 text-xs font-bold text-primary">
                    See all notifications
                  </button>
                </Dropdown>
              </div>

              <div className="relative">
                <button
                  type="button"
                  onClick={() => setPanel(panel === "menu" ? null : "menu")}
                  aria-expanded={panel === "menu"}
                  aria-label="Account menu"
                  className="flex h-10 items-center gap-1 rounded-xl border border-border bg-surface px-1.5 text-text-muted hover:text-text"
                >
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-gradient-to-br from-primary to-primary-accent text-xs font-bold text-white">
                    {me.username.slice(0, 1).toUpperCase()}
                  </span>
                  <motion.span animate={{ rotate: panel === "menu" ? 180 : 0 }} className="hidden sm:block">
                    <ChevronDown size={14} aria-hidden="true" />
                  </motion.span>
                </button>
                <Dropdown open={panel === "menu"} className="right-0 w-56 p-2">
                  <div className="px-2 py-1.5">
                    <p className="text-sm font-bold text-text">{me.username}</p>
                    <p className="text-xs text-text-muted">{me.phone}</p>
                  </div>
                  <button type="button" onClick={() => { setPasswordOpen(true); setPanel(null); }} className="mt-1 w-full rounded-lg px-2 py-2 text-left text-sm text-text hover:bg-surface-soft">
                    Change password
                  </button>
                  <button type="button" onClick={() => openSection("access")} className="w-full rounded-lg px-2 py-2 text-left text-sm text-text hover:bg-surface-soft">
                    Security and access
                  </button>
                  <button type="button" onClick={() => void signOut()} className="flex w-full items-center gap-2 rounded-lg px-2 py-2 text-left text-sm text-red-500 hover:bg-red-500/10">
                    <LogOut size={14} aria-hidden="true" /> Sign out
                  </button>
                </Dropdown>
              </div>
            </div>
          </div>
          <AnimatePresence>
            {panel === "search" ? (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden md:hidden">
                <div className="px-3 pb-3 pt-1">{searchForm("", "search-phone")}</div>
              </motion.div>
            ) : null}
          </AnimatePresence>
        </header>

        {panel === "bell" || panel === "menu" ? (
          <button type="button" tabIndex={-1} aria-label="Close menu" onClick={() => setPanel(null)} className="fixed inset-0 z-20 cursor-default" />
        ) : null}

        <main id="admin-main" className="mx-auto w-full max-w-[100rem] space-y-4 px-3 pb-28 pt-4 sm:px-6 sm:pt-6 lg:pb-10">
          <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-text-muted">
            <button type="button" onClick={() => openSection("overview")} className="hover:text-text">Admin</button>
            <span aria-hidden="true">/</span>
            <span className="font-semibold text-text">{title}</span>
          </nav>
          {usable ? (
            <AnimatePresence mode="wait" initial={false}>
              <motion.div
                key={section}
                initial={{ opacity: 0, y: 22, filter: "blur(6px)" }}
                animate={{ opacity: 1, y: 0, filter: "blur(0px)", transitionEnd: { filter: "none" } }}
                exit={{ opacity: 0, y: -14, transition: { duration: 0.15 } }}
                transition={{ duration: 0.35, ease: [0.22, 1, 0.36, 1] }}
              >
                {section === "overview" ? <OverviewSection onOpen={openSection} /> : null}
                {section === "members" ? <MembersSection initialMember={target} initialQuery={memberQuery} onOpenWallet={(id) => openSection("wallet", id)} /> : null}
                {section === "stages" ? <StagesSection /> : null}
                {section === "wallet" ? <WalletSection initialMember={target} /> : null}
                {section === "transactions" ? <TransactionsSection onOpenMember={(id) => openSection("members", id)} /> : null}
                {section === "deposits" ? <RequestsSection key="deposit" type="deposit" /> : null}
                {section === "withdrawals" ? <RequestsSection key="withdrawal" type="withdrawal" /> : null}
                {section === "packages" ? <CommerceSection view="packages" /> : null}
                {section === "payments" ? <CommerceSection view="payments" /> : null}
                {section === "support" ? <SupportSection /> : null}
                {section === "content" ? <ContentSection /> : null}
                {section === "notifications" ? <NotificationsSection onOpen={openNotification} onChanged={loadNotifications} /> : null}
                {section === "reports" ? <ReportsSection /> : null}
                {section === "audit" ? <AuditSection /> : null}
                {section === "access" ? <AccessSection onChangePassword={() => setPasswordOpen(true)} /> : null}
                {section === "health" ? <HealthSection /> : null}
                {section === "settings" ? <SettingsSection onOpen={openSection} /> : null}
              </motion.div>
            </AnimatePresence>
          ) : (
            <Loading label="Waiting for the new password…" />
          )}
        </main>
      </div>

      <motion.nav
        aria-label="Quick navigation"
        initial={{ y: 90 }}
        animate={{ y: 0 }}
        transition={{ type: "spring", stiffness: 260, damping: 26, delay: 0.1 }}
        className="fixed inset-x-3 bottom-[calc(0.75rem+env(safe-area-inset-bottom))] z-30 mx-auto grid max-w-md grid-cols-5 rounded-2xl border border-border bg-surface/90 p-1.5 shadow-[0_18px_40px_-12px_rgba(0,0,0,0.5)] backdrop-blur-xl lg:hidden"
      >
        {TABS.map((tab) => {
          const active = section === tab.value;
          return (
            <motion.button
              key={tab.value}
              type="button"
              whileTap={{ scale: 0.88 }}
              onClick={() => openSection(tab.value)}
              aria-current={active ? "page" : undefined}
              className={cn("relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[0.62rem] font-bold", active ? "text-white" : "text-text-muted")}
            >
              {active ? <motion.span layoutId="tab-pill" className="absolute inset-0 rounded-xl bg-gradient-to-br from-primary to-primary-accent" transition={{ type: "spring", stiffness: 420, damping: 32 }} /> : null}
              <tab.icon size={18} aria-hidden="true" className="relative" />
              <span className="relative">{tab.label}</span>
            </motion.button>
          );
        })}
        <motion.button
          type="button"
          whileTap={{ scale: 0.88 }}
          onClick={() => setNavOpen(true)}
          className={cn("relative flex flex-col items-center gap-0.5 rounded-xl py-1.5 text-[0.62rem] font-bold", TABS.some((t) => t.value === section) ? "text-text-muted" : "text-primary")}
        >
          <Activity size={18} aria-hidden="true" />
          <span>More</span>
        </motion.button>
      </motion.nav>

      {passwordOpen || me.mustChangePassword ? (
        <PasswordDialog
          required={me.mustChangePassword}
          onClose={() => setPasswordOpen(false)}
          onSignOut={() => void signOut()}
          onDone={async () => {
            setPasswordOpen(false);
            toast.push("success", "Password changed.");
            await loadSession();
          }}
        />
      ) : null}
    </div>
  );
}

function Dropdown({ open, className, children }: { open: boolean; className?: string; children: React.ReactNode }) {
  return (
    <AnimatePresence>
      {open ? (
        <motion.div
          initial={{ opacity: 0, y: -10, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.96 }}
          transition={{ duration: 0.18 }}
          className={cn("absolute top-14 z-40 origin-top-right overflow-hidden rounded-2xl border border-border bg-surface shadow-2xl sm:top-12", className)}
        >
          {children}
        </motion.div>
      ) : null}
    </AnimatePresence>
  );
}

function PasswordDialog({ onClose, onDone, onSignOut, required }: { onClose: () => void; onDone: () => Promise<void>; onSignOut: () => void; required: boolean }) {
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (next.length < 10) return setError("Use at least 10 characters.");
    if (next !== confirm) return setError("The two new passwords are not the same.");
    setBusy(true);
    const result = await adminLoginApi.changePassword(current, next);
    setBusy(false);
    if (!result.ok) return setError(result.error);
    await onDone();
  }

  const type = show ? "text" : "password";

  return (
    <Modal title={required ? "Set a new password to continue" : "Change password"} onClose={required || busy ? undefined : onClose}>
      <form onSubmit={save} className="space-y-3">
        {required ? <p className="text-xs text-text-muted">This account still uses the first password from setup. Choose your own before using the console.</p> : null}
        <div>
          <label htmlFor="cur" className="mb-1 block text-xs font-semibold text-text">Current password</label>
          <input id="cur" type={type} value={current} onChange={(e) => setCurrent(e.target.value)} className={input} autoComplete="current-password" />
        </div>
        <div>
          <label htmlFor="next" className="mb-1 block text-xs font-semibold text-text">New password</label>
          <input id="next" type={type} value={next} onChange={(e) => setNext(e.target.value)} className={input} autoComplete="new-password" />
        </div>
        <div>
          <label htmlFor="again" className="mb-1 block text-xs font-semibold text-text">New password again</label>
          <input id="again" type={type} value={confirm} onChange={(e) => setConfirm(e.target.value)} className={input} autoComplete="new-password" />
        </div>
        <label className="flex items-center gap-2 text-xs text-text-muted">
          <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)} /> Show passwords
        </label>
        {error ? <p role="alert" className="text-xs font-semibold text-red-500">{error}</p> : null}
        <div className="grid grid-cols-2 gap-3 pt-2">
          <button type="submit" disabled={busy} className={button}>{busy ? "Saving…" : "Save password"}</button>
          <button type="button" onClick={required ? onSignOut : onClose} className={buttonQuiet}>{required ? "Sign out" : "Cancel"}</button>
        </div>
      </form>
    </Modal>
  );
}
