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
  { icon: ShieldCheck, label: "Protected account access" },
  { icon: History, label: "Clear request history" },
  { icon: LifeBuoy, label: "Support in one place" },
];

export const METRICS = [
  { label: "Volume cleared (30d)", value: "$42.8M+", detail: "+28.4% vs last period" },
  { label: "Active wallets", value: "184,200+", detail: "Cross-jurisdiction holders" },
  { label: "Instant settlement", value: "<1.2s", detail: "Zero mempool bottlenecks" },
  { label: "Network reliability", value: "99.99%", detail: "Formal verification passed" },
] as const;

export const FEATURES: { icon: LucideIcon; title: string; body: string }[] = [
  {
    icon: ShieldCheck,
    title: "Protected access",
    body: "Account-focused flows and clear security patterns keep sensitive actions intentional and trustworthy.",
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
  { badge: "MTN", label: "Mobile Money (MTN / Vodafone) - Ghana" },
  { badge: "SEPA", label: "Direct Bank Wire (Fedwire / SEPA)" },
  { badge: "ARB", label: "Ethereum Cold Vault (Arbitrum L2)" },
] as const;

export const TESTIMONIALS = [
  {
    quote:
      "VeltrixToken made off-ramping into Mobile Money frictionless. No pending queues, no support tickets. GH₵ 2,500 settles into my merchant phone in under ten seconds.",
    initials: "KA",
    name: "Kwame A.",
    role: "Cross-border trader, Accra",
  },
  {
    quote:
      "The security posture is second to none. Having MPC key shards instead of keeping private keys in a brittle browser extension completely redefined how we secure vault treasury.",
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

export const FOOTER_COLUMNS = [
  {
    title: "Products",
    links: [
      { label: "Web Wallet", href: "/wallet" },
      { label: "Vault Protocol", href: "/services" },
      { label: "Live Bridge", href: "/services" },
      { label: "API Engine", href: "/services" },
    ],
  },
  {
    title: "Security",
    links: [
      { label: "Audits & Proofs", href: "/about" },
      { label: "Multi-Sig Specs", href: "/services" },
      { label: "Bug Bounty", href: "/contact" },
      { label: "Sovereignty FAQ", href: "/faq" },
    ],
  },
  {
    title: "Legal",
    links: [
      { label: "Privacy Policy", href: "/about" },
      { label: "Terms of Custody", href: "/about" },
      { label: "Regulatory Notes", href: "/about" },
      { label: "Disclosures", href: "/about" },
    ],
  },
  {
    title: "Community",
    links: [
      { label: "Developer Hub", href: "/services" },
      { label: "Governance", href: "/about" },
      { label: "Discord Channel", href: "/contact" },
      { label: "Protocol Status", href: "/services" },
    ],
  },
] as const;
