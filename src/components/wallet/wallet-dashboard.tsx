"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Fragment, useEffect, useId, useMemo, useRef, useState } from "react";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Bitcoin,
  Box,
  Check,
  ChevronDown,
  ChevronRight,
  CircleCheck,
  Clock,
  Copy,
  DollarSign,
  Download,
  Eye,
  EyeOff,
  FileDown,
  Gem,
  KeyRound,
  Landmark,
  Lock,
  Repeat,
  Send,
  Shield,
  Sun,
  Moon,
  TrendingUp,
  User,
  Wallet,
  X,
} from "lucide-react";
import {
  assets,
  footerColumns,
  initialTransactions,
  protocols,
  type IconKey,
  type ProtocolKey,
  type Tx,
} from "./wallet-data";
import styles from "./wallet-dashboard.module.css";

type TransferMode = "deposit" | "withdraw" | "send" | "stake";
type FieldErrors = { recipient?: string; amount?: string };
type Mode = "dark" | "light";

const NAV = [
  { label: "Overview", href: "/" },
  { label: "Wallet", href: "/wallet" },
  { label: "Transactions", href: "/transactions" },
  { label: "Security", href: "/faq" },
  { label: "Support", href: "/contact" },
];

const ICONS = {
  box: Box,
  bitcoin: Bitcoin,
  gem: Gem,
  dollar: DollarSign,
  download: Download,
  key: KeyRound,
  landmark: Landmark,
} satisfies Record<IconKey, React.ElementType>;

/* ────────────────────────────── Primitives ────────────────────────────── */

function Icon({ name, size = 15, color }: { name: IconKey; size?: number; color?: string }) {
  const Glyph = ICONS[name];
  return <Glyph size={size} color={color} strokeWidth={1.9} aria-hidden="true" />;
}

function Dot({ color, size = 6 }: { color?: string; size?: number }) {
  return (
    <span
      className={styles.dot}
      style={{ backgroundColor: color, width: size, height: size }}
      aria-hidden="true"
    />
  );
}

function Pill({ children, tone = "red" }: { children: React.ReactNode; tone?: "red" | "neutral" }) {
  return (
    <span className={`${styles.pill} ${tone === "red" ? styles.pillRed : styles.pillNeutral}`}>
      {children}
    </span>
  );
}

function Button({
  label,
  icon,
  variant = "ghost",
  compact,
  className,
  onClick,
  ariaLabel,
  disabled,
  type = "button",
}: {
  label?: string;
  icon?: React.ReactNode;
  variant?: "primary" | "ghost";
  compact?: boolean;
  className?: string;
  onClick?: () => void;
  ariaLabel?: string;
  disabled?: boolean;
  type?: "button" | "submit";
}) {
  return (
    <button
      type={type}
      onClick={onClick}
      disabled={disabled}
      aria-label={ariaLabel}
      className={[
        styles.btn,
        variant === "primary" ? styles.btnPrimary : styles.btnGhost,
        compact ? styles.btnCompact : "",
        className ?? "",
      ]
        .filter(Boolean)
        .join(" ")}
    >
      {icon}
      {label && <span>{label}</span>}
    </button>
  );
}

/* ────────────────────────────── Header ────────────────────────────── */

function Header({ mode, onToggle }: { mode: Mode; onToggle: () => void }) {
  const pathname = usePathname();

  return (
    <header className={styles.headerWrap}>
      <div className={`${styles.content} ${styles.header}`}>
        <Link href="/" className={styles.brandGroup} aria-label="VeltrixToken home">
          <span className={styles.logo}>
            <ChevronDown size={20} strokeWidth={2.4} aria-hidden="true" />
          </span>
          <span>
            <span className={styles.brand} style={{ display: "block" }}>
              VeltrixToken
            </span>
            <span className={styles.brandSub} style={{ display: "block" }}>
              DIGITAL WALLET EXPERIENCE
            </span>
          </span>
        </Link>

        <nav className={styles.navScroll} aria-label="Wallet sections">
          <div className={styles.navRow}>
            {NAV.map((item) => {
              const current = pathname === item.href;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`${styles.navItem} ${current ? styles.navCurrent : ""}`}
                  aria-current={current ? "page" : undefined}
                >
                  <span className={styles.navText}>{item.label}</span>
                  {current && <span className={styles.navUnderline} />}
                </Link>
              );
            })}
          </div>
        </nav>

        <div className={styles.headerActions}>
          <button
            type="button"
            className={styles.themeToggle}
            onClick={onToggle}
            aria-label={`Switch to ${mode === "dark" ? "light" : "dark"} theme`}
            aria-pressed={mode === "dark"}
          >
            <Sun
              size={12}
              color={mode === "light" ? "var(--vt-red)" : "var(--vt-dim)"}
              aria-hidden="true"
            />
            <Moon
              size={12}
              color={mode === "dark" ? "var(--vt-text-soft)" : "var(--vt-dim)"}
              aria-hidden="true"
            />
            <span className={styles.themeText}>{mode === "dark" ? "DARK" : "LIGHT"}</span>
          </button>
          <Link href="/auth/login" className={`${styles.signIn} ${styles.desktopOnly}`}>
            Sign in
          </Link>
          <Link
            href="/auth/register"
            className={`${styles.btn} ${styles.btnPrimary} ${styles.btnCompact}`}
          >
            Get started
          </Link>
          <Link href="/auth/login" className={styles.userBtn} aria-label="Your account">
            <User size={14} aria-hidden="true" />
          </Link>
        </div>
      </div>
    </header>
  );
}

/* ────────────────────────────── Welcome & net worth ────────────────────────────── */

function WelcomeBar() {
  return (
    <div className={styles.welcome}>
      <div className={styles.row} style={{ gap: 12, minWidth: 0, flexShrink: 1 }}>
        <div className={styles.avatar}>
          <Wallet size={20} aria-hidden="true" />
        </div>
        <div style={{ minWidth: 0 }}>
          <div className={styles.row} style={{ gap: 8, flexWrap: "wrap" }}>
            <h1 className={styles.welcomeName}>Welcome back, Alex Vance</h1>
            <Pill>
              <Dot size={6} />
              <span className={styles.pillTextRed}>TIER-3 VERIFIED</span>
            </Pill>
          </div>
          <div className={styles.row} style={{ gap: 6, marginTop: 4, flexWrap: "wrap" }}>
            <span className={styles.metaText}>Sovereign Ledger Node #8194</span>
            <span className={styles.metaText}>•</span>
            <Dot size={5} />
            <span className={styles.metaMono} style={{ color: "var(--vt-red-text)" }}>
              VAULT SYNC: ACTIVE
            </span>
          </div>
        </div>
      </div>

      <div className={styles.row} style={{ gap: 8, flexWrap: "wrap" }}>
        <div className={styles.statusChip}>
          <Dot />
          <span className={styles.statusChipLabel}>BLOCK SPEED:</span>
          <span className={styles.statusChipValue}>315 ms</span>
        </div>
        <div className={styles.statusChip}>
          <Shield size={11} color="var(--vt-red)" aria-hidden="true" />
          <span className={styles.statusChipValue}>Multi-Sig (3/4 Active)</span>
        </div>
      </div>
    </div>
  );
}

function NetWorthCard({
  hidden,
  onToggle,
  onAction,
}: {
  hidden: boolean;
  onToggle: () => void;
  onAction: (mode: TransferMode) => void;
}) {
  return (
    <section className={`${styles.card} ${styles.netCard}`} aria-labelledby="net-worth-label">
      <span className={styles.netGlow} aria-hidden="true" />
      <div className={styles.netTop}>
        <div className={styles.netMain}>
          <div className={styles.row} style={{ gap: 8, flexWrap: "wrap" }}>
            <h2 id="net-worth-label" className={styles.labelMono} style={{ margin: 0 }}>
              TOTAL VAULT NET WORTH
            </h2>
            <button
              type="button"
              className={styles.eyeBtn}
              onClick={onToggle}
              aria-pressed={hidden}
              aria-label={hidden ? "Show balance" : "Hide balance"}
            >
              {hidden ? <EyeOff size={13} aria-hidden="true" /> : <Eye size={13} aria-hidden="true" />}
            </button>
            <Pill>
              <TrendingUp size={10} color="var(--vt-red)" aria-hidden="true" />
              <span className={styles.pillTextRed}>+12.4% this week</span>
            </Pill>
          </div>

          <div
            className={styles.row}
            style={{ alignItems: "flex-end", marginTop: 12, flexWrap: "wrap", gap: 10 }}
          >
            <span className={styles.netValue}>
              {hidden ? "$••,•••" : "$84,920"}
              <span className={styles.netCents}>{hidden ? "" : ".45"}</span>
            </span>
            <span className={styles.usdBadge}>
              <span className={styles.usdBadgeText}>USD EQUIVALENT</span>
            </span>
          </div>
        </div>

        <div className={styles.netActions}>
          <Button
            label="Deposit"
            icon={<ArrowDown size={14} aria-hidden="true" />}
            variant="primary"
            onClick={() => onAction("deposit")}
          />
          <Button
            label="Withdraw"
            icon={<ArrowUp size={14} aria-hidden="true" />}
            onClick={() => onAction("withdraw")}
          />
          <Button label="Send" icon={<Send size={14} aria-hidden="true" />} onClick={() => onAction("send")} />
          <Button
            icon={<Repeat size={14} aria-hidden="true" />}
            ariaLabel="Stake or repeat a transfer"
            onClick={() => onAction("stake")}
          />
        </div>
      </div>

      <div className={styles.statsRow}>
        <div className={styles.statGroup}>
          <Dot color="var(--vt-dim)" />
          <span className={styles.statLabel}>24h Yield:</span>
          <span className={styles.statValue}>{hidden ? "••••" : "+$412.80"}</span>
        </div>
        <span className={styles.statLabel} aria-hidden="true">•</span>
        <div className={styles.statGroup}>
          <span className={styles.statLabel}>Allocated Liquidity:</span>
          <span className={styles.statValue}>94.8%</span>
        </div>
        <span className={styles.statLabel} aria-hidden="true">•</span>
        <div className={styles.statGroup}>
          <span className={styles.statLabel}>Unbonded:</span>
          <span className={styles.statValue}>{hidden ? "••••" : "$4,415.00"}</span>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────── Asset matrix ────────────────────────────── */

function Sparkline({ id, data, highlight }: { id: string; data: number[]; highlight?: boolean }) {
  const gradientId = `${useId().replace(/[^a-zA-Z0-9]/g, "")}-${id}`;
  const { line, area, last } = useMemo(() => {
    const min = Math.min(...data);
    const max = Math.max(...data);
    const range = max - min || 1;
    const width = 120;
    const height = 36;
    const points = data.map((value, index) => [
      (index / (data.length - 1)) * width,
      height - 4 - ((value - min) / range) * (height - 8),
    ]);
    const path = points
      .map(([x, y], index) => `${index === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`)
      .join(" ");
    return {
      line: path,
      area: `${path} L${width} ${height} L0 ${height} Z`,
      last: points[points.length - 1],
    };
  }, [data]);

  return (
    <svg className={styles.spark} viewBox="0 0 120 36" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="var(--vt-red)" stopOpacity="0.35" />
          <stop offset="1" stopColor="var(--vt-red)" stopOpacity="0" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${gradientId})`} />
      <path
        d={line}
        stroke={highlight ? "var(--vt-red)" : "var(--vt-spark-secondary)"}
        strokeWidth={2}
        fill="none"
        vectorEffect="non-scaling-stroke"
      />
      {highlight && (
        <circle
          cx={last[0] - 2}
          cy={last[1]}
          r={3}
          fill="var(--vt-surface)"
          stroke="var(--vt-red)"
          strokeWidth={1.5}
          vectorEffect="non-scaling-stroke"
        />
      )}
    </svg>
  );
}

function AssetCard({ asset }: { asset: (typeof assets)[number] }) {
  return (
    <article
      className={`${styles.card} ${styles.assetCard} ${asset.featured ? styles.assetFeatured : ""}`}
    >
      <div className={styles.rowBetween}>
        <div className={styles.row} style={{ gap: 10, minWidth: 0 }}>
          <span className={styles.assetIcon}>
            <Icon name={asset.icon} size={15} color={asset.featured ? "var(--vt-red)" : "var(--vt-text-soft)"} />
          </span>
          <span style={{ minWidth: 0 }}>
            <span className={styles.assetName} style={{ display: "block" }}>
              {asset.name}
            </span>
            <span className={styles.assetSub} style={{ display: "block" }}>
              {asset.subtitle}
            </span>
          </span>
        </div>
        <Pill tone={asset.featured ? "red" : "neutral"}>
          <span className={asset.featured ? styles.pillTextRed : styles.pillTextNeutral}>
            {asset.share}
          </span>
        </Pill>
      </div>

      <div className={styles.assetValue}>{asset.value}</div>
      <div className={styles.row} style={{ gap: 6, marginTop: 2, flexWrap: "wrap" }}>
        <span className={styles.assetHolding}>{asset.holding}</span>
        <span className={styles.assetHolding} aria-hidden="true">•</span>
        <span
          className={styles.assetHolding}
          style={{ color: asset.changeHighlight ? "var(--vt-red-text)" : undefined }}
        >
          {asset.change}
        </span>
      </div>

      <div className={styles.assetSpacer} />

      <div className={styles.assetFoot}>
        <span className={styles.assetFootLeft}>{asset.footerLeft}</span>
        <span
          className={styles.assetFootRight}
          style={{ color: asset.footerRightAccent ? "var(--vt-red-text)" : undefined }}
        >
          {asset.footerRight}
        </span>
      </div>

      {asset.spark ? (
        <Sparkline id={asset.key} data={asset.spark} highlight={asset.featured} />
      ) : (
        <div
          className={styles.progressTrack}
          role="progressbar"
          aria-label="USDT vault funding"
          aria-valuenow={Math.round((asset.progress ?? 0) * 100)}
          aria-valuemin={0}
          aria-valuemax={100}
        >
          <div className={styles.progressFill} style={{ width: `${(asset.progress ?? 0) * 100}%` }} />
        </div>
      )}
    </article>
  );
}

function AssetMatrix({ onManage }: { onManage: () => void }) {
  return (
    <section className={styles.assetGrid} aria-labelledby="assets-title" style={{ marginTop: 22 }}>
      <div className={styles.sectionHead} style={{ gridColumn: "1 / -1", marginBottom: 0 }}>
        <div className={styles.headGroup}>
          <h2 id="assets-title" className={styles.sectionTitle}>
            Custodied Asset Matrix
          </h2>
          <Pill tone="neutral">
            <Dot size={5} />
            <span className={styles.pillTextNeutral}>4 Active Assets</span>
          </Pill>
        </div>
        <button type="button" className={styles.manageLink} onClick={onManage}>
          Stake from portfolio <ArrowRight size={12} aria-hidden="true" />
        </button>
      </div>

      {assets.length === 0 ? (
        <p className={styles.emptyNote}>No custodied assets yet. Deposit into a vault to get started.</p>
      ) : (
        assets.map((asset) => <AssetCard key={asset.key} asset={asset} />)
      )}
    </section>
  );
}

/* ────────────────────────────── Deposit terminal ────────────────────────────── */

function MockQR({ seed, size = 104 }: { seed: string; size?: number }) {
  const n = 21;
  const cells = useMemo(() => {
    let state = 0;
    for (let i = 0; i < seed.length; i++) state = (state * 31 + seed.charCodeAt(i)) >>> 0;
    const inFinderZone = (row: number, col: number) =>
      (row < 8 && col < 8) || (row < 8 && col > n - 9) || (row > n - 9 && col < 8);
    const result: { row: number; col: number }[] = [];
    for (let row = 0; row < n; row++) {
      for (let col = 0; col < n; col++) {
        if (inFinderZone(row, col)) continue;
        if (row >= 9 && row <= 11 && col >= 9 && col <= 11) continue;
        state = (state * 1664525 + 1013904223) >>> 0;
        if (state / 4294967296 > 0.62) result.push({ row, col });
      }
    }
    return result;
  }, [seed, n]);

  const finder = (row: number, col: number, key: string) => (
    <Fragment key={key}>
      <rect x={col} y={row} width={7} height={7} fill="#111" />
      <rect x={col + 1} y={row + 1} width={5} height={5} fill="#fff" />
      <rect x={col + 2} y={row + 2} width={3} height={3} fill="#111" />
    </Fragment>
  );

  return (
    <svg width={size} height={size} viewBox={`0 0 ${n} ${n}`} shapeRendering="crispEdges" aria-hidden="true">
      <rect width={n} height={n} fill="#fff" />
      {finder(0, 0, "top-left")}
      {finder(0, n - 7, "top-right")}
      {finder(n - 7, 0, "bottom-left")}
      {cells.map(({ row, col }) => (
        <rect key={`${row}-${col}`} x={col} y={row} width={1} height={1} fill="#111" />
      ))}
      <rect x={9.5} y={9.5} width={2} height={2} fill="var(--vt-red)" />
    </svg>
  );
}

const PROTOCOL_KEYS = Object.keys(protocols) as ProtocolKey[];

function formatAddress(address: string) {
  return address.length > 24 ? `${address.slice(0, 12)}…${address.slice(-8)}` : address;
}

function DepositTerminal() {
  const [protocol, setProtocol] = useState<ProtocolKey>("eth");
  const [copied, setCopied] = useState(false);
  const selected = protocols[protocol];

  useEffect(() => {
    if (!copied) return;
    const timer = window.setTimeout(() => setCopied(false), 1600);
    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyAddress() {
    try {
      await navigator.clipboard.writeText(selected.address);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  function onTabKeyDown(event: React.KeyboardEvent<HTMLButtonElement>, index: number) {
    let next = index;
    if (event.key === "ArrowRight") next = (index + 1) % PROTOCOL_KEYS.length;
    else if (event.key === "ArrowLeft") next = (index - 1 + PROTOCOL_KEYS.length) % PROTOCOL_KEYS.length;
    else if (event.key === "Home") next = 0;
    else if (event.key === "End") next = PROTOCOL_KEYS.length - 1;
    else return;
    event.preventDefault();
    setProtocol(PROTOCOL_KEYS[next]);
    const tabs = event.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    tabs?.[next]?.focus();
  }

  return (
    <section className={`${styles.card} ${styles.panel}`} aria-labelledby="deposit-title">
      <div className={styles.rowBetween}>
        <div className={styles.row} style={{ gap: 8 }}>
          <Dot size={9} />
          <h2 id="deposit-title" className={styles.panelTitle}>
            Deposit Terminal
          </h2>
        </div>
        <span className={styles.metaMono}>EVM / SOL DUAL-ROUTER</span>
      </div>

      <p className={styles.labelMono} style={{ marginTop: 18, marginBottom: 8 }}>
        SELECT INBOUND PROTOCOL
      </p>
      <div className={styles.tabs} role="tablist" aria-label="Inbound protocol">
        {PROTOCOL_KEYS.map((key, index) => {
          const active = key === protocol;
          return (
            <button
              key={key}
              id={`deposit-tab-${key}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls="deposit-panel"
              tabIndex={active ? 0 : -1}
              className={`${styles.tab} ${active ? styles.tabActive : ""}`}
              onClick={() => setProtocol(key)}
              onKeyDown={(event) => onTabKeyDown(event, index)}
            >
              {protocols[key].label}
            </button>
          );
        })}
      </div>

      <div id="deposit-panel" role="tabpanel" aria-labelledby={`deposit-tab-${protocol}`} tabIndex={0}>
        <div className={styles.qrWrap}>
          <span className={styles.qrBox}>
            <MockQR seed={selected.address} size={104} />
          </span>
          <span className={styles.qrCaption}>Preview only — copy the address below</span>
        </div>

        <p className={styles.labelMono} style={{ marginTop: 18, marginBottom: 8 }}>
          PUBLIC DEPOSIT LEDGER
        </p>
        <div className={styles.addressRow}>
          <span className={styles.addressText} title={selected.address}>
            {formatAddress(selected.address)}
          </span>
          <button type="button" className={styles.copyBtn} onClick={copyAddress}>
            {copied ? <Check size={11} aria-hidden="true" /> : <Copy size={11} aria-hidden="true" />}
            <span className={styles.copyText}>{copied ? "Copied" : "Copy"}</span>
          </button>
        </div>
        <span role="status" className={styles.srOnly}>
          {copied ? `${selected.label} address copied to clipboard` : ""}
        </span>

        <div className={styles.noteRow}>
          <Clock size={12} color="var(--vt-red)" aria-hidden="true" />
          <span className={styles.noteText}>{selected.note}</span>
        </div>
      </div>
    </section>
  );
}

/* ────────────────────────────── Transactions ────────────────────────────── */

function TxRow({ tx, onSign }: { tx: Tx; onSign: (id: string) => void }) {
  const pending = tx.status === "pending";
  return (
    <article className={`${styles.txRow} ${pending ? styles.txRowPending : ""}`}>
      <span
        className={`${styles.txIcon} ${pending ? styles.txIconPending : ""}`}
        style={{ color: tx.status === "audited" ? "var(--vt-text-soft)" : "var(--vt-red)" }}
      >
        <Icon name={tx.icon} size={15} />
      </span>

      <div className={styles.txBody}>
        <div className={styles.row} style={{ gap: 6 }}>
          <Dot size={5} color={tx.labelColor === "red" ? "var(--vt-red)" : "var(--vt-muted)"} />
          <span
            className={styles.txLabel}
            style={{ color: pending ? "var(--vt-red-text)" : "var(--vt-text-soft)" }}
          >
            {tx.label}
          </span>
        </div>
        <div className={styles.txAmount}>
          {tx.amount} <span className={styles.txAmountNote}>{tx.amountNote}</span>
        </div>
        <div className={styles.txDetail}>{tx.detail}</div>
      </div>

      <div className={styles.txRight}>
        {pending ? (
          <button
            type="button"
            className={styles.signBtn}
            onClick={() => onSign(tx.id)}
            disabled={tx.status !== "pending"}
          >
            Sign
            <br />
            Request
          </button>
        ) : (
          <div className={styles.txRightRow}>
            <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 4 }}>
              <Pill tone={tx.status === "settled" ? "red" : "neutral"}>
                {tx.status === "settled" ? (
                  <CircleCheck size={10} color="var(--vt-red)" aria-hidden="true" />
                ) : (
                  <Repeat size={10} color="var(--vt-text-soft)" aria-hidden="true" />
                )}
                <span className={tx.status === "settled" ? styles.pillTextRed : styles.pillTextNeutral}>
                  {tx.status === "settled" ? "Settled" : "Audited"}
                </span>
              </Pill>
              {tx.time && <span className={styles.txTime}>{tx.time}</span>}
            </div>
            <Link href="/transactions" className={styles.chevronBtn} aria-label="Open audit details">
              <ChevronRight size={14} aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </article>
  );
}

function TransactionPanel() {
  const [txs, setTxs] = useState<Tx[]>(initialTransactions);
  const [notice, setNotice] = useState("");

  function onSign(id: string) {
    setTxs((list) =>
      list.map((tx) =>
        tx.id === id
          ? {
              ...tx,
              status: "settled" as const,
              label: "MULTI-SIG APPROVED",
              detail: "Signers: 3 of 4 Confirmed (Vance, Liang, Ledger Vault Key)",
              time: "• just now",
            }
          : tx,
      ),
    );
    setNotice("Multi-sig request approved locally. No blockchain transaction was broadcast.");
  }

  function exportCsv() {
    const rows = [
      ["id", "status", "description", "amount", "detail"],
      ...txs.map((tx) => [tx.id, tx.status, tx.label, `${tx.amount} ${tx.amountNote}`, tx.detail]),
    ];
    const csv = rows
      .map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "veltrix-audit.csv";
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 0);
    setNotice("Audit CSV downloaded from the requests shown on this screen.");
  }

  return (
    <section className={`${styles.card} ${styles.panel}`} aria-labelledby="tx-title">
      <div className={styles.rowBetween} style={{ alignItems: "flex-start", gap: 12 }}>
        <div style={{ flexShrink: 1 }}>
          <h2 id="tx-title" className={styles.panelTitle}>
            Transaction Requests &amp; Payout Streams
          </h2>
          <p className={styles.panelSub}>
            Pending signature requests, automated fiat payouts, and verified withdrawals
          </p>
        </div>
        <Button
          label="Export Audit (.CSV)"
          icon={<FileDown size={13} aria-hidden="true" />}
          compact
          onClick={exportCsv}
        />
      </div>

      {txs.length === 0 ? (
        <p className={styles.emptyNote}>All caught up. No payout streams need attention.</p>
      ) : (
        <div className={styles.txList}>
          {txs.map((tx) => (
            <TxRow key={tx.id} tx={tx} onSign={onSign} />
          ))}
        </div>
      )}
      <div role="status" aria-live="polite" className={styles.srOnly}>
        {notice}
      </div>
      {notice && <p className={styles.panelSub}>{notice}</p>}
    </section>
  );
}

function KeyIsolationCard() {
  return (
    <section className={`${styles.card} ${styles.panel} ${styles.keyCard}`}>
      <span className={styles.zkIcon}>
        <Lock size={15} color="var(--vt-red)" aria-hidden="true" />
      </span>
      <div className={styles.keyCopy}>
        <h2 className={styles.panelTitle}>Zero-Knowledge Key Isolation Active</h2>
        <p className={styles.panelSub}>
          Hardware-enforced key derivation via WebAuthn biometric passkey on this device.
        </p>
      </div>
      <Link
        href="/faq"
        className={`${styles.btn} ${styles.btnGhost} ${styles.btnCompact}`}
      >
        Configure Keys
      </Link>
    </section>
  );
}

/* ────────────────────────────── Transfer dialog ────────────────────────────── */

function validateRecipient(value: string): string | undefined {
  return value.trim().length < 6
    ? "Enter a recipient address or route with at least 6 characters."
    : undefined;
}

function validateAmount(value: string): string | undefined {
  const amount = Number(value);
  return !Number.isFinite(amount) || amount <= 0 ? "Enter an amount greater than 0." : undefined;
}

function TransferDialog({ mode, onClose }: { mode: TransferMode; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const recipientRef = useRef<HTMLInputElement>(null);
  const amountRef = useRef<HTMLInputElement>(null);
  const timers = useRef<number[]>([]);
  const [asset, setAsset] = useState(assets[0].key);
  const [recipient, setRecipient] = useState(
    mode === "deposit" ? protocols.arb.address : "0x892a01B0C49dEf5F3a7d21b7",
  );
  const [amount, setAmount] = useState("2500.00");
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [message, setMessage] = useState("");
  const baseId = useId().replace(/[^a-zA-Z0-9]/g, "");
  const title = `${mode[0].toUpperCase()}${mode.slice(1)} vault transfer`;

  useEffect(() => {
    if (!dialogRef.current?.open) dialogRef.current?.showModal();
    const pendingTimers = timers.current;
    return () => pendingTimers.forEach((timer) => window.clearTimeout(timer));
  }, []);

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const nextErrors = {
      recipient: validateRecipient(recipient),
      amount: validateAmount(amount),
    };
    setErrors(nextErrors);
    if (nextErrors.recipient) {
      recipientRef.current?.focus();
      return;
    }
    if (nextErrors.amount) {
      amountRef.current?.focus();
      return;
    }

    setStatus("sending");
    setMessage("");
    timers.current.push(
      window.setTimeout(() => {
        setStatus("sent");
        setMessage(`${title} queued for demo review. No real funds were moved.`);
      }, 900),
      window.setTimeout(onClose, 2400),
    );
  }

  function trapFocus(event: React.KeyboardEvent<HTMLDialogElement>) {
    if (event.key !== "Tab") return;
    const focusable = Array.from(
      event.currentTarget.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])',
      ),
    );
    if (focusable.length === 0) return;
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return (
    <dialog
      ref={dialogRef}
      className={styles.overlay}
      aria-labelledby={`${baseId}-title`}
      onClose={onClose}
      onKeyDown={trapFocus}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className={styles.dialog}>
        <div className={styles.dialogHead}>
          <h2 id={`${baseId}-title`} className={styles.panelTitle} style={{ textTransform: "capitalize" }}>
            {title}
          </h2>
          <button type="button" className={styles.closeBtn} onClick={onClose} aria-label="Close transfer dialog">
            <X size={18} aria-hidden="true" />
          </button>
        </div>

        <form className={styles.form} onSubmit={submit} noValidate>
          <label className={styles.field} htmlFor={`${baseId}-asset`}>
            <span className={styles.fieldLabel}>Origin reserve</span>
            <select
              id={`${baseId}-asset`}
              className={styles.select}
              value={asset}
              onChange={(event) => setAsset(event.target.value)}
            >
              {assets.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.name} ({item.key.toUpperCase()}) — {item.holding}
                </option>
              ))}
            </select>
          </label>

          <label className={styles.field} htmlFor={`${baseId}-recipient`}>
            <span className={styles.fieldLabel}>Recipient address / route</span>
            <input
              id={`${baseId}-recipient`}
              ref={recipientRef}
              className={`${styles.input} ${errors.recipient ? styles.inputInvalid : ""}`}
              value={recipient}
              onChange={(event) => {
                const value = event.target.value;
                setRecipient(value);
                if (errors.recipient) setErrors((prev) => ({ ...prev, recipient: validateRecipient(value) }));
              }}
              aria-invalid={Boolean(errors.recipient)}
              aria-describedby={errors.recipient ? `${baseId}-recipient-error` : undefined}
              placeholder="0x… or mobile money route"
              autoComplete="off"
            />
            {errors.recipient && (
              <span id={`${baseId}-recipient-error`} className={styles.fieldError}>
                {errors.recipient}
              </span>
            )}
          </label>

          <div className={styles.field}>
            <div className={styles.fieldLabelRow}>
              <label className={styles.fieldLabel} htmlFor={`${baseId}-amount`}>
                Amount
              </label>
              <button
                type="button"
                className={styles.maxBtn}
                onClick={() => {
                  setAmount("96000");
                  if (errors.amount) setErrors((prev) => ({ ...prev, amount: validateAmount("96000") }));
                }}
              >
                USE MAX
              </button>
            </div>
            <input
              id={`${baseId}-amount`}
              ref={amountRef}
              className={`${styles.input} ${errors.amount ? styles.inputInvalid : ""}`}
              value={amount}
              inputMode="decimal"
              pattern="[0-9.]*"
              onChange={(event) => {
                const value = event.target.value;
                setAmount(value);
                if (errors.amount) setErrors((prev) => ({ ...prev, amount: validateAmount(value) }));
              }}
              aria-invalid={Boolean(errors.amount)}
              aria-describedby={errors.amount ? `${baseId}-amount-error` : undefined}
              placeholder="0.00"
            />
            {errors.amount && (
              <span id={`${baseId}-amount-error`} className={styles.fieldError}>
                {errors.amount}
              </span>
            )}
          </div>

          <div className={styles.gasRow}>
            <span className={styles.row} style={{ gap: 6 }}>
              <Dot color="var(--vt-dim)" size={5} /> Calculated gas (demo)
            </span>
            <span className={styles.gasValue}>~$0.04</span>
          </div>

          {message && <p className={styles.formMessage}>{message}</p>}

          <div className={styles.dialogActions}>
            <Button label="Cancel" onClick={onClose} disabled={status === "sending"} />
            <Button
              label={status === "sending" ? "Transmitting…" : status === "sent" ? "Queued" : "Broadcast Tx"}
              variant="primary"
              type="submit"
              disabled={status === "sending"}
            />
          </div>
          <p className={styles.disclaimer}>
            Demo only: this form validates input and simulates a request. No real blockchain or
            payment transfer occurs.
          </p>
        </form>
      </div>
    </dialog>
  );
}

/* ────────────────────────────── Footer ────────────────────────────── */

function WalletFooter() {
  return (
    <footer className={styles.footerWrap}>
      <div className={styles.content}>
        <div className={styles.footerTop}>
          <div className={styles.footerBrand}>
            <div className={styles.row} style={{ gap: 10 }}>
              <span
                className={styles.logo}
                style={{ width: 24, height: 24, borderRadius: "calc(var(--vt-radius) * 0.75)" }}
              >
                <ChevronDown size={17} strokeWidth={2.4} aria-hidden="true" />
              </span>
              <span className={styles.brand}>VeltrixToken</span>
            </div>
            <p className={styles.footerDesc}>
              High-fidelity institutional Web3 digital wallet experience engineered for sovereign
              asset custody, computational precision, and low-latency execution.
            </p>
            <span className={styles.opsPill}>
              <Dot size={6} />
              <span className={styles.opsText}>ALL SYSTEMS OPERATIONAL</span>
            </span>
          </div>

          <div className={styles.footerCols}>
            {footerColumns.map((column) => (
              <div key={column.title} className={styles.footerCol}>
                <h2 className={styles.footerColTitle}>{column.title}</h2>
                {column.links.map((link) => (
                  <span key={link} className={styles.footerLink}>
                    {link}
                  </span>
                ))}
              </div>
            ))}
          </div>
        </div>

        <div className={styles.footerBottom}>
          <span className={styles.footerCopy}>
            © 2025 VeltrixToken Foundation. Precision cryptographic custody.
          </span>
          <div className={styles.row} style={{ gap: 16, flexWrap: "wrap" }}>
            <span className={styles.footerMono}>LATENCY: 12ms</span>
            <span className={styles.footerMono} style={{ color: "var(--vt-red-text)" }}>
              ● ETHEREUM / ARBITRUM
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}

/* ────────────────────────────── Screen ────────────────────────────── */

export function WalletDashboard({ initialTheme = "light" }: { initialTheme?: Mode }) {
  const [hidden, setHidden] = useState(false);
  const [themeMode, setThemeMode] = useState<Mode>(initialTheme);
  const [transferMode, setTransferMode] = useState<TransferMode | null>(null);

  return (
    <div className={styles.shell} data-theme={themeMode}>
      <a href="#wallet-main" className={styles.skipLink}>
        Skip to content
      </a>
      <Header
        mode={themeMode}
        onToggle={() => setThemeMode((value) => (value === "dark" ? "light" : "dark"))}
      />

      <main id="wallet-main" tabIndex={-1} className={`${styles.content} ${styles.mainContent}`}>
        <WelcomeBar />
        <NetWorthCard hidden={hidden} onToggle={() => setHidden((value) => !value)} onAction={setTransferMode} />
        <AssetMatrix onManage={() => setTransferMode("stake")} />

        <div className={styles.lowerGrid}>
          <DepositTerminal />
          <div className={styles.lowerStack}>
            <TransactionPanel />
            <KeyIsolationCard />
          </div>
        </div>
      </main>

      <WalletFooter />
      {transferMode && (
        <TransferDialog mode={transferMode} onClose={() => setTransferMode(null)} />
      )}
    </div>
  );
}
