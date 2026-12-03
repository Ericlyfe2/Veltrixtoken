import {
  Gauge,
  History,
  LifeBuoy,
  LockKeyhole,
  ShieldCheck,
  type LucideIcon,
} from "lucide-react";
import { siteConfig } from "@/lib/site";

export const NAV_ITEMS = siteConfig.nav;

export const TRUST_ITEMS: { icon: LucideIcon; label: string }[] = [
  { icon: ShieldCheck, label: "Simple account screens" },
  { icon: History, label: "Clear request history" },
  { icon: LifeBuoy, label: "Support in one place" },
];

type MetricKey = "volume" | "wallets" | "settlement" | "reliability";

export type MetricDefinition = {
  key: MetricKey;
  label: string;
  showsPeriod?: boolean;
  prefix: string;
  suffix: string;
  decimals: number;
};

export const METRICS: MetricDefinition[] = [
  { key: "volume", label: "Volume cleared", showsPeriod: true, prefix: "$", suffix: "M+", decimals: 1 },
  { key: "wallets", label: "Active wallets", prefix: "", suffix: "+", decimals: 0 },
  { key: "settlement", label: "Instant settlement", prefix: "<", suffix: "s", decimals: 1 },
  { key: "reliability", label: "Network reliability", prefix: "", suffix: "%", decimals: 2 },
];

type Snapshot = {
  short: string;
  label: string;
  /** `trend` holds bar heights in percent. */
  metrics: Record<MetricKey, { value: number; detail: string; trend: number[] }>;
};

// Made-up figures for the demo. The section must keep its "Illustrative demo data" label.
export const SNAPSHOTS: Snapshot[] = [
  {
    short: "30d",
    label: "Last 30 days",
    metrics: {
      volume: { value: 42.8, detail: "+28.4% vs last period", trend: [35, 42, 48, 55, 61, 70, 82, 95] },
      wallets: { value: 184200, detail: "Cross-jurisdiction holders", trend: [52, 56, 60, 66, 70, 78, 84, 90] },
      settlement: { value: 1.2, detail: "Zero mempool bottlenecks", trend: [70, 64, 68, 55, 58, 46, 50, 40] },
      reliability: { value: 99.99, detail: "Sample figure", trend: [92, 94, 90, 96, 95, 98, 97, 99] },
    },
  },
  {
    short: "7d",
    label: "Last 7 days",
    metrics: {
      volume: { value: 11.6, detail: "+6.1% vs last period", trend: [60, 45, 72, 50, 66, 80, 58, 74] },
      wallets: { value: 97450, detail: "Seen this week", trend: [48, 62, 55, 70, 64, 75, 40, 36] },
      settlement: { value: 0.9, detail: "Quiet network week", trend: [50, 44, 48, 38, 42, 34, 36, 30] },
      reliability: { value: 99.97, detail: "Sample figure", trend: [96, 98, 97, 84, 95, 98, 99, 97] },
    },
  },
  {
    short: "24h",
    label: "Last 24 hours",
    metrics: {
      volume: { value: 1.9, detail: "+2.3% vs yesterday", trend: [22, 18, 30, 52, 76, 88, 64, 41] },
      wallets: { value: 31870, detail: "Seen today", trend: [25, 20, 38, 62, 80, 86, 70, 48] },
      settlement: { value: 1.4, detail: "Busier than usual", trend: [40, 46, 58, 72, 84, 76, 66, 60] },
      reliability: { value: 100, detail: "Sample figure", trend: [100, 100, 100, 100, 100, 100, 100, 100] },
    },
  },
  {
    short: "90d",
    label: "Last 90 days",
    metrics: {
      volume: { value: 118.3, detail: "+41.7% vs last period", trend: [20, 28, 33, 45, 52, 68, 79, 98] },
      wallets: { value: 246900, detail: "Seen this quarter", trend: [30, 38, 44, 53, 63, 72, 85, 96] },
      settlement: { value: 1.3, detail: "Quarter-long sample", trend: [82, 76, 70, 72, 60, 56, 52, 48] },
      reliability: { value: 99.95, detail: "Sample figure", trend: [90, 93, 88, 95, 92, 96, 94, 97] },
    },
  },
];

export const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: ShieldCheck,
    title: "Intentional actions",
    body: "Clear steps and demo labels make it plain what each action does.",
  },
  {
    icon: History,
    title: "Clear activity history",
    body: "Requests and updates are organized in a clean timeline so users always know what happened and when.",
  },
  {
    icon: Gauge,
    title: "Fast, responsive experience",
    body: "Optimized layouts and lightweight interactions deliver a smooth experience across desktop and mobile.",
  },
  {
    icon: LifeBuoy,
    title: "Support in one place",
    body: "Get help without leaving the workspace through structured contact and FAQ experiences.",
  },
  {
    icon: LockKeyhole,
    title: "Privacy-minded design",
    body: "Validation, careful data handling, and transparent UI states build confidence at every step.",
  },
];

export const GATEWAYS = [
  { badge: "MTN", label: "MTN / Telecel MoMo" },
  { badge: "SEPA", label: "Fedwire / SEPA Wire" },
  { badge: "ARB", label: "Arbitrum L2 Cold Vault" },
] as const;

export const TESTIMONIALS = [
  {
    quote:
      "Veltrixtoken made off-ramping into Mobile Money frictionless. No pending queues, no support tickets. GH₵ 2,500 settles into my merchant phone in under ten seconds.",
    initials: "KA",
    name: "Kwame A.",
    role: "Cross-border trader, Accra",
  },
  {
    quote:
      "Seeing which requests are still waiting takes a glance. The activity view is calm and easy to follow.",
    initials: "EL",
    name: "Elena L.",
    role: "Asset manager, Zurich",
  },
  {
    quote:
      "Clean white interface with decisive blood red accents gives total calm. Financial software shouldn't feel like a gaming rig; it should feel like high-precision engineering.",
    initials: "DM",
    name: "David M.",
    role: "Protocol architect, London",
  },
] as const;

// Only link to pages that contain what the label promises.
export const FOOTER_COLUMNS = [
  {
    title: "Product",
    links: [
      { label: "Web Wallet", href: "/wallet" },
      { label: "Transactions", href: "/transactions" },
      { label: "Services", href: "/services" },
      { label: "Pricing", href: "/pricing" },
    ],
  },
  {
    title: "Help",
    links: [
      { label: "About the Demo", href: "/about" },
      { label: "FAQ", href: "/faq" },
      { label: "Contact", href: "/contact" },
    ],
  },
] as const;
