import Link from "next/link";
import { ChevronRight } from "lucide-react";
import styles from "./home.module.css";

export function HomeShowcase() {
  return (
    <section className={styles.showcaseSection} aria-labelledby="home-showcase-title">
      <div className={styles.container}>
        <div className={styles.showcaseCard}>
          <div className={styles.showcaseCopy}>
            <span className={styles.sectionLabel}>Next-gen interface</span>
            <h2 id="home-showcase-title" className={styles.sectionTitle}>
              Engineered for high volume, built for clarity.
            </h2>
            <p className={styles.sectionBody}>
              Track wallet requests, review transaction streams, and organize support from one calm workspace. The
              illustrated dashboard below is a local preview, not a live account view.
            </p>
            <Link href="/wallet" className={styles.textLinkButton}>
              Explore wallet cockpit
              <ChevronRight size={16} aria-hidden="true" />
            </Link>
          </div>

          <div className={styles.showcaseVisual}>
            <svg
              className={styles.dashboardSvg}
              viewBox="0 0 720 480"
              role="img"
              aria-label="Illustration of a wallet dashboard with a balance chart, activity rows, and quick actions"
            >
              <defs>
                <linearGradient id="home-chart-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" className={styles.chartFillStart} />
                  <stop offset="100%" className={styles.chartFillEnd} />
                </linearGradient>
              </defs>
              <rect x="0" y="0" width="720" height="480" className={styles.dashboardCanvas} />
              <rect x="28" y="28" width="664" height="424" rx="8" className={styles.dashboardPanel} />
              <rect x="52" y="52" width="152" height="12" rx="6" className={styles.dashboardMuted} />
              <rect x="52" y="76" width="92" height="8" rx="4" className={styles.dashboardFaint} />
              <rect x="548" y="54" width="108" height="32" rx="8" className={styles.dashboardAccentSoft} />
              <rect x="564" y="65" width="76" height="10" rx="5" className={styles.dashboardAccent} />

              <rect x="52" y="112" width="616" height="188" rx="8" className={styles.dashboardSurface} />
              <rect x="76" y="136" width="104" height="10" rx="5" className={styles.dashboardMuted} />
              <rect x="76" y="158" width="148" height="22" rx="4" className={styles.dashboardStrong} />
              <path
                d="M76 278 C130 262 154 276 204 240 C252 206 286 228 330 194 C376 160 416 184 460 150 C506 116 548 138 644 100 L644 278 Z"
                fill="url(#home-chart-fill)"
              />
              <path
                d="M76 278 C130 262 154 276 204 240 C252 206 286 228 330 194 C376 160 416 184 460 150 C506 116 548 138 644 100"
                className={styles.chartLine}
                fill="none"
                strokeWidth="4"
                strokeLinecap="round"
              />
              {[0, 1, 2, 3, 4, 5].map((index) => (
                <rect
                  key={index}
                  x={96 + index * 100}
                  y={292}
                  width="52"
                  height="8"
                  rx="4"
                  className={styles.dashboardFaint}
                />
              ))}

              <rect x="52" y="320" width="384" height="108" rx="8" className={styles.dashboardSurface} />
              <rect x="76" y="344" width="112" height="10" rx="5" className={styles.dashboardMuted} />
              {[0, 1, 2].map((row) => (
                <g key={row}>
                  <circle cx="88" cy={378 + row * 16} r="5" className={styles.dashboardAccent} />
                  <rect x="102" y={374 + row * 16} width="132" height="8" rx="4" className={styles.dashboardMuted} />
                  <rect x="300" y={374 + row * 16} width="104" height="8" rx="4" className={styles.dashboardFaint} />
                </g>
              ))}

              <rect x="452" y="320" width="216" height="108" rx="8" className={styles.dashboardSurface} />
              <rect x="476" y="344" width="96" height="10" rx="5" className={styles.dashboardMuted} />
              {[0, 1, 2, 3].map((bar) => (
                <rect
                  key={bar}
                  x={480 + bar * 44}
                  y={404 - [30, 48, 38, 62][bar]}
                  width="24"
                  height={[30, 48, 38, 62][bar]}
                  rx="4"
                  className={bar === 3 ? styles.dashboardAccent : styles.dashboardSoft}
                />
              ))}
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}
